import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'

import { EmptyState, FormInput, LoadState, Pager, Pill } from '@/components/common'
import { AdminPageHeader, AdminShell } from '@/components/layout/AdminShell'
import { Alert, Button, Input, Modal } from '@/components/ui'
import { PAYOUT_STATUS } from '@/features/account/status'
import type { Paginated } from '@/features/account/types'
import { API_BASE_URL, getJson, patchJson, postJson } from '@/lib/api'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/errors'
import { CURRENCIES, formatMoney } from '@/lib/format'
import { formatDate } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

const TYPES = [
  ['CLIENT_PAYMENT', 'Payment from a client'],
  ['TUTOR_COMMISSION', 'Commission from a tutor'],
  ['TUTOR_EARNING', 'Tutor earning (we owe them)'],
  ['TUTOR_PAYOUT', 'Paid to a tutor'],
  ['REFUND', 'Refund to a client'],
  ['EXPENSE', 'Company expense'],
] as const
const typeLabel = (type: string) => TYPES.find(([key]) => key === type)?.[1] ?? type
const NEEDS_TUTOR = ['TUTOR_COMMISSION', 'TUTOR_EARNING', 'TUTOR_PAYOUT']

interface Summary {
  currencies: { currency: string; totals: Record<string, string>; cashIn: string; cashOut: string; net: string; owedToTutors: string }[]
}
interface Entry {
  id: string
  type: string
  amount: string
  currency: string
  occurredAt: string
  method: string | null
  externalRef: string | null
  note: string | null
  reversalOfId: string | null
  reversedBy: { id: string } | null
  tutorProfile: { id: string; displayName: string } | null
}
interface Payout {
  id: string
  amount: string
  currency: string
  status: string
  note: string | null
  createdAt: string
  tutorProfile: { id: string; displayName: string; contactPhone: string | null }
}

const TABS = [
  ['ledger', 'Ledger'],
  ['record', 'Record an entry'],
  ['payouts', 'Withdrawals'],
] as const

export function AdminFinancePage() {
  const [params, setParams] = useSearchParams()
  const requestId = params.get('request')
  const tab = params.get('tab') ?? (requestId ? 'record' : 'ledger')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [version, setVersion] = useState(0)
  const range = `${from ? `&from=${from}` : ''}${to ? `&to=${to}` : ''}`
  const summary = useAsyncData(() => getJson<Summary>(`/api/admin/finance/summary?${range.slice(1)}`), [range, version], describeError)

  return (
    <AdminShell>
      <AdminPageHeader
        title="Finance"
        description="Each currency is counted on its own. Entries cannot be edited: a mistake is corrected with a reversal."
        actions={
          <a href={`${API_BASE_URL}/api/admin/finance/report.csv?${range.slice(1)}`} className="rounded-lg border border-ink-200 bg-white px-4 py-2.5 text-[0.95rem] font-medium text-ink-800 hover:bg-ink-50">
            Download report
          </a>
        }
      />
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-800">
          From
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1" />
        </label>
        <label className="text-sm font-medium text-slate-800">
          To
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1" />
        </label>
      </div>

      <LoadState loading={summary.loading && !summary.data} error={summary.error} onRetry={summary.reload} empty={summary.data?.currencies.length === 0 && <EmptyState title="No money recorded in this period" />}>
        <ul className="grid gap-4 xl:grid-cols-2">
          {summary.data?.currencies.map((c) => (
            <li key={c.currency} className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">{c.currency}</h2>
              <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {(
                  [
                    ['Money in', c.cashIn],
                    ['Money out', c.cashOut],
                    ['Difference', c.net],
                    ['Owed to tutors now', c.owedToTutors],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-slate-600">{label}</dt>
                    <dd className={cn('text-lg font-bold tabular-nums', Number(value) < 0 ? 'text-red-700' : 'text-slate-900')}>{formatMoney(value, c.currency)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </LoadState>

      <div role="group" aria-label="Finance sections" className="mt-8 mb-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map(([key, label]) => (
          <Button key={key} variant={tab === key ? 'primary' : 'ghost'} aria-pressed={tab === key} onClick={() => setParams({ tab: key }, { replace: true })}>
            {label}
          </Button>
        ))}
      </div>

      {tab === 'record' ? (
        <RecordForm
          requestId={requestId}
          onSaved={() => {
            setVersion((v) => v + 1)
            setParams({ tab: 'ledger' }, { replace: true })
          }}
        />
      ) : tab === 'payouts' ? (
        <Payouts onChange={() => setVersion((v) => v + 1)} />
      ) : (
        <Ledger range={range} version={version} onChange={() => setVersion((v) => v + 1)} />
      )}
    </AdminShell>
  )
}

function Ledger({ range, version, onChange }: { range: string; version: number; onChange: () => void }) {
  const [page, setPage] = useState(1)
  const [reversing, setReversing] = useState<Entry | null>(null)
  const [reason, setReason] = useState('')
  const save = useSubmit()
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<Entry>>(`/api/admin/finance/entries?page=${page}${range}`),
    [page, range, version],
    describeError,
  )

  async function reverse() {
    if (reversing && (await save.submit(() => postJson(`/api/admin/finance/entries/${reversing.id}/reverse`, { reason })))) {
      setReversing(null)
      setReason('')
      onChange()
    }
  }

  return (
    <LoadState loading={loading && !data} error={error} onRetry={reload} empty={data?.items.length === 0 && <EmptyState title="No entries">Record your first payment or expense.</EmptyState>}>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {data?.items.map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <span className="min-w-0">
              <span className="font-medium text-slate-900">{typeLabel(entry.type)}</span>{' '}
              {entry.reversalOfId ? <Pill tone="amber">Reversal</Pill> : entry.reversedBy ? <Pill>Reversed</Pill> : null}
              <span className="block text-sm text-slate-600">
                {[formatDate(entry.occurredAt), entry.tutorProfile?.displayName, entry.method, entry.externalRef, entry.note].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="flex items-center gap-3">
              <span className="font-semibold text-slate-900 tabular-nums">{formatMoney(entry.amount, entry.currency)}</span>
              {!entry.reversalOfId && !entry.reversedBy ? (
                <Button size="sm" variant="ghost" onClick={() => setReversing(entry)}>
                  Reverse
                </Button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      <Modal
        open={reversing !== null}
        title="Reverse this entry?"
        description={reversing ? `${typeLabel(reversing.type)}, ${formatMoney(reversing.amount, reversing.currency)}. A matching negative entry is added and both stay in the ledger.` : undefined}
        onClose={() => setReversing(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setReversing(null)}>
              Go back
            </Button>
            <Button disabled={save.busy} onClick={reverse}>
              Reverse entry
            </Button>
          </>
        }
      >
        {save.error && !save.fields.reason ? <Alert tone="error" className="mb-3">{save.error}</Alert> : null}
        <FormInput name="reason" label="Reason" required maxLength={400} value={reason} onValue={setReason} errors={save.fields} />
      </Modal>
    </LoadState>
  )
}

const EMPTY = { type: 'CLIENT_PAYMENT', amount: '', currency: 'ETB', occurredAt: '', method: '', externalRef: '', note: '', tutorProfileId: '' }

function RecordForm({ requestId, onSaved }: { requestId: string | null; onSaved: () => void }) {
  const [form, setForm] = useState(EMPTY)
  const save = useSubmit()
  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }))
  const tutors = useAsyncData(
    () => getJson<Paginated<{ id: string; displayName: string; user: { email: string } }>>('/api/admin/tutors?status=APPROVED&limit=100'),
    [],
    describeError,
  )
  const needsTutor = NEEDS_TUTOR.includes(form.type)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const { occurredAt, tutorProfileId, ...rest } = form
    const ok = await save.submit(() =>
      postJson('/api/admin/finance/entries', {
        ...rest,
        ...(occurredAt && { occurredAt }),
        tutorProfileId: needsTutor && tutorProfileId ? tutorProfileId : null,
        requestId,
      }),
    )
    if (ok) onSaved()
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
      {save.error ? <Alert tone="error" className="sm:col-span-2">{save.error}</Alert> : null}
      {requestId ? <Alert className="sm:col-span-2">This entry will be linked to the request you came from.</Alert> : null}
      <FormInput name="type" label="What is it?" required value={form.type} onValue={set('type')} errors={save.fields} options={TYPES} />
      {needsTutor ? (
        <FormInput
          name="tutorProfileId"
          label="Tutor"
          required
          value={form.tutorProfileId}
          onValue={set('tutorProfileId')}
          errors={save.fields}
          options={[['', 'Choose a tutor'], ...(tutors.data?.items ?? []).map((t) => [t.id, `${t.displayName} (${t.user.email})`] as const)]}
        />
      ) : (
        <span className="hidden sm:block" />
      )}
      <FormInput name="amount" label="Amount" required inputMode="decimal" value={form.amount} onValue={set('amount')} errors={save.fields} />
      <FormInput name="currency" label="Currency" required value={form.currency} onValue={set('currency')} errors={save.fields} options={CURRENCIES.map((c) => [c, c] as const)} />
      <FormInput name="occurredAt" label="Date" type="date" value={form.occurredAt} onValue={set('occurredAt')} errors={save.fields} hint="Leave empty for today." />
      <FormInput name="method" label="Method" maxLength={60} value={form.method} onValue={set('method')} errors={save.fields} placeholder="CBE transfer, Telebirr, cash" />
      <FormInput name="externalRef" label="Reference" maxLength={120} value={form.externalRef} onValue={set('externalRef')} errors={save.fields} />
      <FormInput name="note" label="Note" maxLength={500} value={form.note} onValue={set('note')} errors={save.fields} />
      <div className="sm:col-span-2">
        <Button type="submit" disabled={save.busy}>
          Record entry
        </Button>
      </div>
    </form>
  )
}

function Payouts({ onChange }: { onChange: () => void }) {
  const [page, setPage] = useState(1)
  const [deciding, setDeciding] = useState<{ payout: Payout; status: 'PAID' | 'REJECTED' } | null>(null)
  const [detail, setDetail] = useState({ method: '', externalRef: '', decisionNote: '' })
  const save = useSubmit()
  const { data, loading, error, reload } = useAsyncData(() => getJson<Paginated<Payout>>(`/api/admin/finance/payouts?page=${page}`), [page], describeError)

  async function decide() {
    if (!deciding) return
    if (await save.submit(() => patchJson(`/api/admin/finance/payouts/${deciding.payout.id}`, { status: deciding.status, ...detail }))) {
      setDeciding(null)
      setDetail({ method: '', externalRef: '', decisionNote: '' })
      reload()
      onChange()
    }
  }

  return (
    <LoadState loading={loading && !data} error={error} onRetry={reload} empty={data?.items.length === 0 && <EmptyState title="No withdrawal requests" />}>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {data?.items.map((payout) => (
          <li key={payout.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <span>
              <span className="font-semibold text-slate-900">{formatMoney(payout.amount, payout.currency)}</span> to {payout.tutorProfile.displayName}
              <span className="block text-sm text-slate-600">
                {[formatDate(payout.createdAt), payout.tutorProfile.contactPhone, payout.note].filter(Boolean).join(' · ')}
              </span>
            </span>
            {payout.status === 'PENDING' ? (
              <span className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setDeciding({ payout, status: 'REJECTED' })}>
                  Refuse
                </Button>
                <Button size="sm" onClick={() => setDeciding({ payout, status: 'PAID' })}>
                  Mark as paid
                </Button>
              </span>
            ) : (
              <Pill tone={PAYOUT_STATUS[payout.status]?.tone}>{PAYOUT_STATUS[payout.status]?.label}</Pill>
            )}
          </li>
        ))}
      </ul>
      {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      <Modal
        open={deciding !== null}
        title={deciding?.status === 'PAID' ? 'Mark as paid?' : 'Refuse this withdrawal?'}
        description={deciding?.status === 'PAID' ? 'Send the money first. This only records it.' : 'The tutor will see your reason.'}
        onClose={() => setDeciding(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeciding(null)}>
              Go back
            </Button>
            <Button disabled={save.busy} onClick={decide}>
              {deciding?.status === 'PAID' ? 'Mark as paid' : 'Refuse'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {save.error ? <Alert tone="error">{save.error}</Alert> : null}
          {deciding?.status === 'PAID' ? (
            <>
              <FormInput name="method" label="Method" maxLength={60} value={detail.method} onValue={(method) => setDetail((d) => ({ ...d, method }))} errors={save.fields} />
              <FormInput name="externalRef" label="Reference" maxLength={120} value={detail.externalRef} onValue={(externalRef) => setDetail((d) => ({ ...d, externalRef }))} errors={save.fields} />
            </>
          ) : (
            <FormInput name="decisionNote" label="Reason" required maxLength={500} value={detail.decisionNote} onValue={(decisionNote) => setDetail((d) => ({ ...d, decisionNote }))} errors={save.fields} />
          )}
        </div>
      </Modal>
    </LoadState>
  )
}
