import { useEffect, useState } from 'react'

import { getJson } from './api'

export interface PublicPage {
  redirect?: string
  status: number
  index: boolean
  title: string
  description: string
  heading: string
  body: string | null
  breadcrumbs: { name: string; path: string }[]
  place: { countryCode: string; country: string; countrySlug: string; city?: string; citySlug?: string } | null
  links: { name: string; path: string }[]
}

/** Shared so the head manager and the page body make one request between them. */
const cache = new Map<string, Promise<PublicPage>>()

function load(path: string): Promise<PublicPage> {
  let request = cache.get(path)
  if (!request) {
    request = getJson<PublicPage>(`/api/public/page?path=${encodeURIComponent(path)}`)
    cache.set(path, request)
    request.catch(() => cache.delete(path))
    setTimeout(() => cache.delete(path), 60_000)
  }
  return request
}

/** What the server says about a public URL: title, copy, breadcrumbs. */
export function usePublicPage(path: string | null) {
  const [result, setResult] = useState<{ path: string; page: PublicPage | null } | null>(null)

  useEffect(() => {
    if (!path) return
    let cancelled = false
    load(path).then(
      (page) => !cancelled && setResult({ path, page }),
      () => !cancelled && setResult({ path, page: null }),
    )
    return () => {
      cancelled = true
    }
  }, [path])

  const current = result?.path === path ? result : null
  return { page: current?.page ?? null, loading: path !== null && current === null }
}
