import { useRef, useState, type ChangeEvent } from 'react'

import { LoadState, Pill } from '@/components/common'
import { Alert, Button, Select } from '@/components/ui'
import { API_BASE_URL, ApiError, uploadWithProgress } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

import { DOCUMENT_KINDS, documentKindLabel } from '../documentKinds'
import { deleteDocument, listDocuments, type TutorDocument } from '../tutorOnboarding.api'

const MAX_BYTES = 10 * 1024 * 1024

const STATUS = {
  PENDING: { label: 'Waiting for review', tone: 'amber' },
  ACCEPTED: { label: 'Accepted', tone: 'green' },
  REJECTED: { label: 'Needs replacing', tone: 'red' },
} as const

/** Private supporting documents: add, open, remove. */
export function DocumentsPanel() {
  const { data, loading, error, reload } = useAsyncData(listDocuments, [], describeError)
  const [kind, setKind] = useState<string>('ACADEMIC_RECORD')
  const [progress, setProgress] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const save = useSubmit()

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await save.submit(async () => {
      // Checked here first: on a slow connection a refusal after a full upload
      // costs the tutor time and data.
      if (file.size > MAX_BYTES) {
        throw new ApiError('That file is larger than 10 MB. Please choose a smaller one.', 413, 'FILE_TOO_LARGE')
      }
      setProgress(0)
      await uploadWithProgress('/api/tutor-profile/documents', { kind, document: file }, setProgress)
    })
    setProgress(null)
    reload()
  }

  async function remove(document: TutorDocument) {
    if (!window.confirm(`Remove ${document.originalName}?`)) return
    if (await save.submit(() => deleteDocument(document.id))) reload()
  }

  return (
    <section aria-labelledby="documents-heading" className="rounded-2xl border border-ink-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 id="documents-heading" className="text-lg font-semibold text-ink-900">
        Documents
      </h2>
      <p className="mt-1 text-ink-600">Only you and our review team can open these. PDF, JPEG or PNG, up to 10 MB each.</p>

      {save.error ? (
        <Alert tone="error" className="mt-4">
          {save.error}
        </Alert>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="document-kind" className="mb-1.5 block text-sm font-medium text-ink-800">
            What is it?
          </label>
          <Select id="document-kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            {DOCUMENT_KINDS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" onChange={onFile} className="sr-only" id="document-file" tabIndex={-1} aria-label="Choose a document" />
        <Button onClick={() => input.current?.click()} disabled={progress !== null}>
          {progress === null ? 'Choose file' : 'Uploading…'}
        </Button>
      </div>
      {progress !== null ? (
        <div className="mt-3">
          <progress value={progress} max={100} className="h-2 w-full accent-brand-600" aria-label="Upload progress" />
          <p className="text-sm text-ink-600">{progress}%</p>
        </div>
      ) : null}

      <div className="mt-6">
        <LoadState loading={loading && !data} error={error} onRetry={reload}>
          <ul className="divide-y divide-ink-100">
            {data?.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <span className="min-w-0">
                  <a href={`${API_BASE_URL}/api/tutor-profile/documents/${document.id}/file`} target="_blank" rel="noreferrer" className="font-medium break-all text-brand-700 underline underline-offset-2">
                    {document.originalName}
                  </a>
                  <span className="block text-sm text-ink-600">{documentKindLabel(document.kind)}</span>
                  {document.reviewNote ? <span className="block text-sm text-red-700">{document.reviewNote}</span> : null}
                </span>
                <span className="flex items-center gap-2">
                  <Pill tone={STATUS[document.status].tone}>{STATUS[document.status].label}</Pill>
                  {document.status !== 'ACCEPTED' ? (
                    <Button size="sm" variant="ghost" onClick={() => remove(document)} aria-label={`Remove ${document.originalName}`}>
                      Remove
                    </Button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </LoadState>
      </div>
    </section>
  )
}
