import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

import { ButtonLink, EmptyState, LoadState, Pager, Pill } from '@/components/common'
import { useAuth } from '@/features/auth/useAuth'
import { getJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'

import { AccountShell } from './AccountShell'
import { REQUEST_STATUS } from './status'
import type { MyRequest, Paginated } from './types'

export function DashboardPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<MyRequest>>(`/api/account/requests?limit=10&page=${page}`),
    [page],
    describeError,
  )

  if (user?.accountType === 'TUTOR') return <Navigate to="/tutor/assignments" replace />

  return (
    <AccountShell
      title="My requests"
      description="Every tutor request you have sent, and where it has got to."
      actions={<ButtonLink to="/request-tutor">New request</ButtonLink>}
    >
      <LoadState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={
          data?.items.length === 0 && (
            <EmptyState title="No requests yet" action={<ButtonLink to="/tutors" variant="outline">Browse tutors</ButtonLink>}>
              Tell us what you need help with, or choose a tutor from the directory.
            </EmptyState>
          )
        }
      >
        <ul className="flex flex-col gap-3">
          {data?.items.map((item) => (
            <li key={item.id}>
              <Link
                to={`/dashboard/requests/${item.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-5 transition-colors hover:border-brand-300"
              >
                <span className="min-w-0">
                  <span className="block text-lg font-semibold text-ink-900">{item.subject}</span>
                  <span className="mt-0.5 block text-sm text-ink-600">
                    {[item.child && `For ${item.child.name}`, item.educationLevel, item.learningMode, formatDate(item.createdAt)]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {item.tutor ? <span className="mt-1 block text-sm text-ink-700">Tutor: {item.tutor.displayName}</span> : null}
                </span>
                <Pill tone={REQUEST_STATUS[item.status]?.tone}>{REQUEST_STATUS[item.status]?.label ?? item.status}</Pill>
              </Link>
            </li>
          ))}
        </ul>
        {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      </LoadState>
    </AccountShell>
  )
}
