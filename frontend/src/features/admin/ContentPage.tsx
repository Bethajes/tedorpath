import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'

import { EmptyState, FormInput, LoadState, Pill } from '@/components/common'
import { AdminPageHeader, AdminShell } from '@/components/layout/AdminShell'
import { Alert, Button } from '@/components/ui'
import { deleteJson, getJson, patchJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

interface FieldDef {
  name: string
  label: string
  required?: boolean
  rows?: number
  max?: number
  hint?: string
}

type Row = Record<string, string | number | boolean | null> & { id: string }

const META: FieldDef[] = [
  { name: 'metaTitle', label: 'Search title', max: 70, hint: 'What search engines show as the title. Up to 70 characters.' },
  { name: 'metaDescription', label: 'Search description', max: 170, rows: 2, hint: 'Up to 170 characters.' },
]

/** Each kind of content, described rather than hand-built. */
const KINDS: Record<string, { label: string; intro: string; title: (row: Row) => string; sub: (row: Row) => string; fields: FieldDef[]; canDelete: boolean }> = {
  faqs: {
    label: 'Questions',
    intro: 'Shown on the FAQ page, grouped by category.',
    title: (r) => String(r.question),
    sub: (r) => String(r.category),
    canDelete: true,
    fields: [
      { name: 'question', label: 'Question', required: true, max: 300 },
      { name: 'answer', label: 'Answer', required: true, rows: 5, max: 3000 },
      { name: 'category', label: 'Category', required: true, max: 60 },
      { name: 'sortOrder', label: 'Position', hint: 'Lower numbers come first.' },
    ],
  },
  articles: {
    label: 'Articles',
    intro: 'Separate paragraphs with an empty line. Start a line with ## for a heading.',
    title: (r) => String(r.title),
    sub: (r) => `/articles/${r.slug}`,
    canDelete: true,
    fields: [
      { name: 'title', label: 'Title', required: true, max: 160 },
      { name: 'excerpt', label: 'Summary', required: true, rows: 2, max: 300 },
      { name: 'body', label: 'Text', required: true, rows: 14, max: 30000 },
      ...META,
    ],
  },
  subjects: {
    label: 'Subjects',
    intro: 'The description appears on the subject’s own page. Hidden subjects cannot be chosen.',
    title: (r) => String(r.name),
    sub: (r) => String(r.category),
    canDelete: false,
    fields: [
      { name: 'name', label: 'Name', required: true, max: 100 },
      { name: 'category', label: 'Category', required: true, max: 60 },
      { name: 'description', label: 'Description', rows: 4, max: 1000 },
    ],
  },
  pages: {
    label: 'Page text',
    intro: 'Replaces the heading, text and search details of one public page, such as / or /subjects/physics or /tutors/kenya.',
    title: (r) => String(r.path),
    sub: (r) => String(r.metaTitle ?? r.heading ?? ''),
    canDelete: true,
    fields: [
      { name: 'path', label: 'Page address', required: true, max: 200, hint: 'Starts with /, for example /tutors/kenya' },
      { name: 'heading', label: 'Heading', max: 160 },
      { name: 'body', label: 'Text', rows: 8, max: 8000 },
      ...META,
    ],
  },
}

export function AdminContentPage() {
  const [params, setParams] = useSearchParams()
  const kind = KINDS[params.get('kind') ?? ''] ? params.get('kind')! : 'faqs'
  return (
    <AdminShell>
      <AdminPageHeader title="Content" description="Changes appear on the site straight away." />
      <div role="group" aria-label="Kind of content" className="mb-6 flex flex-wrap gap-2">
        {Object.entries(KINDS).map(([key, { label }]) => (
          <Button key={key} variant={key === kind ? 'primary' : 'outline'} aria-pressed={key === kind} onClick={() => setParams({ kind: key }, { replace: true })}>
            {label}
          </Button>
        ))}
      </div>
      <Editor key={kind} kind={kind} />
    </AdminShell>
  )
}

function Editor({ kind }: { kind: string }) {
  const config = KINDS[kind]
  const base = `/api/admin/content/${kind}`
  const { data, loading, error, reload } = useAsyncData(() => getJson<Row[]>(base), [base], describeError)
  // null: list only. '' : a new entry. An id: editing that entry.
  const [editing, setEditing] = useState<string | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const save = useSubmit()

  function open(row: Row | null) {
    save.clear()
    setEditing(row?.id ?? '')
    setValues(Object.fromEntries(config.fields.map((f) => [f.name, String(row?.[f.name] ?? (f.name === 'sortOrder' ? 0 : ''))])))
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const ok = await save.submit(() => (editing ? patchJson(`${base}/${editing}`, values) : postJson(base, values)))
    if (ok) {
      setEditing(null)
      reload()
    }
  }

  async function run(action: () => Promise<unknown>) {
    if (await save.submit(action)) reload()
  }

  /** Publishing for articles, showing or hiding for questions and subjects. */
  function visibility(row: Row): { shown: boolean; body: object } | null {
    if (kind === 'articles') return { shown: Boolean(row.publishedAt), body: { publishedAt: row.publishedAt ? null : new Date().toISOString() } }
    if (kind === 'faqs') return { shown: Boolean(row.published), body: { published: !row.published } }
    if (kind === 'subjects') return { shown: Boolean(row.active), body: { active: !row.active } }
    return null
  }

  if (editing !== null) {
    return (
      <form onSubmit={onSubmit} className="flex max-w-3xl flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit' : 'Add'}</h2>
        <p className="text-sm text-slate-600">{config.intro}</p>
        {save.error ? <Alert tone="error">{save.error}</Alert> : null}
        {config.fields.map((f) => (
          <FormInput key={f.name} name={f.name} label={f.label} required={f.required} rows={f.rows} maxLength={f.max} hint={f.hint} value={values[f.name] ?? ''} onValue={(value) => setValues((v) => ({ ...v, [f.name]: value }))} errors={save.fields} />
        ))}
        <div className="flex gap-3">
          <Button type="submit" disabled={save.busy}>
            Save
          </Button>
          <Button variant="outline" onClick={() => setEditing(null)}>
            Go back
          </Button>
        </div>
      </form>
    )
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{config.intro}</p>
        <Button onClick={() => open(null)}>Add</Button>
      </div>
      {save.error ? <Alert tone="error" className="mb-4">{save.error}</Alert> : null}
      <LoadState loading={loading && !data} error={error} onRetry={reload} empty={data?.length === 0 && <EmptyState title="Nothing here yet" />}>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {data?.map((row) => {
            const visible = visibility(row)
            return (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <span className="min-w-0">
                  <span className="font-medium text-slate-900">{config.title(row)}</span>{' '}
                  {visible && !visible.shown ? <Pill>{kind === 'articles' ? 'Draft' : 'Hidden'}</Pill> : null}
                  <span className="block text-sm text-slate-600">{config.sub(row)}</span>
                </span>
                <span className="flex gap-1">
                  {visible ? (
                    <Button size="sm" variant="ghost" disabled={save.busy} onClick={() => run(() => patchJson(`${base}/${row.id}`, visible.body))}>
                      {visible.shown ? (kind === 'articles' ? 'Unpublish' : 'Hide') : kind === 'articles' ? 'Publish' : 'Show'}
                    </Button>
                  ) : null}
                  <Button size="sm" variant="ghost" onClick={() => open(row)} aria-label={`Edit ${config.title(row)}`}>
                    Edit
                  </Button>
                  {config.canDelete ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={save.busy}
                      aria-label={`Delete ${config.title(row)}`}
                      onClick={() => window.confirm(`Delete “${config.title(row)}”?`) && void run(() => deleteJson(`${base}/${row.id}`))}
                    >
                      Delete
                    </Button>
                  ) : null}
                </span>
              </li>
            )
          })}
        </ul>
      </LoadState>
    </>
  )
}
