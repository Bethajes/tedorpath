import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import express, { Router } from 'express'
import { z } from 'zod'

import { env } from '../../config/env.js'
import { handle, parse } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { publishedArticles } from '../content/index.js'
import { EXAMS } from '../learning/content/exams.js'
import { LESSONS } from '../learning/questions.js'
import { listTutorPlaces } from '../tutors/service.js'

import { MIN_BIO, STATIC_PATHS, resolvePage } from './pages.js'

const escape = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
/** Inside a script element only `<` can end the data early. */
const jsonForHtml = (value) => JSON.stringify(value).replace(/</g, '\\u003c')
const absolute = (value) => (/^https?:\/\//.test(value) ? value : env.siteUrl + encodeURI(value))

// --- Structured data ----------------------------------------------------------

function structuredData(page, url) {
  const org = { '@type': 'Organization', '@id': `${env.siteUrl}/#organization`, name: 'Tedor Tutors', url: `${env.siteUrl}/` }
  const graph = []

  if (page.heading && url === `${env.siteUrl}/`) {
    graph.push(
      { ...org, logo: absolute('/brand/tedor-mark.svg') },
      { '@type': 'WebSite', '@id': `${env.siteUrl}/#website`, name: 'Tedor Tutors', url: `${env.siteUrl}/`, publisher: { '@id': org['@id'] } },
    )
  }
  if (page.breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: page.breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: absolute(item.path),
      })),
    })
  }
  if (page.service) {
    graph.push({ '@type': 'Service', name: page.service, serviceType: 'Tutoring', description: page.description, url, provider: org })
  }
  if (page.tutor) {
    const t = page.tutor
    graph.push({
      '@type': 'Person',
      name: t.displayName,
      description: t.headline,
      url,
      jobTitle: 'Tutor',
      ...(t.profilePhotoUrl && { image: absolute(t.profilePhotoUrl) }),
      ...(t.countryCode && {
        address: { '@type': 'PostalAddress', addressCountry: t.countryCode, ...(t.city && { addressLocality: t.city }) },
      }),
      knowsAbout: t.subjects.map((s) => s.name),
      knowsLanguage: t.languages,
    })
  }
  if (page.article) {
    const a = page.article
    graph.push({
      '@type': 'Article',
      headline: a.title,
      description: a.excerpt,
      datePublished: a.publishedAt.toISOString(),
      dateModified: a.updatedAt.toISOString(),
      mainEntityOfPage: url,
      author: org,
      publisher: org,
    })
  }
  return graph.length > 0 ? { '@context': 'https://schema.org', '@graph': graph } : null
}

// --- Page content for readers without JavaScript --------------------------------

const link = (href, text) => `<a href="${escape(href)}">${escape(text)}</a>`
const paragraphs = (text) =>
  (text ?? '')
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p) => (p.startsWith('## ') ? `<h2>${escape(p.slice(3))}</h2>` : `<p>${escape(p)}</p>`))
    .join('')

/**
 * The same information the app shows, as plain HTML. React replaces it once it
 * loads; until then a slow phone or a crawler already has the page.
 */
function bodyHtml(page) {
  if (!page.heading) return ''
  const parts = []
  if (page.breadcrumbs.length > 1) {
    parts.push(`<nav aria-label="Breadcrumb">${page.breadcrumbs.map((b) => link(b.path, b.name)).join(' / ')}</nav>`)
  }
  parts.push(`<h1>${escape(page.heading)}</h1>`)
  if (page.tutor) {
    const t = page.tutor
    parts.push(
      `<p>${escape(t.headline)}</p>`,
      t.city || t.country ? `<p>${escape([t.city, t.country].filter(Boolean).join(', '))}</p>` : '',
      `<h2>About</h2>${paragraphs(t.bio)}`,
      `<h2>Subjects</h2><ul>${t.subjects.map((s) => `<li>${link(`/subjects/${s.slug}`, s.name)}</li>`).join('')}</ul>`,
      t.education ? `<h2>Education</h2>${paragraphs(t.education)}` : '',
      t.experience ? `<h2>Experience</h2>${paragraphs(t.experience)}` : '',
      `<p>Languages: ${escape(t.languages.join(', '))}</p>`,
    )
  } else if (page.article) {
    parts.push(`<p>${escape(page.article.excerpt)}</p>`, paragraphs(page.article.body))
  } else {
    parts.push(`<p>${escape(page.description)}</p>`, paragraphs(page.body))
  }
  if (page.faqs) parts.push(...page.faqs.map((f) => `<h2>${escape(f.question)}</h2>${paragraphs(f.answer)}`))
  if (page.tutors?.length) {
    parts.push(
      `<ul>${page.tutors.map((t) => `<li>${link(`/tutors/${t.slug}`, t.displayName)}: ${escape(t.headline)}</li>`).join('')}</ul>`,
    )
  }
  if (page.links?.length) parts.push(`<ul>${page.links.map((l) => `<li>${link(l.path, l.name)}</li>`).join('')}</ul>`)
  parts.push(
    `<nav aria-label="Main">${[
      ['/learn', 'Learn English'],
      ['/exams', 'Practice exams'],
      ['/tutors', 'Find a tutor'],
      ['/subjects', 'Subjects'],
      ['/services', 'Services'],
      ['/how-it-works', 'How it works'],
      ['/become-a-tutor', 'Become a tutor'],
      ['/faq', 'FAQ'],
      ['/about', 'About'],
      ['/contact', 'Contact'],
    ]
      .map(([href, text]) => link(href, text))
      .join(' | ')}</nav>`,
  )
  return `<main style="max-width:60rem;margin:0 auto;padding:2rem 1.25rem">${parts.join('')}</main>`
}

export function renderDocument(template, page, requestPath) {
  const url = env.siteUrl + (requestPath === '/' ? '/' : encodeURI(requestPath))
  const image = absolute(page.image || '/homepage_images/online_tutoring.jpeg')
  const data = structuredData(page, url)
  const meta = (attribute, name, content) => content && `<meta ${attribute}="${name}" content="${escape(content)}" />`

  const head = [
    `<title>${escape(page.title)}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'robots', page.index ? 'index, follow, max-image-preview:large' : 'noindex, follow'),
    page.status === 200 && page.heading && `<link rel="canonical" href="${escape(url)}" />`,
    meta('property', 'og:site_name', 'Tedor Tutors'),
    meta('property', 'og:type', page.article ? 'article' : page.tutor ? 'profile' : 'website'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:locale', 'en_US'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'google-site-verification', env.googleSiteVerification),
    meta('name', 'msvalidate.01', env.bingSiteVerification),
    data && `<script type="application/ld+json">${jsonForHtml(data)}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ')

  // Replacement functions, because `$&` in a tutor's bio is not a pattern.
  return template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
    .replace('</head>', () => `  ${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${bodyHtml(page)}</div>`)
}

// --- Routes -------------------------------------------------------------------

export const seoRouter = Router()

/** What the React app reads when a visitor moves between pages. */
seoRouter.get(
  '/api/public/page',
  handle(async (req) => {
    const query = parse(z.object({ path: z.string().startsWith('/').max(300) }), req.query)
    const page = await resolvePage(query.path)
    if (page.redirect) return { redirect: page.redirect }
    const { status, index, title, description, heading, body, breadcrumbs, place, links } = page
    return { status, index, title, description, heading, body: body ?? null, breadcrumbs, place: place ?? null, links: links ?? [] }
  }),
)

seoRouter.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      '# Search engines run the site, so they need the public data it loads.',
      'Allow: /api/public/',
      'Allow: /api/tutors',
      'Allow: /api/subjects',
      'Allow: /api/content/',
      'Allow: /api/learning/',
      'Allow: /api/uploads/',
      'Disallow: /api/',
      '# Private screens send noindex. They are not disallowed here, because a',
      '# crawler that cannot open a page never sees that instruction.',
      '',
      `Sitemap: ${env.siteUrl}/sitemap.xml`,
      '',
    ].join('\n'),
  )
})

let sitemapCache = { at: 0, xml: '' }

async function buildSitemap() {
  const [tutors, places, subjects, articles, pages, faqs] = await Promise.all([
    prisma.$queryRaw`
      SELECT p."slug", p."updatedAt" FROM "tutor_profiles" p JOIN "users" u ON u."id" = p."userId"
      WHERE p."profileStatus" = 'APPROVED' AND u."status" = 'ACTIVE' AND p."slug" IS NOT NULL
        AND length(btrim(p."bio")) >= ${MIN_BIO} AND p."headline" <> ''
        AND EXISTS (SELECT 1 FROM "tutor_profile_subjects" s WHERE s."tutorProfileId" = p."id")
      ORDER BY p."updatedAt" DESC LIMIT 45000`,
    listTutorPlaces(),
    prisma.subject.findMany({
      where: { active: true, tutorProfiles: { some: { tutorProfile: { profileStatus: 'APPROVED', user: { status: 'ACTIVE' } } } } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.article.findMany({ where: publishedArticles(), select: { slug: true, updatedAt: true } }),
    prisma.pageContent.findMany({ select: { path: true, updatedAt: true } }),
    prisma.faq.count({ where: { published: true } }),
  ])

  const urls = new Map()
  const add = (urlPath, updatedAt) => urls.set(urlPath, updatedAt)
  for (const urlPath of STATIC_PATHS) {
    if (urlPath === '/articles' && articles.length === 0) continue
    if (urlPath === '/faq' && faqs === 0) continue
    add(urlPath)
  }
  for (const lesson of LESSONS) add(`/learn/${lesson.slug}`)
  for (const exam of EXAMS) add(`/exams/${exam.slug}`)
  for (const row of subjects) add(`/subjects/${row.slug}`, row.updatedAt)
  for (const country of places) {
    add(`/tutors/${country.slug}`, country.updatedAt)
    for (const city of country.cities) add(`/tutors/${country.slug}/${city.slug}`, city.updatedAt)
  }
  for (const row of articles) add(`/articles/${row.slug}`, row.updatedAt)
  for (const row of tutors) add(`/tutors/${row.slug}`, row.updatedAt)
  // Written pages for places or subjects without tutors yet, if they qualify.
  for (const row of pages) {
    if (!urls.has(row.path) && (await resolvePage(row.path)).index) add(row.path, row.updatedAt)
  }

  const entries = [...urls].map(
    ([urlPath, updatedAt]) =>
      `<url><loc>${escape(env.siteUrl + encodeURI(urlPath))}</loc>${updatedAt ? `<lastmod>${updatedAt.toISOString()}</lastmod>` : ''}</url>`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`
}

seoRouter.get('/sitemap.xml', async (_req, res) => {
  // Ten minutes in production keeps a crawler from rebuilding it at will.
  if (!env.isProduction || Date.now() - sitemapCache.at > 600_000) {
    sitemapCache = { at: Date.now(), xml: await buildSitemap() }
  }
  res.type('application/xml').send(sitemapCache.xml)
})

/** Serves the built React app, with each page's own head and content. */
export function frontendRouter(dist) {
  const router = Router()
  const root = path.resolve(dist)
  const templatePath = path.join(root, 'index.html')
  // Read at startup so a missing build stops the server instead of every page.
  statSync(templatePath)
  const template = readFileSync(templatePath, 'utf8')

  router.use('/assets', express.static(path.join(root, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
  router.use(express.static(root, { index: false, redirect: false, maxAge: '1d' }))

  router.get('/{*path}', async (req, res) => {
    let requestPath
    try {
      requestPath = decodeURIComponent(req.path)
    } catch {
      requestPath = '/404'
    }
    if (requestPath.length > 1 && requestPath.endsWith('/')) {
      // One leading slash only: `//evil.example/` must not become a redirect there.
      const target = `/${requestPath.replace(/^[/\\]+|\/+$/g, '')}`
      return res.redirect(301, encodeURI(target))
    }
    const filtered = Object.keys(req.query).some((key) => !key.startsWith('utm_'))
    const page = await resolvePage(requestPath, { filtered })
    if (page.redirect) return res.redirect(301, encodeURI(page.redirect))

    if (!page.index) res.set('X-Robots-Tag', 'noindex')
    res.set('Cache-Control', 'no-cache')
    res.status(page.status).type('html').send(renderDocument(template, page, requestPath))
  })
  return router
}
