import { useState } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState, LoadState, Pager } from '@/components/common'
import { Button } from '@/components/ui'
import { getJson, postJson } from '@/lib/api'
import { cn } from '@/lib/cn'
import { describeError } from '@/lib/errors'
import { formatRelative } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'

import { AccountShell } from './AccountShell'
import type { AppNotification, Paginated } from './types'

export function NotificationsPage() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<AppNotification> & { unread: number }>(`/api/account/notifications?page=${page}`),
    [page],
    describeError,
  )

  async function markRead(ids?: string[]) {
    await postJson('/api/account/notifications/read', ids ? { ids } : {}).catch(() => {})
    if (!ids) reload()
  }

  return (
    <AccountShell
      title="Notifications"
      actions={
        data && data.unread > 0 ? (
          <Button variant="outline" size="sm" onClick={() => markRead()}>
            Mark all as read
          </Button>
        ) : null
      }
    >
      <LoadState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={data?.items.length === 0 && <EmptyState title="Nothing yet">Updates about your requests and applications will appear here.</EmptyState>}
      >
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-200 bg-white">
          {data?.items.map((item) => {
            const content = (
              <>
                <span className="flex items-start justify-between gap-4">
                  <span className={cn('text-ink-900', !item.readAt && 'font-semibold')}>
                    {!item.readAt ? <span className="sr-only">Unread: </span> : null}
                    {item.title}
                  </span>
                  <time dateTime={item.createdAt} className="shrink-0 text-sm text-ink-500">
                    {formatRelative(item.createdAt)}
                  </time>
                </span>
                <span className="mt-0.5 block text-[0.95rem] text-ink-600">{item.body}</span>
              </>
            )
            const className = cn('block px-5 py-4', !item.readAt && 'bg-brand-50/60')
            return (
              <li key={item.id}>
                {item.link ? (
                  <Link to={item.link} onClick={() => void markRead([item.id])} className={cn(className, 'hover:bg-ink-50')}>
                    {content}
                  </Link>
                ) : (
                  <div className={className}>{content}</div>
                )}
              </li>
            )
          })}
        </ul>
        {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      </LoadState>
    </AccountShell>
  )
}
