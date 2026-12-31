import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { ButtonLink, FormInput } from '@/components/common'
import { Container, PageShell } from '@/components/layout/PageShell'
import { Alert, Button } from '@/components/ui'
import { postJson } from '@/lib/api'
import { useSubmit } from '@/lib/useSubmit'

import { setCurrentUser } from '../authStore'
import { useAuth } from '../useAuth'

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PageShell className="bg-ink-50">
      <Container className="max-w-md">
        <div className="rounded-2xl border border-ink-200 bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <div className="mt-4 flex flex-col gap-5 text-ink-600">{children}</div>
        </div>
      </Container>
    </PageShell>
  )
}

/**
 * The emailed token sits after the `#`, which browsers do not send to servers.
 * It is taken out of the address bar at once so it is not left in history.
 */
function useFragmentToken() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '')
  useEffect(() => {
    if (token) window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [token])
  return token
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const save = useSubmit()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (await save.submit(() => postJson('/api/auth/forgot-password', { email }))) setSent(true)
  }

  if (sent) {
    return (
      <Frame title="Check your email">
        <p>If {email} has an account, a link to choose a new password is on its way. It works for one hour.</p>
        <p>Nothing after a few minutes? Look in your spam folder, or try again.</p>
        <Button variant="outline" onClick={() => setSent(false)}>
          Try again
        </Button>
      </Frame>
    )
  }

  return (
    <Frame title="Reset your password">
      <p>Enter your email address and we will send you a link to choose a new password.</p>
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        {save.error ? <Alert tone="error">{save.error}</Alert> : null}
        <FormInput name="email" label="Email" type="email" autoComplete="email" required value={email} onValue={setEmail} errors={save.fields} />
        <Button type="submit" size="lg" disabled={save.busy}>
          {save.busy ? 'Sending…' : 'Send link'}
        </Button>
      </form>
      <Link to="/login" className="font-medium text-brand-700 hover:underline">
        Back to sign in
      </Link>
    </Frame>
  )
}

export function ResetPasswordPage() {
  const token = useFragmentToken()
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const save = useSubmit()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (await save.submit(() => postJson('/api/auth/reset-password', { token, password }))) setDone(true)
  }

  if (done) {
    return (
      <Frame title="Password changed">
        <p>You have been signed out everywhere. Sign in with your new password to continue.</p>
        <ButtonLink to="/login">Sign in</ButtonLink>
      </Frame>
    )
  }
  if (!token) {
    return (
      <Frame title="This link is not complete">
        <p>Open the link from your email again, or ask for a new one.</p>
        <ButtonLink to="/forgot-password">Get a new link</ButtonLink>
      </Frame>
    )
  }
  return (
    <Frame title="Choose a new password">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        {save.error ? (
          <Alert tone="error">
            {save.error}{' '}
            <Link to="/forgot-password" className="font-medium underline">
              Get a new link
            </Link>
          </Alert>
        ) : null}
        <FormInput name="password" label="New password" type="password" autoComplete="new-password" required minLength={8} value={password} onValue={setPassword} errors={save.fields} hint="At least 8 characters." />
        <Button type="submit" size="lg" disabled={save.busy}>
          Save password
        </Button>
      </form>
    </Frame>
  )
}

export function VerifyEmailPage() {
  const token = useFragmentToken()
  const { user } = useAuth()
  const [state, setState] = useState<'working' | 'done' | 'failed'>(token ? 'working' : 'failed')
  const started = useRef(false)

  useEffect(() => {
    // The link works once, and React runs effects twice in development.
    if (!token || started.current) return
    started.current = true
    postJson('/api/auth/verify-email', { token }).then(
      () => setState('done'),
      () => setState('failed'),
    )
  }, [token])

  useEffect(() => {
    if (state === 'done' && user && !user.emailVerified) setCurrentUser({ ...user, emailVerified: true })
  }, [state, user])

  if (state === 'working') {
    return (
      <Frame title="Confirming your email">
        <p role="status">One moment…</p>
      </Frame>
    )
  }
  if (state === 'done') {
    return (
      <Frame title="Email confirmed">
        <p>Thank you. Your email address is confirmed.</p>
        <ButtonLink to={user ? '/dashboard' : '/login'}>{user ? 'Continue' : 'Sign in'}</ButtonLink>
      </Frame>
    )
  }
  return (
    <Frame title="This link did not work">
      <p>It may have expired or been used already. You can send yourself a new one from Settings.</p>
      <ButtonLink to="/account">Open settings</ButtonLink>
    </Frame>
  )
}
