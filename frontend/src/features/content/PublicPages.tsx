import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Breadcrumbs, ButtonLink, EmptyState, FormInput, LoadState, Pager, Prose } from '@/components/common'
import { Container, PageShell } from '@/components/layout/PageShell'
import { Alert, Button } from '@/components/ui'
import { useAuth } from '@/features/auth/useAuth'
import type { Paginated } from '@/features/account/types'
import { getJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { CLIENT_TELEGRAM_CONTACT, clientTelegramLink, emailContact, emailLink, whatsappLink } from '@/lib/contactConfig'
import { socialPlatforms } from '@/lib/socialConfig'
import { formatDate } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'
import { usePublicPage } from '@/lib/usePublicPage'
import { useSubmit } from '@/lib/useSubmit'
import { NotFoundPage } from '@/pages/NotFoundPage'

interface Faq {
  id: string
  category: string
  question: string
  answer: string
}

export function FaqPage() {
  const { data, loading, error, reload } = useAsyncData(() => getJson<Faq[]>('/api/content/faqs'), [], describeError)
  const [search, setSearch] = useState('')
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (data ?? []).filter((faq) => {
    const text = `${faq.question} ${faq.answer}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const categories = [...new Set(matches.map((faq) => faq.category))]

  return (
    <PageShell>
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold sm:text-4xl">Frequently asked questions</h1>
        <label htmlFor="faq-search" className="sr-only">
          Search questions
        </label>
        <input
          id="faq-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search questions"
          className="mt-6 w-full rounded-lg border border-ink-300 bg-white px-4 py-3 text-base text-ink-900 placeholder:text-ink-500"
        />
        <div className="mt-8">
          <LoadState
            loading={loading}
            error={error}
            onRetry={reload}
            empty={
              matches.length === 0 && (
                <EmptyState title={search ? 'No question matches that' : 'No questions yet'} action={<ButtonLink to="/contact">Ask us</ButtonLink>}>
                  Send us your question and we will answer it.
                </EmptyState>
              )
            }
          >
            {categories.map((category) => (
              <section key={category} className="mb-10">
                <h2 className="mb-3 text-xl font-bold">{category}</h2>
                <div className="divide-y divide-ink-200 border-y border-ink-200">
                  {matches
                    .filter((faq) => faq.category === category)
                    .map((faq) => (
                      <details key={faq.id} className="group py-4">
                        <summary className="flex cursor-pointer items-center justify-between gap-4 text-lg font-medium text-ink-900">
                          {faq.question}
                          <span aria-hidden="true" className="text-2xl leading-none text-ink-500 group-open:rotate-45">
                            +
                          </span>
                        </summary>
                        <Prose text={faq.answer} className="mt-3" />
                      </details>
                    ))}
                </div>
              </section>
            ))}
          </LoadState>
        </div>
      </Container>
    </PageShell>
  )
}

const TOPICS = ['Finding a tutor', 'Becoming a tutor', 'Schools and organizations', 'Payments', 'Something else']

export function ContactPage() {
  const { user } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', topic: TOPICS[0], message: '', website: '' })
  const [sent, setSent] = useState(false)
  const save = useSubmit()
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }))
  const name = form.name || (user?.name ?? '')
  const email = form.email || (user?.email ?? '')

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (await save.submit(() => postJson('/api/content/contact', { ...form, name, email }))) setSent(true)
  }

  const channels = [
    ['Telegram', CLIENT_TELEGRAM_CONTACT, clientTelegramLink()],
    ['WhatsApp', 'Message us', whatsappLink()],
    ['Email', emailContact(), emailLink()],
    // Telegram is already first, as the account that answers messages.
    ...socialPlatforms()
      .filter((platform) => platform.id !== 'telegram')
      .map((platform) => [platform.label, 'Follow us', platform.url]),
  ].filter(([, , href]) => href) as [string, string, string][]

  return (
    <PageShell>
      <Container className="max-w-5xl">
        <h1 className="text-3xl font-bold sm:text-4xl">Contact us</h1>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
          {sent ? (
            <Alert tone="success" className="self-start text-base">
              <p className="font-semibold">Thank you, your message has been sent.</p>
              <p className="mt-1">Our team will reply to {email}.</p>
            </Alert>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
              {save.error ? <Alert tone="error" className="sm:col-span-2">{save.error}</Alert> : null}
              <FormInput name="name" label="Your name" required maxLength={80} autoComplete="name" value={name} onValue={set('name')} errors={save.fields} />
              <FormInput name="email" label="Email" type="email" required autoComplete="email" value={email} onValue={set('email')} errors={save.fields} />
              <FormInput name="phone" label="Phone" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onValue={set('phone')} errors={save.fields} />
              <FormInput name="topic" label="What is it about?" required value={form.topic} onValue={set('topic')} errors={save.fields} options={TOPICS.map((t) => [t, t] as const)} />
              <div className="sm:col-span-2">
                <FormInput name="message" label="Message" required rows={6} maxLength={2000} value={form.message} onValue={set('message')} errors={save.fields} />
              </div>
              {/* Bots fill in every box; people never see this one. */}
              <div aria-hidden="true" className="hidden">
                <input tabIndex={-1} autoComplete="off" name="website" value={form.website} onChange={(e) => set('website')(e.target.value)} />
              </div>
              <div>
                <Button type="submit" size="lg" disabled={save.busy}>
                  {save.busy ? 'Sending…' : 'Send message'}
                </Button>
              </div>
            </form>
          )}
          <aside className="flex flex-col gap-6">
            {channels.length > 0 ? (
              <ul className="flex flex-col gap-4">
                {channels.map(([label, text, href]) => (
                  <li key={label}>
                    <p className="text-sm text-ink-500">{label}</p>
                    <a href={href} className="font-medium break-words text-brand-700 underline underline-offset-2" rel="noopener noreferrer">
                      {text}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="rounded-xl bg-ink-50 p-5">
              <p className="font-semibold text-ink-900">Looking for a tutor?</p>
              <p className="mt-1 text-[0.95rem] text-ink-600">A tutor request reaches the right people faster than a message.</p>
              <ButtonLink to="/request-tutor" variant="outline" className="mt-4 w-full">
                Request a tutor
              </ButtonLink>
            </div>
          </aside>
        </div>
      </Container>
    </PageShell>
  )
}

interface Subject {
  id: string
  name: string
  slug: string
  category: string
}

function SubjectLinks() {
  const { data, loading, error, reload } = useAsyncData(() => getJson<Subject[]>('/api/subjects'), [], describeError)
  // The catch-all goes last.
  const categories = [...new Set((data ?? []).map((s) => s.category))].sort(
    (a, b) => Number(a === 'Other') - Number(b === 'Other'),
  )
  return (
    <LoadState loading={loading} error={error} onRetry={reload}>
      <div className="grid gap-8 sm:grid-cols-2">
        {categories.map((category) => (
          <section key={category}>
            <h3 className="text-lg font-semibold">{category}</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {data
                ?.filter((s) => s.category === category)
                .map((s) => (
                  <li key={s.id}>
                    <Link to={`/subjects/${s.slug}`} className="inline-block rounded-lg border border-ink-200 px-4 py-2.5 font-medium text-ink-800 transition-colors hover:border-brand-400 hover:bg-brand-50">
                      {s.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </LoadState>
  )
}

export function SubjectsPage() {
  const { page } = usePublicPage('/subjects')
  return (
    <PageShell>
      <Container className="max-w-5xl">
        <h1 className="text-3xl font-bold sm:text-4xl">{page?.heading ?? 'Subjects'}</h1>
        {page?.body ? <Prose text={page.body} className="mt-4" /> : null}
        <div className="mt-8">
          <SubjectLinks />
        </div>
      </Container>
    </PageShell>
  )
}

const LEVELS: [string, string][] = [
  ['Primary School', 'Reading, writing, numbers and homework support for younger learners.'],
  ['High School', 'Help with school subjects and preparation for national and entrance exams.'],
  ['University', 'Support with a specific course, from first-year foundations onwards.'],
  ['Adult Learning', 'Languages, programming and other skills for work or for yourself.'],
]

export function ServicesPage() {
  const { page } = usePublicPage('/services')
  return (
    <PageShell>
      <Container className="max-w-5xl">
        <h1 className="text-3xl font-bold sm:text-4xl">{page?.heading ?? 'Tutoring services'}</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-600">
          One tutor, one learner, and lessons built around what you need. Choose by level, by subject, or by how you want to learn.
        </p>
        {page?.body ? <Prose text={page.body} className="mt-4 max-w-2xl" /> : null}

        <h2 className="mt-12 text-2xl font-bold">By level</h2>
        <ul className="mt-5 grid gap-px overflow-hidden rounded-xl border border-ink-200 bg-ink-200 sm:grid-cols-2">
          {LEVELS.map(([level, text]) => (
            <li key={level} className="bg-white">
              <Link to={`/tutors?level=${encodeURIComponent(level)}`} className="block h-full p-6 hover:bg-brand-50/50">
                <span className="text-lg font-semibold text-ink-900">{level}</span>
                <span className="mt-1 block text-ink-600">{text}</span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-12 mb-5 text-2xl font-bold">By subject</h2>
        <SubjectLinks />

        <h2 className="mt-12 text-2xl font-bold">Online or in person</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-ink-600">Online lessons work from any country. You and your tutor agree on the time and the tool you will use.</p>
            <Link to="/online-tutoring" className="mt-3 inline-block font-medium text-brand-700 underline">
              See tutors who teach online
            </Link>
          </div>
          <div>
            <p className="text-ink-600">In-person lessons depend on where tutors live. Search by city to see who is near you.</p>
            <Link to="/tutors?mode=IN_PERSON" className="mt-3 inline-block font-medium text-brand-700 underline">
              See tutors who teach in person
            </Link>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap gap-3">
          <ButtonLink to="/request-tutor">Request a tutor</ButtonLink>
          <ButtonLink to="/contact" variant="outline">
            Ask about tutoring for a school
          </ButtonLink>
        </div>
      </Container>
    </PageShell>
  )
}

interface Article {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  publishedAt: string
}

export function ArticlesPage() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<Article>>(`/api/content/articles?limit=10&page=${page}`),
    [page],
    describeError,
  )
  return (
    <PageShell>
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold sm:text-4xl">Articles</h1>
        <div className="mt-8">
          <LoadState loading={loading} error={error} onRetry={reload} empty={data?.items.length === 0 && <EmptyState title="No articles yet">Our first articles are on their way.</EmptyState>}>
            <ul className="divide-y divide-ink-200 border-y border-ink-200">
              {data?.items.map((article) => (
                <li key={article.id} className="py-6">
                  <h2 className="text-xl font-bold">
                    <Link to={`/articles/${article.slug}`} className="hover:text-brand-700">
                      {article.title}
                    </Link>
                  </h2>
                  <p className="mt-2 text-ink-600">{article.excerpt}</p>
                  <time dateTime={article.publishedAt} className="mt-2 block text-sm text-ink-500">
                    {formatDate(article.publishedAt)}
                  </time>
                </li>
              ))}
            </ul>
            {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
          </LoadState>
        </div>
      </Container>
    </PageShell>
  )
}

export function ArticlePage() {
  const { slug = '' } = useParams()
  const { page, loading: checking } = usePublicPage(`/articles/${slug}`)
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Article>(`/api/content/articles/${encodeURIComponent(slug)}`),
    [slug],
    describeError,
  )
  if (!checking && page?.status === 404) return <NotFoundPage />
  return (
    <PageShell>
      <Container className="max-w-2xl">
        <LoadState loading={loading} error={error} onRetry={reload}>
          {data ? (
            <article>
              <Breadcrumbs items={page?.breadcrumbs ?? []} />
              <h1 className="text-3xl font-bold sm:text-4xl">{data.title}</h1>
              <time dateTime={data.publishedAt} className="mt-3 block text-sm text-ink-500">
                {formatDate(data.publishedAt)}
              </time>
              <Prose text={data.body} className="mt-8" />
              <div className="mt-12 border-t border-ink-200 pt-8">
                <ButtonLink to="/tutors">Find a tutor</ButtonLink>
              </div>
            </article>
          ) : null}
        </LoadState>
      </Container>
    </PageShell>
  )
}
