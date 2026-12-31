import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import { LoadState, Pill } from '@/components/common'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Modal } from '@/components/ui'
import { getJson, postJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime, formatMoney } from '@/lib/format'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

import { AccountShell } from './AccountShell'
import { REQUEST_STATUS } from './status'
import type { MyRequestDetail, Payment } from './types'

const CANCELLABLE = ['PENDING', 'REVIEWING', 'MATCHING', 'TUTOR_ASSIGNED', 'ACCEPTED']

export function RequestDetailPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [confirming, setConfirming] = useState(false)
  const action = useSubmit()
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<MyRequestDetail>(`/api/account/requests/${encodeURIComponent(id)}`),
    [id],
    describeError,
  )

  // Coming back from the payment page proves nothing by itself, so the server
  // is asked to check with the provider before anything is shown as paid.
  const returning = params.get('payment')
  useEffect(() => {
    if (!returning) return
    postJson(`/api/payments/${encodeURIComponent(returning)}/refresh`, {})
      .catch(() => {})
      .finally(() => {
        setParams({}, { replace: true })
        reload()
      })
  }, [returning, reload, setParams])

  async function cancel() {
    if (await action.submit(() => postJson(`/api/account/requests/${id}/cancel`, {}))) {
      setConfirming(false)
      reload()
    }
  }

  function pay(payment: Payment) {
    void action.submit(async () => {
      const { checkoutUrl } = await postJson<{ checkoutUrl: string }>(`/api/payments/${payment.id}/checkout`, {})
      window.location.assign(checkoutUrl)
    })
  }

  const status = data ? REQUEST_STATUS[data.status] : undefined
  const facts: [string, string | null | undefined][] = data
    ? [
        ['For', data.child?.name],
        ['Level', data.educationLevel],
        ['Lessons', data.learningMode],
        ['Place', [data.location, data.city, data.country].filter(Boolean).join(', ')],
        ['Days', data.preferredDays],
        ['Times', data.preferredTime],
        ['Budget', data.budget],
        ['What you need', data.description],
        ['Also', data.additionalInfo],
      ]
    : []

  return (
    <AccountShell title={data ? `${data.subject} request` : 'Request'}>
      <Link to="/dashboard" className="mb-5 inline-block text-sm font-medium text-brand-700 hover:underline">
        &larr; All requests
      </Link>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data ? (
          <div className="flex flex-col gap-5">
            {action.error ? <Alert tone="error">{action.error}</Alert> : null}

            <Card>
              <CardBody className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Pill tone={status?.tone}>{status?.label ?? data.status}</Pill>
                  <p className="mt-2 text-ink-700">{status?.detail}</p>
                </div>
                {CANCELLABLE.includes(data.status) ? (
                  <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
                    Cancel request
                  </Button>
                ) : null}
              </CardBody>
            </Card>

            {data.tutor ? (
              <Card>
                <CardHeader>
                  <CardTitle>Your tutor</CardTitle>
                </CardHeader>
                <CardBody>
                  <p className="font-semibold text-ink-900">
                    {data.tutor.slug ? (
                      <Link to={`/tutors/${data.tutor.slug}`} className="text-brand-700 hover:underline">
                        {data.tutor.displayName}
                      </Link>
                    ) : (
                      data.tutor.displayName
                    )}
                  </p>
                  <p className="mt-1 text-ink-600">{data.tutor.headline}</p>
                </CardBody>
              </Card>
            ) : null}

            {data.paymentIntents.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Payments</CardTitle>
                </CardHeader>
                <CardBody>
                  <ul className="flex flex-col gap-3">
                    {data.paymentIntents.map((payment) => (
                      <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3">
                        <span className="font-semibold text-ink-900">{formatMoney(payment.amount, payment.currency)}</span>
                        {payment.status === 'PENDING' && data.onlinePaymentAvailable ? (
                          <Button size="sm" disabled={action.busy} onClick={() => pay(payment)}>
                            Pay now
                          </Button>
                        ) : (
                          <Pill tone={payment.status === 'SUCCEEDED' ? 'green' : payment.status === 'FAILED' ? 'red' : 'amber'}>
                            {payment.status === 'SUCCEEDED' ? 'Paid' : payment.status === 'FAILED' ? 'Did not go through' : 'Waiting'}
                          </Pill>
                        )}
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle>Progress</CardTitle>
              </CardHeader>
              <CardBody>
                <ol className="flex flex-col gap-4 border-l-2 border-ink-200 pl-5">
                  {data.events.map((event, index) => (
                    <li key={event.id} className="relative">
                      <span
                        aria-hidden="true"
                        className={`absolute top-1.5 -left-[1.65rem] h-3 w-3 rounded-full ${index === data.events.length - 1 ? 'bg-brand-600' : 'bg-ink-300'}`}
                      />
                      <p className="font-medium text-ink-900">{REQUEST_STATUS[event.toStatus]?.label ?? event.toStatus}</p>
                      {event.note ? <p className="text-ink-600">{event.note}</p> : null}
                      <time dateTime={event.createdAt} className="text-sm text-ink-500">
                        {formatDateTime(event.createdAt)}
                      </time>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>What you asked for</CardTitle>
              </CardHeader>
              <CardBody>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {facts
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-sm font-medium text-ink-500">{label}</dt>
                        <dd className="whitespace-pre-line text-ink-900">{value}</dd>
                      </div>
                    ))}
                </dl>
              </CardBody>
            </Card>
          </div>
        ) : null}
      </LoadState>

      <Modal
        open={confirming}
        title="Cancel this request?"
        description="We will stop looking for a tutor. If a tutor was asked, we will tell them."
        onClose={() => setConfirming(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Keep request
            </Button>
            <Button onClick={cancel} disabled={action.busy}>
              Cancel request
            </Button>
          </>
        }
      />
    </AccountShell>
  )
}
