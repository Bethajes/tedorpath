import { useState, type FormEvent } from 'react'

import { EmptyState, FormInput, LoadState } from '@/components/common'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle } from '@/components/ui'
import { deleteJson, getJson, patchJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'
import { EDUCATION_LEVELS } from '@/types/tutorRequest'

import { AccountShell } from './AccountShell'
import type { ChildProfile } from './types'

const EMPTY = { name: '', educationLevel: '', grade: '', learningNotes: '' }

export function ChildrenPage() {
  const { data, loading, error, reload } = useAsyncData(() => getJson<ChildProfile[]>('/api/account/children'), [], describeError)
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const save = useSubmit()
  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const ok = await save.submit(() =>
      editing ? patchJson(`/api/account/children/${editing}`, form) : postJson('/api/account/children', form),
    )
    if (ok) {
      setForm(EMPTY)
      setEditing(null)
      reload()
    }
  }

  function edit(child: ChildProfile) {
    setEditing(child.id)
    setForm({ name: child.name, educationLevel: child.educationLevel, grade: child.grade ?? '', learningNotes: child.learningNotes ?? '' })
  }

  async function remove(child: ChildProfile) {
    if (!window.confirm(`Remove ${child.name}? Your past requests stay in your list.`)) return
    if (await save.submit(() => deleteJson(`/api/account/children/${child.id}`))) reload()
  }

  return (
    <AccountShell title="My children" description="Add each child once, then choose them when you request a tutor.">
      <LoadState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={data?.length === 0 && <EmptyState title="No children added yet">Use the form below to add your first.</EmptyState>}
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {data?.map((child) => (
            <li key={child.id} className="rounded-xl border border-ink-200 bg-white p-5">
              <p className="text-lg font-semibold text-ink-900">{child.name}</p>
              <p className="text-sm text-ink-600">{[child.educationLevel, child.grade].filter(Boolean).join(' · ')}</p>
              {child.learningNotes ? <p className="mt-2 text-sm text-ink-700">{child.learningNotes}</p> : null}
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => edit(child)} aria-label={`Edit ${child.name}`}>
                  Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(child)} aria-label={`Remove ${child.name}`}>
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </LoadState>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>{editing ? 'Edit child' : 'Add a child'}</CardTitle>
        </CardHeader>
        <CardBody>
          <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
            {save.error ? <Alert tone="error" className="sm:col-span-2">{save.error}</Alert> : null}
            <FormInput name="name" label="First name" required maxLength={80} value={form.name} onValue={set('name')} errors={save.fields} hint="Only a first name is needed." />
            <FormInput
              name="educationLevel"
              label="Level"
              required
              value={form.educationLevel}
              onValue={set('educationLevel')}
              errors={save.fields}
              options={[['', 'Choose a level'], ...EDUCATION_LEVELS.map((level) => [level, level] as const)]}
            />
            <FormInput name="grade" label="Grade" maxLength={40} value={form.grade} onValue={set('grade')} errors={save.fields} placeholder="Grade 6" />
            <div className="sm:col-span-2">
              <FormInput name="learningNotes" label="Anything a tutor should know" rows={3} maxLength={1000} value={form.learningNotes} onValue={set('learningNotes')} errors={save.fields} />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={save.busy}>
                {editing ? 'Save changes' : 'Add child'}
              </Button>
              {editing ? (
                <Button variant="outline" onClick={() => (setEditing(null), setForm(EMPTY))}>
                  Stop editing
                </Button>
              ) : null}
            </div>
          </form>
        </CardBody>
      </Card>
    </AccountShell>
  )
}
