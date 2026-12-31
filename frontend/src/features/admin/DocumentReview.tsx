import { useState } from 'react'

import { Pill } from '@/components/common'
import { Alert, Button, Input } from '@/components/ui'
import { documentKindLabel } from '@/features/tutorOnboarding/documentKinds'
import type { TutorDocument } from '@/features/tutorOnboarding/tutorOnboarding.api'
import { API_BASE_URL, patchJson } from '@/lib/api'
import { useSubmit } from '@/lib/useSubmit'

/** Opens and judges each uploaded document. Every opening is written to the audit log. */
export function DocumentReview({ documents: initial }: { documents: TutorDocument[] }) {
  const [documents, setDocuments] = useState(initial)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const save = useSubmit()

  async function review(id: string, status: 'ACCEPTED' | 'REJECTED') {
    const ok = await save.submit(async () => {
      const updated = await patchJson<TutorDocument>(`/api/admin/documents/${id}`, { status, reviewNote: note || null })
      setDocuments((rows) => rows.map((row) => (row.id === id ? updated : row)))
    })
    if (ok) {
      setRejecting(null)
      setNote('')
    }
  }

  return (
    <div className="mb-6">
      <h3 className="text-sm font-medium text-slate-800">Uploaded documents</h3>
      {save.error ? (
        <Alert tone="error" className="mt-2">
          {save.error}
        </Alert>
      ) : null}
      {documents.length === 0 ? <p className="mt-1 text-sm text-slate-600">None yet. The tutor may have sent them through Telegram or WhatsApp.</p> : null}
      <ul className="mt-2 divide-y divide-amber-200/60">
        {documents.map((document) => (
          <li key={document.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0">
                <a href={`${API_BASE_URL}/api/admin/documents/${document.id}/file`} target="_blank" rel="noreferrer" className="font-medium break-all text-brand-700 underline">
                  {document.originalName}
                </a>
                <span className="block text-sm text-slate-600">{documentKindLabel(document.kind)}</span>
                {document.reviewNote ? <span className="block text-sm text-red-800">{document.reviewNote}</span> : null}
              </span>
              <span className="flex items-center gap-2">
                {document.status === 'PENDING' ? (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setRejecting(document.id)}>
                      Reject
                    </Button>
                    <Button size="sm" disabled={save.busy} onClick={() => review(document.id, 'ACCEPTED')}>
                      Accept
                    </Button>
                  </>
                ) : (
                  <Pill tone={document.status === 'ACCEPTED' ? 'green' : 'red'}>{document.status === 'ACCEPTED' ? 'Accepted' : 'Rejected'}</Pill>
                )}
              </span>
            </div>
            {rejecting === document.id ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Input aria-label="What is wrong with this document?" placeholder="What is wrong with it? The tutor sees this." value={note} onChange={(e) => setNote(e.target.value)} className="min-w-64 flex-1 bg-white" maxLength={500} />
                <Button disabled={save.busy || !note.trim()} onClick={() => review(document.id, 'REJECTED')}>
                  Send
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
