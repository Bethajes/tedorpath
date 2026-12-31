import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { FormInput, Pill } from '@/components/common'
import { Alert, Button, Input } from '@/components/ui'
import { ASSIGNMENT_STATUS } from '@/features/account/status'
import { DetailSection } from '@/features/adminRequests/components/DetailSection'
import { STATUS_LABELS, type AdminRequestDetail, type SuggestedTutor } from '@/features/adminRequests/types'
import { getJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime, formatMoney } from '@/lib/format'
import { formatWhen } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

const LIVE = ['OFFERED', 'ACCEPTED', 'IN_PROGRESS']

/** Matching a request with a tutor, its payments, and its history. */
export function AssignmentPanel({ record, onChange }: { record: AdminRequestDetail; onChange: (record: AdminRequestDetail) => void }) {
  const assignments = record.assignments ?? []
  const live = assignments.find((a) => LIVE.includes(a.status))
  const closed = ['COMPLETED', 'CANCELLED'].includes(record.status)

  return (
    <>
      <DetailSection title="Tutor assignment" description={live ? undefined : 'Tutors who teach this subject, best match first.'}>
        {assignments.length > 0 ? (
          <ul className="mt-3 divide-y divide-slate-100">
            {assignments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <Link to={`/admin/tutors/${a.tutorProfile.id}`} className="font-medium text-brand-700 hover:underline">
                    {a.tutorProfile.displayName}
                  </Link>
                  <span className="ml-2 text-sm text-slate-600">{a.tutorProfile.contactPhone}</span>
                  <span className="block text-sm text-slate-500">
                    Offered {formatWhen(a.createdAt).label}
                    {a.declineReason ? `. Reason: ${a.declineReason}` : ''}
                  </span>
                </span>
                <Pill tone={ASSIGNMENT_STATUS[a.status]?.tone}>
                  {a.status === 'OFFERED' ? 'Waiting for answer' : (ASSIGNMENT_STATUS[a.status]?.label ?? a.status)}
                </Pill>
              </li>
            ))}
          </ul>
        ) : null}
        {live ? (
          <p className="mt-3 text-sm text-slate-600">To choose another tutor, set the status back to “Finding a tutor”. This releases the current one.</p>
        ) : closed ? null : (
          <TutorPicker requestId={record.id} onChange={onChange} />
        )}
      </DetailSection>

      <PaymentRequests record={record} onChange={onChange} />

      {record.events && record.events.length > 0 ? (
        <DetailSection title="History" description="The client sees these steps and notes.">
          <ol className="mt-3 flex flex-col gap-2 text-sm">
            {record.events.map((event) => (
              <li key={event.id} className="flex flex-wrap gap-x-3">
                <time dateTime={event.createdAt} className="text-slate-500">
                  {formatDateTime(event.createdAt)}
                </time>
                <span className="font-medium text-slate-900">{STATUS_LABELS[event.toStatus]}</span>
                {event.note ? <span className="text-slate-600">{event.note}</span> : null}
              </li>
            ))}
          </ol>
        </DetailSection>
      ) : null}
    </>
  )
}

function TutorPicker({ requestId, onChange }: { requestId: string; onChange: (record: AdminRequestDetail) => void }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const save = useSubmit()
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])
  const { data, loading, error } = useAsyncData(
    () => getJson<SuggestedTutor[]>(`/api/admin/tutor-requests/${requestId}/suggested-tutors?q=${encodeURIComponent(query)}`),
    [requestId, query],
    describeError,
  )

  function assign(tutor: SuggestedTutor) {
    void save.submit(async () => {
      onChange(
        await postJson<AdminRequestDetail>(`/api/admin/tutor-requests/${requestId}/assignments`, {
          tutorProfileId: tutor.id,
          message: message || null,
        }),
      )
    })
  }

  return (
    <div className="mt-3 flex flex-col gap-4">
      {save.error || error ? <Alert tone="error">{save.error ?? error}</Alert> : null}
      <div>
        <label htmlFor="tutor-lookup" className="mb-1.5 block text-sm font-medium text-slate-800">
          Search all approved tutors by name
        </label>
        <Input id="tutor-lookup" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <FormInput name="offer-message" label="Note to the tutor" rows={2} maxLength={1000} value={message} onValue={setMessage} errors={{}} />
      {loading ? (
        <p role="status" className="text-sm text-slate-500">
          Looking for tutors…
        </p>
      ) : data?.length === 0 ? (
        <p className="text-sm text-slate-600">{query ? 'No approved tutor has that name.' : 'No approved tutor teaches this subject yet. Search by name to choose someone else.'}</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {data?.map((tutor) => (
            <li key={tutor.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <Link to={`/admin/tutors/${tutor.id}`} className="font-medium text-slate-900 hover:underline">
                  {tutor.displayName}
                </Link>
                <span className="block text-sm text-slate-600">
                  {[tutor.city, tutor.country].filter(Boolean).join(', ')}
                  {tutor.hourlyRate ? ` · ${formatMoney(tutor.hourlyRate, tutor.currency)} per hour` : ''}
                  {tutor.activeAssignments > 0 ? ` · ${tutor.activeAssignments} active` : ''}
                </span>
                {tutor.reasons.length > 0 ? <span className="block text-sm text-emerald-800">{tutor.reasons.join(', ')}</span> : null}
              </span>
              <Button size="sm" disabled={save.busy} onClick={() => assign(tutor)} aria-label={`Offer to ${tutor.displayName}`}>
                Offer
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PaymentRequests({ record, onChange }: { record: AdminRequestDetail; onChange: (record: AdminRequestDetail) => void }) {
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('ETB')
  const save = useSubmit()
  const payments = record.paymentIntents ?? []

  async function request() {
    const ok = await save.submit(async () => {
      await postJson(`/api/admin/tutor-requests/${record.id}/payments`, { amount, currency })
      onChange(await getJson<AdminRequestDetail>(`/api/admin/tutor-requests/${record.id}`))
    })
    if (ok) setAmount('')
  }

  return (
    <DetailSection title="Payments" description="Ask the client to pay online, or record a payment you have received under Finance.">
      {save.error ? (
        <Alert tone="error" className="mt-3">
          {save.error}
        </Alert>
      ) : null}
      {payments.length > 0 ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="font-medium text-slate-900">{formatMoney(p.amount, p.currency)}</span>
              <Pill tone={p.status === 'SUCCEEDED' ? 'green' : p.status === 'FAILED' ? 'red' : 'amber'}>
                {p.status === 'SUCCEEDED' ? 'Paid' : p.status === 'FAILED' ? 'Failed' : 'Waiting for client'}
              </Pill>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <FormInput name="amount" label="Amount" required inputMode="decimal" value={amount} onValue={setAmount} errors={save.fields} />
        <FormInput name="currency" label="Currency" required value={currency} onValue={setCurrency} errors={save.fields} options={[['ETB', 'ETB'], ['USD', 'USD']]} />
        <Button variant="outline" disabled={save.busy || !amount} onClick={request}>
          Request online payment
        </Button>
        <Link to={`/admin/finance?request=${record.id}`} className="py-2.5 text-sm font-medium text-brand-700 hover:underline">
          Record a payment
        </Link>
      </div>
    </DetailSection>
  )
}
