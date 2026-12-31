import { useRef, useState } from 'react'

import { ApiError } from './api'
import { describeError } from './errors'

/**
 * Runs one save at a time and keeps what the API said about it.
 *
 * `fields` holds the server's message per input. The API validates everything,
 * so simple forms show its answers instead of repeating its rules.
 */
export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const running = useRef(false)

  async function submit(action: () => Promise<unknown>): Promise<boolean> {
    if (running.current) return false
    running.current = true
    setBusy(true)
    setError(null)
    setFields({})
    try {
      await action()
      return true
    } catch (cause) {
      setError(describeError(cause))
      if (cause instanceof ApiError && cause.fields) {
        setFields(Object.fromEntries(cause.fields.map((f) => [f.field, f.message ?? 'Please check this.'])))
      }
      return false
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return { submit, busy, error, fields, clear: () => (setError(null), setFields({})) }
}
