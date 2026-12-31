import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ButtonLink, EmptyState, LoadState, Pager, Pill } from '@/components/common'
import { AccountShell } from '@/features/account/AccountShell'
import { ASSIGNMENT_STATUS } from '@/features/account/status'
import type { Assignment, Paginated } from '@/features/account/types'
import { useAuth } from '@/features/auth/useAuth'
import { getJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatRelative } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'

export function AssignmentsPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<Assignment>>(`/api/assignments?limit=10&page=${page}`),
    [page],
    describeError,
  )
  const approved = user?.role === 'TUTOR'

  return (
    <AccountShell title="Assignments" description="Requests our team has offered to you.">
      <LoadState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={
          data?.items.length === 0 &&
          (approved ? (
            <EmptyState title="No assignments yet">When a request suits you, our team will offer it here and let you know.</EmptyState>
          ) : (
            <EmptyState title="Finish your application first" action={<ButtonLink to="/become-a-tutor">Continue application</ButtonLink>}>
              You can receive assignments once your tutor profile has been approved.
            </EmptyState>
          ))
        }
      >
        <ul className="flex flex-col gap-3">
          {data?.items.map((item) => (
            <li key={item.id}>
              <Link to={`/tutor/assignments/${item.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-5 transition-colors hover:border-brand-300">
                <span>
                  <span className="block text-lg font-semibold text-ink-900">
                    {item.request.subject} for {item.request.clientName}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-600">
                    {[item.request.educationLevel, item.request.learningMode, item.request.city, formatRelative(item.createdAt)].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <Pill tone={ASSIGNMENT_STATUS[item.status]?.tone}>{ASSIGNMENT_STATUS[item.status]?.label ?? item.status}</Pill>
              </Link>
            </li>
          ))}
        </ul>
        {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      </LoadState>
    </AccountShell>
  )
}
