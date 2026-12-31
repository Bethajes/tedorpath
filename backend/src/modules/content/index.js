import { Router } from 'express'
import { z } from 'zod'

import { audit } from '../../lib/audit.js'
import { toPlaceSlug } from '../../lib/countries.js'
import { conflict, handle, notFound, paginated, parse, skipTake } from '../../lib/http.js'
import { notifyAdmins } from '../../lib/notify.js'
import { prisma } from '../../lib/prisma.js'
import { optionalText, pageQuery, requiredText, uuid } from '../../lib/schemas.js'
import { EMAIL_PATTERN, PHONE_PATTERN } from '../../lib/validators.js'
import { requireAdmin } from '../../middleware/adminAuth.js'
import { submissionLimiter } from '../../middleware/security.js'

/** FAQs, articles, per-page copy, subjects and contact messages. */

// --- Public -----------------------------------------------------------------

export const contentRouter = Router()

contentRouter.get(
  '/faqs',
  handle(() =>
    prisma.faq.findMany({
      where: { published: true },
      select: { id: true, category: true, question: true, answer: true },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    }),
  ),
)

const ARTICLE_CARD = { id: true, slug: true, title: true, excerpt: true, publishedAt: true, updatedAt: true }
export const publishedArticles = () => ({ publishedAt: { not: null, lte: new Date() } })

contentRouter.get(
  '/articles',
  handle(async (req) => {
    const query = parse(z.object(pageQuery), req.query)
    const where = publishedArticles()
    const [items, total] = await Promise.all([
      prisma.article.findMany({ where, select: ARTICLE_CARD, orderBy: { publishedAt: 'desc' }, ...skipTake(query) }),
      prisma.article.count({ where }),
    ])
    return paginated(items, query, total)
  }),
)

contentRouter.get(
  '/articles/:slug',
  handle(async (req) => {
    const article = await prisma.article.findFirst({
      where: { slug: req.params.slug, ...publishedArticles() },
      select: { ...ARTICLE_CARD, body: true },
    })
    if (!article) throw notFound('Article')
    return article
  }),
)

const contactSchema = z
  .object({
    name: requiredText('Your name', 80, 2),
    email: z.string().trim().toLowerCase().max(320).refine((v) => EMAIL_PATTERN.test(v), 'Enter a valid email address.'),
    phone: optionalText(20).refine((v) => !v || PHONE_PATTERN.test(v), 'Enter a valid phone number.'),
    topic: z.enum(['Finding a tutor', 'Becoming a tutor', 'Schools and organizations', 'Payments', 'Something else']),
    message: requiredText('Your message', 2000, 10),
    // Hidden from people. Only a bot fills it in.
    website: z.string().max(200).optional(),
  })
  .strict()

contentRouter.post(
  '/contact',
  submissionLimiter,
  handle(async (req) => {
    const { website, ...data } = parse(contactSchema, req.body)
    if (website) return { received: true }
    await prisma.contactMessage.create({ data })
    void notifyAdmins({
      type: 'CONTACT_MESSAGE',
      title: 'New contact message',
      body: `Topic: ${data.topic}`,
      link: '/admin/messages',
    })
    return { received: true }
  }, 201),
)

// --- Administration ---------------------------------------------------------

export const adminContentRouter = Router()
adminContentRouter.use(requireAdmin)

const slug = z
  .string()
  .trim()
  .max(140)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.')
const metaTitle = optionalText(70)
const metaDescription = optionalText(170)

const PUBLIC_PATH = /^\/$|^\/(tutors|subjects|services|online-tutoring|about|contact|faq|become-a-tutor|request-tutor|articles)(\/[\p{L}\p{N}\p{M}-]+){0,2}$/u

/** The four content types differ only in these details. */
const RESOURCES = {
  faqs: {
    model: 'faq',
    entity: 'Faq',
    orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
    schema: z
      .object({
        category: requiredText('Category', 60),
        question: requiredText('Question', 300),
        answer: requiredText('Answer', 3000),
        sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
        published: z.boolean().optional(),
      })
      .strict(),
  },
  articles: {
    model: 'article',
    entity: 'Article',
    orderBy: [{ updatedAt: 'desc' }],
    schema: z
      .object({
        title: requiredText('Title', 160),
        slug: slug.optional(),
        excerpt: requiredText('Summary', 300, 20),
        body: requiredText('Article text', 30_000, 50),
        metaTitle,
        metaDescription,
        publishedAt: z.iso.datetime().transform((v) => new Date(v)).nullish(),
      })
      .strict(),
    prepare: (data) => (data.title && !data.slug ? { ...data, slug: toPlaceSlug(data.title).slice(0, 140) } : data),
  },
  pages: {
    model: 'pageContent',
    entity: 'PageContent',
    orderBy: [{ path: 'asc' }],
    schema: z
      .object({
        path: z.string().trim().max(200).regex(PUBLIC_PATH, 'Enter the path of a public page, such as /subjects/physics.'),
        metaTitle,
        metaDescription,
        heading: optionalText(160),
        body: optionalText(8000),
      })
      .strict(),
  },
  subjects: {
    model: 'subject',
    entity: 'Subject',
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    schema: z
      .object({
        name: requiredText('Name', 100),
        slug: slug.max(100).optional(),
        category: requiredText('Category', 60),
        description: optionalText(1000),
        active: z.boolean().optional(),
      })
      .strict(),
    prepare: (data) => (data.name && !data.slug ? { ...data, slug: toPlaceSlug(data.name).slice(0, 100) } : data),
    // Tutors and past requests refer to subjects, so they are switched off.
    keep: true,
  },
}

for (const [path, { model, entity, orderBy, schema, prepare = (data) => data, keep }] of Object.entries(RESOURCES)) {
  const table = () => prisma[model]
  const duplicate = (error) => {
    if (error?.code === 'P2002') throw conflict('ALREADY_EXISTS', 'Another entry already uses that name or address.')
    if (error?.code === 'P2025') throw notFound(entity)
    throw error
  }

  adminContentRouter.get(`/content/${path}`, handle(() => table().findMany({ orderBy, take: 500 })))

  adminContentRouter.post(
    `/content/${path}`,
    handle(async (req) => {
      const row = await table().create({ data: prepare(parse(schema, req.body)) }).catch(duplicate)
      await audit(req, 'CONTENT_CREATED', entity, row.id)
      return row
    }, 201),
  )

  adminContentRouter.patch(
    `/content/${path}/:id`,
    handle(async (req) => {
      const id = parse(uuid, req.params.id)
      // `prepare` is for creation: a published address must not move when a title is edited.
      const row = await table().update({ where: { id }, data: parse(schema.partial(), req.body) }).catch(duplicate)
      await audit(req, 'CONTENT_UPDATED', entity, id, { fields: Object.keys(req.body ?? {}) })
      return row
    }),
  )

  if (!keep) {
    adminContentRouter.delete(
      `/content/${path}/:id`,
      handle(async (req) => {
        const id = parse(uuid, req.params.id)
        await table().delete({ where: { id } }).catch(duplicate)
        await audit(req, 'CONTENT_DELETED', entity, id)
        return { deleted: true }
      }),
    )
  }
}

adminContentRouter.get(
  '/messages',
  handle(async (req) => {
    const query = parse(z.object({ ...pageQuery, status: z.enum(['open', 'handled', 'all']).default('open') }), req.query)
    const where = query.status === 'all' ? {} : { handledAt: query.status === 'open' ? null : { not: null } }
    const [items, total] = await Promise.all([
      prisma.contactMessage.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...skipTake(query) }),
      prisma.contactMessage.count({ where }),
    ])
    return paginated(items, query, total)
  }),
)

adminContentRouter.patch(
  '/messages/:id',
  handle(async (req) => {
    const { handled } = parse(z.object({ handled: z.boolean() }).strict(), req.body)
    const { count } = await prisma.contactMessage.updateMany({
      where: { id: parse(uuid, req.params.id) },
      data: { handledAt: handled ? new Date() : null },
    })
    if (count !== 1) throw notFound('Message')
    return { handled }
  }),
)
