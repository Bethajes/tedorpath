import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { EmptyState, LoadState, Pager, Pill } from '@/components/common'
import { AdminPageHeader, AdminShell } from '@/components/layout/AdminShell'
import { Alert, Button, Input, Select } from '@/components/ui'
import type { Paginated } from '@/features/account/types'
import { useAuth } from '@/features/auth/useAuth'
import { getJson, patchJson } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { countryName, formatDateTime } from '@/lib/format'
import { formatDate, formatWhen } from '@/lib/formatDate'
import { useAsyncData } from '@/lib/useAsyncData'
import { useSubmit } from '@/lib/useSubmit'

interface AdminUser {
  id: string
  name: string
  email: string
  role: 'CLIENT' | 'TUTOR' | 'ADMIN'
  accountType: 'STUDENT' | 'PARENT' | 'TUTOR'
  status: 'ACTIVE' | 'SUSPENDED'
  countryCode: string | null
  city: string | null
  createdAt: string
  tutorProfile: { id: string; profileStatus: string } | null
  _count: { tutorRequests: number; children: number }
}

const TYPES = [
  ['all', 'Everyone'],
  ['STUDENT', 'Students'],
  ['PARENT', 'Parents'],
  ['TUTOR', 'Tutors'],
  ['ADMIN', 'Administrators'],
]
const TYPE_NAMES: Record<string, string> = { STUDENT: 'Student', PARENT: 'Parent', TUTOR: 'Tutor' }

export function AdminUsersPage() {
  const { user: me } = useAuth()
  const [params, setParams] = useSearchParams()
  const type = TYPES.some(([key]) => key === params.get('type')) ? params.get('type')! : 'all'
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const save = useSubmit()

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<AdminUser>>(`/api/admin/users?page=${page}&type=${type}&q=${encodeURIComponent(query)}`),
    [page, type, query],
    describeError,
  )

  async function change(user: AdminUser, body: object, question: string) {
    if (!window.confirm(question)) return
    if (await save.submit(() => patchJson(`/api/admin/users/${user.id}`, body))) reload()
  }

  return (
    <AdminShell>
      <AdminPageHeader title="Accounts" description="Everyone who has signed up." />
      {save.error ? <Alert tone="error" className="mb-4">{save.error}</Alert> : null}
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <Input type="search" aria-label="Search accounts" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select
          aria-label="Account type"
          value={type}
          onChange={(e) => {
            setParams(e.target.value === 'all' ? {} : { type: e.target.value }, { replace: true })
            setPage(1)
          }}
        >
          {TYPES.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <LoadState loading={loading} error={error} onRetry={reload} empty={data?.items.length === 0 && <EmptyState title="Nobody matches" />}>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {data?.items.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
              <span className="min-w-0">
                <span className="font-medium text-slate-900">{user.name}</span>{' '}
                {user.role === 'ADMIN' ? <Pill tone="blue">Administrator</Pill> : null}{' '}
                {user.status === 'SUSPENDED' ? <Pill tone="red">Suspended</Pill> : null}
                <span className="block text-sm break-all text-slate-600">{user.email}</span>
                <span className="block text-sm text-slate-500">
                  {[TYPE_NAMES[user.accountType], user.city, countryName(user.countryCode), `joined ${formatDate(user.createdAt)}`, `${user._count.tutorRequests} requests`]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {user.tutorProfile ? (
                  <Link to={`/admin/tutors/${user.tutorProfile.id}`} className="px-2 text-sm font-medium text-brand-700 hover:underline">
                    Tutor profile
                  </Link>
                ) : null}
                {user.id === me?.id ? (
                  <span className="text-sm text-slate-500">You</span>
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={save.busy}
                      onClick={() =>
                        user.role === 'ADMIN'
                          ? change(user, { role: user.tutorProfile?.profileStatus === 'APPROVED' ? 'TUTOR' : 'CLIENT' }, `Remove administrator access from ${user.name}?`)
                          : change(user, { role: 'ADMIN' }, `Make ${user.name} an administrator? They will be able to see and change everything here.`)
                      }
                    >
                      {user.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={save.busy}
                      onClick={() =>
                        user.status === 'ACTIVE'
                          ? change(user, { status: 'SUSPENDED' }, `Suspend ${user.name}? They are signed out at once and cannot sign in.`)
                          : change(user, { status: 'ACTIVE' }, `Let ${user.name} sign in again?`)
                      }
                    >
                      {user.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                    </Button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
        {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      </LoadState>
    </AdminShell>
  )
}

interface ContactMessage {
  id: string
  name: string
  email: string
  phone: string | null
  topic: string
  message: string
  handledAt: string | null
  createdAt: string
}

export function AdminMessagesPage() {
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const save = useSubmit()
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<ContactMessage>>(`/api/admin/messages?status=${status}&page=${page}`),
    [status, page],
    describeError,
  )
  return (
    <AdminShell>
      <AdminPageHeader
        title="Messages"
        description="Sent from the contact page."
        actions={
          <Select aria-label="Show" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))}>
            <option value="open">To answer</option>
            <option value="handled">Answered</option>
            <option value="all">All</option>
          </Select>
        }
      />
      {save.error ? <Alert tone="error" className="mb-4">{save.error}</Alert> : null}
      <LoadState loading={loading} error={error} onRetry={reload} empty={data?.items.length === 0 && <EmptyState title="Nothing here">New messages will appear in this list.</EmptyState>}>
        <ul className="flex flex-col gap-3">
          {data?.items.map((m) => (
            <li key={m.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{m.topic}</p>
                  <p className="text-sm text-slate-600">
                    {m.name}, <a className="text-brand-700 underline" href={`mailto:${m.email}`}>{m.email}</a>
                    {m.phone ? `, ${m.phone}` : ''} · {formatWhen(m.createdAt).label}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={save.busy}
                  onClick={async () => {
                    if (await save.submit(() => patchJson(`/api/admin/messages/${m.id}`, { handled: !m.handledAt }))) reload()
                  }}
                >
                  {m.handledAt ? 'Mark as not answered' : 'Mark as answered'}
                </Button>
              </div>
              <p className="mt-3 whitespace-pre-line text-slate-800">{m.message}</p>
            </li>
          ))}
        </ul>
        {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      </LoadState>
    </AdminShell>
  )
}

interface AuditEntry {
  id: string
  actorEmail: string | null
  action: string
  entityType: string
  entityId: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

const sentence = (action: string) => action.charAt(0) + action.slice(1).toLowerCase().replaceAll('_', ' ')

export function AdminAuditPage() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsyncData(
    () => getJson<Paginated<AuditEntry>>(`/api/admin/audit-logs?limit=50&page=${page}`),
    [page],
    describeError,
  )
  return (
    <AdminShell>
      <AdminPageHeader title="Audit log" description="Who did what, and when. Entries cannot be changed or removed." />
      <LoadState loading={loading} error={error} onRetry={reload} empty={data?.items.length === 0 && <EmptyState title="No activity recorded yet" />}>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-600">
              <tr>
                {['When', 'Who', 'What', 'Details'].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.items.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(row.createdAt)}</td>
                  <td className="px-4 py-3 text-slate-900">{row.actorEmail ?? 'System'}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{sentence(row.action)}</td>
                  <td className="px-4 py-3 break-all text-slate-600">
                    {row.metadata
                      ? Object.entries(row.metadata)
                          .filter(([, value]) => value !== null)
                          .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`)
                          .join(', ')
                      : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data ? <Pager {...data.pagination} onChange={setPage} /> : null}
      </LoadState>
    </AdminShell>
  )
}
