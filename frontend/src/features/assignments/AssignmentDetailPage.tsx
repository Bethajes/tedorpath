import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { FormInput, LoadState, Pill } from '@/components/common'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Modal } from '@/components/ui'
import { AccountShell } from '@/features/account/AccountShell'
import { ASSIGNMENT_STATUS } from '@/features/account/status'
import type { Assignment } from '@/features/account/types'
import { getJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

function Facts({ rows }: { rows: [string, string | null | undefined][] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm font-medium text-ink-500">{label}</dt>
            <dd className="whitespace-pre-line break-words text-ink-900">{value}</dd>
          </div>
        ))}
    </dl>
  )
}

export function AssignmentDetailPage() {
  const { id = '' } = useParams()
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')
  const action = useSubmit()
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Assignment>(`/api/assignments/${encodeURIComponent(id)}`),
    [id],
    describeError,
  )

  async function act(name: string, body: object = {}) {
    if (await action.submit(() => postJson(`/api/assignments/${id}/${name}`, body))) {
      setDeclining(false)
      reload()
    }
  }

  const request = data?.request
  const contact = data?.contact
  const status = data ? ASSIGNMENT_STATUS[data.status] : undefined

  return (
    <AccountShell title={request ? `${request.subject} for ${request.clientName}` : 'Assignment'}>
      <Link to="/tutor/assignments" className="mb-5 inline-block text-sm font-medium text-brand-700 hover:underline">
        &larr; All assignments
      </Link>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data && request ? (
          <div className="flex flex-col gap-5">
            {action.error ? <Alert tone="error">{action.error}</Alert> : null}
            <Card>
              <CardBody className="flex flex-wrap items-center justify-between gap-4">
                <Pill tone={status?.tone}>{status?.label ?? data.status}</Pill>
                <div className="flex flex-wrap gap-2">
                  {data.status === 'OFFERED' ? (
                    <>
                      <Button variant="outline" disabled={action.busy} onClick={() => setDeclining(true)}>
                        Decline
                      </Button>
                      <Button disabled={action.busy} onClick={() => act('accept')}>
                        Accept
                      </Button>
                    </>
                  ) : null}
                  {data.status === 'ACCEPTED' ? (
                    <Button disabled={action.busy} onClick={() => act('start')}>
                      Lessons have started
                    </Button>
                  ) : null}
                  {data.status === 'IN_PROGRESS' ? (
                    <Button disabled={action.busy} onClick={() => act('complete')}>
                      Mark as completed
                    </Button>
                  ) : null}
                </div>
              </CardBody>
            </Card>

            {data.message ? <Alert>Note from our team: {data.message}</Alert> : null}

            {contact ? (
              <Card>
                <CardHeader>
                  <CardTitle>Contact</CardTitle>
                </CardHeader>
                <CardBody>
                  <Facts
                    rows={[
                      ['Name', contact.fullName],
                      ['Telegram', contact.telegramUsername],
                      ['Email', contact.email],
                      ['Address', contact.location],
                      ['Student', contact.child && [contact.child.name, contact.child.educationLevel, contact.child.grade].filter(Boolean).join(', ')],
                      ['Notes about the student', contact.child?.learningNotes],
                    ]}
                  />
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="mt-5 inline-flex rounded-lg bg-brand-600 px-5 py-3 font-medium text-white hover:bg-brand-700">
                    Call {contact.phone}
                  </a>
                </CardBody>
              </Card>
            ) : data.status === 'OFFERED' ? (
              <p className="text-ink-600">You will see the family's contact details as soon as you accept.</p>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle>What they need</CardTitle>
              </CardHeader>
              <CardBody>
                <Facts
                  rows={[
                    ['Level', request.educationLevel],
                    ['Lessons', request.learningMode],
                    ['Area', [request.city, request.country].filter(Boolean).join(', ')],
                    ['Days', request.preferredDays],
                    ['Times', request.preferredTime],
                    ['Budget', request.budget],
                    ['Details', request.description],
                  ]}
                />
              </CardBody>
            </Card>
          </div>
        ) : null}
      </LoadState>

      <Modal
        open={declining}
        title="Decline this request?"
        description="Our team will offer it to another tutor."
        onClose={() => setDeclining(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeclining(false)}>
              Go back
            </Button>
            <Button onClick={() => act('decline', { reason })} disabled={action.busy}>
              Decline request
            </Button>
          </>
        }
      >
        <FormInput name="reason" label="Reason" rows={3} maxLength={500} value={reason} onValue={setReason} errors={action.fields} hint="Only our team sees this." />
      </Modal>
    </AccountShell>
  )
}
