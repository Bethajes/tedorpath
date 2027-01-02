import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

import { Container, PageShell } from '@/components/layout/PageShell'
import { useAuth } from '@/features/auth/useAuth'
import { cn } from '@/lib/cn'

/** Page frame and navigation for everything behind a sign-in. */
export function AccountShell({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children: ReactNode }) {
  const { user } = useAuth()
  const teaches = user?.role === 'TUTOR' || user?.accountType === 'TUTOR'
  const learns = user?.accountType !== 'TUTOR'

  const links = [
    ...(learns ? [['/dashboard', 'My requests'], ['/learn', 'My learning']] : []),
    ...(user?.accountType === 'PARENT' ? [['/dashboard/children', 'My children']] : []),
    ...(teaches
      ? [
          ['/tutor/assignments', 'Assignments'],
          ['/tutor/earnings', 'Earnings'],
          ['/tutor/application-status', 'Tutor profile'],
        ]
      : []),
    ['/notifications', 'Notifications'],
    ['/account', 'Settings'],
  ]

  return (
    <PageShell className="bg-ink-50">
      <Container className="max-w-6xl">
        <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
          <nav aria-label="Account" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <ul className="flex gap-1 lg:flex-col">
              {links.map(([to, label]) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === '/dashboard'}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-lg px-3.5 py-2.5 text-[0.95rem] font-medium whitespace-nowrap transition-colors',
                        isActive ? 'bg-brand-600 text-white' : 'text-ink-700 hover:bg-ink-200/60',
                      )
                    }
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0">
            <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
                {description ? <p className="mt-1.5 text-ink-600">{description}</p> : null}
              </div>
              {actions}
            </header>
            {children}
          </div>
        </div>
      </Container>
    </PageShell>
  )
}
