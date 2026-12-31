import { render, screen, waitFor } from '@testing-library/react'
import fc from 'fast-check'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PublicStats } from '@/features/tutors/tutors.types'

import { StatsSection } from './StatsSection'

function stub(respond: () => Promise<Response>) {
  const fetchMock = vi.fn(respond)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
const ok = (data: unknown) => () =>
  Promise.resolve(new Response(JSON.stringify({ success: true, data }), { status: 200 }))

afterEach(() => vi.unstubAllGlobals())

const KEYS = ['approvedTutors', 'subjects', 'universities', 'countries'] as const

describe('StatsSection', () => {
  it('prints exactly the counts the API sent, and leaves out zeros', async () => {
    const count = fc.oneof(fc.constant(0), fc.integer({ min: 1, max: 100_000 }))
    await fc.assert(
      fc.asyncProperty(
        fc.record({ approvedTutors: fc.integer({ min: 1, max: 100_000 }), subjects: count, universities: count, countries: count }),
        async (stats: PublicStats) => {
          stub(ok(stats))
          const { unmount } = render(<StatsSection />)
          await screen.findByTestId('stat-value-approvedTutors')
          for (const key of KEYS) {
            const shown = screen.queryByTestId(`stat-value-${key}`)
            if (stats[key] > 0) expect(shown?.textContent).toBe(String(stats[key]))
            else expect(shown).toBeNull()
          }
          unmount()
        },
      ),
      { numRuns: 30 },
    )
  })

  it.each([
    ['there are no approved tutors', ok({ approvedTutors: 0, subjects: 10, universities: 0, countries: 0 })],
    ['the request fails', () => Promise.reject(new Error('offline'))],
    ['the response is malformed', ok({ approvedTutors: 'many' })],
  ])('shows nothing at all when %s', async (_name, respond) => {
    const fetchMock = stub(respond)
    const { container } = render(<StatsSection />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(container).toBeEmptyDOMElement()
  })
})
