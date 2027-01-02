/** Browser storage that never throws: private windows and some in-app browsers refuse it. */
export function readLocal<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(`tedor:${key}`)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(`tedor:${key}`)
    else window.localStorage.setItem(`tedor:${key}`, JSON.stringify(value))
  } catch {
    // Nothing is lost but the convenience of coming back later.
  }
}
