import { useState, type FormEvent } from 'react'

import { EmptyState, FormInput, LoadState, Pill } from '@/components/common'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle } from '@/components/ui'
import { AccountShell } from '@/features/account/AccountShell'
import { PAYOUT_STATUS } from '@/features/account/status'
import { getJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatMoney } from '@/lib/format'
import { formatDate } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

interface Earnings {
  balances: { currency: string; owed: string; available: string }[]
  payouts: { id: string; amount: string; currency: string; status: string; decisionNote: string | null; createdAt: string }[]
  entries: { id: string; type: string; amount: string; currency: string; occurredAt: string }[]
}

const ENTRY_LABELS: Record<string, string> = {
  TUTOR_EARNING: 'Earning',
  TUTOR_PAYOUT: 'Paid to you',
  TUTOR_COMMISSION: 'Commission you paid',
}

export function EarningsPage() {
  const { data, loading, error, reload } = useAsyncData(() => getJson<Earnings>('/api/earnings'), [], describeError)
  const [amount, setAmount] = useState('')
  const [chosen, setChosen] = useState('')
  const [note, setNote] = useState('')
  const save = useSubmit()
  const withMoney = data?.balances.filter((b) => Number(b.available) > 0) ?? []
  const currency = chosen || withMoney[0]?.currency || ''

  async function withdraw(event: FormEvent) {
    event.preventDefault()
    if (await save.submit(() => postJson('/api/earnings/withdrawals', { amount, currency, note }))) {
      setAmount('')
      setNote('')
      reload()
    }
  }

  async function cancel(id: string) {
    if (await save.submit(() => postJson(`/api/earnings/withdrawals/${id}/cancel`, {}))) reload()
  }

  return (
    <AccountShell title="Earnings" description="What Tedor Tutors has recorded for your lessons.">
      <LoadState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={
          data?.balances.length === 0 &&
          data.entries.length === 0 && <EmptyState title="No earnings recorded yet">They will appear here when our team records them.</EmptyState>
        }
      >
        <div className="flex flex-col gap-6">
          {save.error ? <Alert tone="error">{save.error}</Alert> : null}
          <ul className="grid gap-3 sm:grid-cols-2">
            {data?.balances.map((balance) => (
              <li key={balance.currency} className="rounded-xl border border-ink-200 bg-white p-5">
                <p className="text-sm font-medium text-ink-500">Available to withdraw</p>
                <p className="mt-1 text-3xl font-bold text-ink-900">{formatMoney(balance.available, balance.currency)}</p>
                {balance.owed !== balance.available ? (
                  <p className="mt-1 text-sm text-ink-600">{formatMoney(balance.owed, balance.currency)} including pending withdrawals</p>
                ) : null}
              </li>
            ))}
          </ul>

          {withMoney.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Withdraw</CardTitle>
              </CardHeader>
              <CardBody>
                <form onSubmit={withdraw} className="grid gap-5 sm:grid-cols-2">
                  <FormInput name="amount" label="Amount" required inputMode="decimal" value={amount} onValue={setAmount} errors={save.fields} />
                  <FormInput name="currency" label="Currency" required value={currency} onValue={setChosen} errors={save.fields} options={withMoney.map((b) => [b.currency, b.currency] as const)} />
                  <div className="sm:col-span-2">
                    <FormInput name="note" label="Note to our team" rows={2} maxLength={500} value={note} onValue={setNote} errors={save.fields} hint="Please do not write bank or card numbers here. Our team will contact you to arrange payment." />
                  </div>
                  <div>
                    <Button type="submit" disabled={save.busy}>
                      Request withdrawal
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          ) : null}

          {data && data.payouts.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Withdrawals</CardTitle>
              </CardHeader>
              <ul className="divide-y divide-ink-100">
                {data.payouts.map((payout) => (
                  <li key={payout.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <span>
                      <span className="font-semibold text-ink-900">{formatMoney(payout.amount, payout.currency)}</span>
                      <span className="ml-3 text-sm text-ink-500">{formatDate(payout.createdAt)}</span>
                      {payout.decisionNote ? <span className="block text-sm text-ink-600">{payout.decisionNote}</span> : null}
                    </span>
                    <span className="flex items-center gap-3">
                      {payout.status === 'PENDING' ? (
                        <Button size="sm" variant="ghost" onClick={() => cancel(payout.id)}>
                          Cancel
                        </Button>
                      ) : null}
                      <Pill tone={PAYOUT_STATUS[payout.status]?.tone}>{PAYOUT_STATUS[payout.status]?.label}</Pill>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
            </CardHeader>
            <ul className="divide-y divide-ink-100">
              {data?.entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <span className="text-ink-800">
                    {ENTRY_LABELS[entry.type] ?? entry.type}
                    {Number(entry.amount) < 0 ? ' (corrected)' : ''}
                    <span className="block text-sm text-ink-500">{formatDate(entry.occurredAt)}</span>
                  </span>
                  <span className="font-semibold text-ink-900 tabular-nums">{formatMoney(entry.amount, entry.currency)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </LoadState>
    </AccountShell>
  )
}
