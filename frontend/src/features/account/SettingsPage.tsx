import { useState, type FormEvent } from 'react'

import { FormInput } from '@/components/common'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle } from '@/components/ui'
import { setCurrentUser } from '@/features/auth/authStore'
import type { AuthUser } from '@/features/auth/auth.types'
import { useAuth } from '@/features/auth/useAuth'
import { patchJson, postJson } from '@/lib/api'
import { countryOptions } from '@/lib/format'
import { useSubmit } from '@/lib/useSubmit'

import { AccountShell } from './AccountShell'

const TIMEZONES = (() => {
  try {
    return Intl.supportedValuesOf('timeZone')
  } catch {
    return ['Africa/Addis_Ababa', 'UTC']
  }
})()

export function SettingsPage() {
  const { user } = useAuth()
  return (
    <AccountShell title="Settings">
      {user ? (
        <div className="flex flex-col gap-6">
          <ProfileForm user={user} />
          <PasswordForm />
        </div>
      ) : null}
    </AccountShell>
  )
}

function ProfileForm({ user }: { user: AuthUser }) {
  const { emailEnabled } = useAuth()
  const [form, setForm] = useState({
    name: user.name,
    accountType: user.accountType ?? 'STUDENT',
    countryCode: user.countryCode ?? '',
    city: user.city ?? '',
    timezone: user.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
  const [emails, setEmails] = useState(user.emailNotifications ?? true)
  const [message, setMessage] = useState<string | null>(null)
  const save = useSubmit()
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    const ok = await save.submit(async () => {
      const result = await patchJson<{ user: AuthUser }>('/api/account', { ...form, emailNotifications: emails })
      setCurrentUser(result.user)
    })
    if (ok) setMessage('Your settings are saved.')
  }

  async function resend() {
    if (await save.submit(() => postJson('/api/auth/resend-verification', {}))) {
      setMessage('We sent you a new confirmation email.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>About you</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
          {save.error ? <Alert tone="error" className="sm:col-span-2">{save.error}</Alert> : null}
          {message ? <Alert tone="success" className="sm:col-span-2">{message}</Alert> : null}
          <div className="text-[0.95rem] sm:col-span-2">
            <p className="text-ink-600">
              Email: <span className="font-medium text-ink-900">{user.email}</span>{' '}
              {user.emailVerified ? '(confirmed)' : '(not confirmed)'}
            </p>
            {!user.emailVerified && emailEnabled ? (
              <button type="button" onClick={resend} disabled={save.busy} className="mt-1 font-medium text-brand-700 underline">
                Send the confirmation email again
              </button>
            ) : null}
          </div>
          <FormInput name="name" label="Full name" required maxLength={80} value={form.name} onValue={set('name')} errors={save.fields} autoComplete="name" />
          <FormInput
            name="accountType"
            label="I am a"
            required
            value={form.accountType}
            onValue={set('accountType')}
            errors={save.fields}
            options={[['STUDENT', 'Student'], ['PARENT', 'Parent or guardian'], ['TUTOR', 'Tutor']]}
          />
          <FormInput
            name="countryCode"
            label="Country"
            value={form.countryCode}
            onValue={set('countryCode')}
            errors={save.fields}
            options={[['', 'Choose a country'], ...countryOptions().map((c) => [c.code, c.name] as const)]}
          />
          <FormInput name="city" label="City" maxLength={120} value={form.city} onValue={set('city')} errors={save.fields} autoComplete="address-level2" />
          <FormInput
            name="timezone"
            label="Time zone"
            value={form.timezone}
            onValue={set('timezone')}
            errors={save.fields}
            options={[...new Set([form.timezone, ...TIMEZONES])].map((zone) => [zone, zone.replaceAll('_', ' ')] as const)}
          />
          <label className="flex items-start gap-3 text-ink-800 sm:col-span-2">
            <input type="checkbox" checked={emails} onChange={(e) => setEmails(e.target.checked)} className="mt-1 h-5 w-5 accent-brand-600" />
            <span>
              Email me about my requests and applications
              <span className="block text-sm text-ink-500">Security emails, such as password resets, are always sent.</span>
            </span>
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={save.busy}>
              {save.busy ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  )
}

function PasswordForm() {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const save = useSubmit()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setDone(false)
    if (await save.submit(() => postJson('/api/auth/change-password', { currentPassword: current, password }))) {
      setCurrent('')
      setPassword('')
      setDone(true)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
          {save.error ? <Alert tone="error" className="sm:col-span-2">{save.error}</Alert> : null}
          {done ? <Alert tone="success" className="sm:col-span-2">Password changed. Your other devices have been signed out.</Alert> : null}
          <FormInput name="currentPassword" label="Current password" type="password" autoComplete="current-password" value={current} onValue={setCurrent} errors={save.fields} hint="Leave empty if you only sign in with Google." />
          <FormInput name="password" label="New password" type="password" autoComplete="new-password" required minLength={8} value={password} onValue={setPassword} errors={save.fields} hint="At least 8 characters." />
          <div className="sm:col-span-2">
            <Button type="submit" variant="outline" disabled={save.busy}>
              Change password
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  )
}
