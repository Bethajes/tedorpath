import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Container, PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/Button'

import { buildTutorSearchParams, listTutors } from './tutors.api'
import {
  DEFAULT_TUTOR_PAGE_SIZE,
  TEACHING_MODES,
  TEACHING_MODE_LABELS,
  TUTOR_SORT_OPTIONS,
} from './tutors.types'
import type {
  TeachingMode,
  TutorCardDTO,
  TutorFilters,
  TutorPagination,
  TutorSortOption,
} from './tutors.types'
import { TutorCard } from './components/TutorCard'
import { FilterPanel } from './components/FilterPanel'
import { EmptyState } from './components/EmptyState'
import { RequestTutorPanel } from './components/RequestTutorPanel'
import { useAsyncData } from '@/lib/useAsyncData'

/**
 * A teaching mode read from the URL, or undefined when it names nothing real.
 *
 * The one param here that has to be checked rather than cast, and the reason is
 * what a cast costs. `mode` is a closed enum on both sides — the API accepts
 * `ONLINE`, `IN_PERSON` and `BOTH` and nothing else — so any other value forwarded
 * verbatim brings back a 400 and the visitor gets "Invalid query parameters." over
 * the *whole* directory, with no tutors and no filters, from a URL that looks
 * almost right. A bad bookmark, an old link or three letters typed into the address
 * bar is enough.
 *
 * Read the way a visitor writes it as well as the way the API stores it. "Online" is
 * the label printed on the control, so it is what somebody editing the URL is most
 * likely to type; `IN_PERSON` is what the app itself writes. Both resolve, and
 * anything unrecognised is dropped rather than passed on — so a stray param costs
 * that one filter instead of the page.
 *
 * `sort` below is checked for exactly the same reason, and `level` deliberately is
 * not: the server matches it as free text, so a level the database holds and this
 * file does not know about is a legitimate value, not a broken link.
 */
function modeFromParam(raw: string | null): TeachingMode | undefined {
  if (!raw) return undefined

  const trimmed = raw.trim()
  if (!trimmed) return undefined

  const upper = trimmed.toUpperCase()
  if ((TEACHING_MODES as readonly string[]).includes(upper)) return upper as TeachingMode

  // The labels, matched case-insensitively: "Online", "in person", "Online & in person".
  return TEACHING_MODES.find(
    (mode) => TEACHING_MODE_LABELS[mode].toLowerCase() === trimmed.toLowerCase(),
  )
}

function filtersFromParams(params: URLSearchParams): TutorFilters {
  const filters: TutorFilters = {}
  const q = params.get('q')
  if (q) filters.q = q
  const subject = params.get('subject')
  if (subject) filters.subject = subject
  const level = params.get('level')
  if (level) filters.studentLevel = level as TutorFilters['studentLevel']
  const mode = modeFromParam(params.get('mode'))
  if (mode) filters.mode = mode
  const location = params.get('location')
  if (location) filters.location = location
  const language = params.get('language')
  if (language) filters.language = language
  const minRate = params.get('minRate')
  if (minRate !== null && minRate !== '') {
    const n = Number(minRate)
    if (Number.isFinite(n)) filters.minRate = n
  }
  const maxRate = params.get('maxRate')
  if (maxRate !== null && maxRate !== '') {
    const n = Number(maxRate)
    if (Number.isFinite(n)) filters.maxRate = n
  }
  for (const key of ['country', 'city', 'qualification', 'gender', 'day', 'time'] as const) {
    const value = params.get(key)
    if (value) filters[key] = value
  }
  const minExperience = Number(params.get('minExperience'))
  if (Number.isInteger(minExperience) && minExperience > 0) filters.minExperience = minExperience
  if (params.get('verified') === 'true') filters.verified = true
  const sort = params.get('sort') as TutorSortOption | null
  if (sort && (TUTOR_SORT_OPTIONS as readonly string[]).includes(sort)) {
    filters.sort = sort
  }
  return filters
}

function pageFromParams(params: URLSearchParams): number {
  const raw = params.get('page')
  const n = raw ? parseInt(raw, 10) : 1
  return Number.isFinite(n) && n >= 1 ? n : 1
}

const SORT_LABELS: Record<TutorSortOption, string> = {
  recommended: 'Recommended',
  price_asc: 'Price: Low to high',
  price_desc: 'Price: High to low',
  newest: 'Newest',
}

/**
 * Loading placeholder.
 *
 * Shaped like the row card it stands in for — portrait, two text lines and a
 * right-hand rail — so the list does not reflow when the data lands. A generic
 * block here would change the page height twice per page view.
 */
function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex gap-5 rounded-2xl border border-ink-200 bg-white p-5 sm:gap-6 sm:p-6"
    >
      <div className="h-20 w-20 shrink-0 animate-pulse rounded-full bg-ink-100" />
      <div className="flex-1 space-y-2.5">
        <div className="h-5 w-2/5 animate-pulse rounded bg-ink-100" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-ink-100" />
        <div className="h-3 w-3/5 animate-pulse rounded bg-ink-100" />
        <div className="flex gap-1.5 pt-1.5">
          <div className="h-6 w-20 animate-pulse rounded-full bg-ink-100" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-ink-100" />
        </div>
      </div>
      <div className="hidden w-52 shrink-0 space-y-2.5 sm:block">
        <div className="h-7 w-24 animate-pulse rounded bg-ink-100" />
        <div className="h-6 w-32 animate-pulse rounded-full bg-ink-100" />
        <div className="h-11 w-full animate-pulse rounded-lg bg-ink-100" />
      </div>
    </div>
  )
}

interface PaginationProps {
  pagination: TutorPagination
  onPageChange: (page: number) => void
}

function Pagination({ pagination, onPageChange }: PaginationProps) {
  const { page, totalPages } = pagination
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        Previous
      </Button>
      <span className="text-sm text-ink-600" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="ghost"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        Next
      </Button>
    </nav>
  )
}

export interface TutorDirectoryProps {
  /** Filters this page is about, e.g. a country. They stay out of the URL. */
  fixed?: TutorFilters
  heading?: string
  intro?: ReactNode
  /** Shown above the heading, e.g. breadcrumbs. */
  before?: ReactNode
  /** Shown under the results, e.g. links to nearby cities. */
  after?: ReactNode
}

const NOTHING_FIXED: TutorFilters = {}

/**
 * Public tutor directory at `/tutors`, and the body of every place and subject
 * page.
 *
 * URL search params are the source of truth for filter / sort / page state.
 * Deep-links like `/tutors?subject=mathematics` work out of the box.
 *
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8
 */
export function TutorDirectoryPage({
  fixed = NOTHING_FIXED,
  heading = 'Find a Tutor',
  intro = 'Browse approved tutors and find the right match for you.',
  before,
  after,
}: TutorDirectoryProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = filtersFromParams(searchParams)
  const page = pageFromParams(searchParams)
  const sort = filters.sort ?? 'recommended'

  const [drawerOpen, setDrawerOpen] = useState(false)

  /*
   * No market is sent, and none is known here.
   *
   * The server prices this response in whichever market belongs to whoever is
   * asking, and sends one price per card. The client does not choose, cannot change
   * the answer, and does not need to know it: `hourlyRateCurrency` arrives with the
   * number so the card can write it correctly.
   */
  const fetchTutors = useCallback(
    () => listTutors({ ...filters, ...fixed, sort }, page, DEFAULT_TUTOR_PAGE_SIZE),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParams.toString(), fixed],
  )

  const { data, loading, error } = useAsyncData(
    fetchTutors,
    [searchParams.toString(), fixed],
    (err) => (err instanceof Error ? err.message : 'Could not load tutors. Please try again.'),
  )

  function applyFilters(next: TutorFilters) {
    const base = buildTutorSearchParams(
      { ...next, sort: next.sort ?? sort },
      1,
      DEFAULT_TUTOR_PAGE_SIZE,
    )
    setSearchParams(base, { replace: true })
  }

  function applySort(nextSort: TutorSortOption) {
    const base = buildTutorSearchParams({ ...filters, sort: nextSort }, 1, DEFAULT_TUTOR_PAGE_SIZE)
    setSearchParams(base, { replace: true })
  }

  function applyPage(nextPage: number) {
    const base = buildTutorSearchParams({ ...filters, sort }, nextPage, DEFAULT_TUTOR_PAGE_SIZE)
    setSearchParams(base, { replace: true })
  }

  // Searches while typing, once the visitor pauses, so a slow connection gets
  // one request per idea rather than one per letter.
  const typing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(typing.current), [])
  function handleSearchTyping(value: string) {
    clearTimeout(typing.current)
    typing.current = setTimeout(() => applyFilters({ ...filters, q: value.trim() || undefined, sort }), 500)
  }

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    clearTimeout(typing.current)
    const fd = new FormData(e.currentTarget)
    const q = (fd.get('q') as string | null) ?? ''
    applyFilters({ ...filters, q: q || undefined, sort })
  }

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => key !== 'sort' && value !== undefined)

  const items: TutorCardDTO[] = data?.items ?? []
  const pagination = data?.pagination

  return (
    <PageShell>
      <Container>
        {before}
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-[-0.02em] text-ink-900 sm:text-4xl">
            {heading}
          </h1>
          <div className="mt-2 max-w-3xl text-lg text-ink-600">{intro}</div>
        </header>

        {/*
          Above the search form rather than beside the results: the request
          form is the alternative to searching, so it is offered before the
          visitor starts, and it stays put — a parent who filters down to
          nothing and comes back up still has it. Deliberately outside the
          loading, error and empty branches, so it is available even when the
          list cannot be fetched at all.
        */}
        <RequestTutorPanel filters={{ ...filters, ...fixed }} />

        <form onSubmit={handleSearchSubmit} role="search" className="mb-6 flex gap-2">
          <label htmlFor="tutor-search" className="sr-only">
            Search tutors
          </label>
          <input
            id="tutor-search"
            name="q"
            type="search"
            defaultValue={filters.q ?? ''}
            onChange={(e) => handleSearchTyping(e.target.value)}
            placeholder="Search by name, subject or keyword"
            aria-label="Search tutors"
            className="flex-1 rounded-lg border border-ink-200 bg-white px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
          />
          <Button type="submit" variant="primary" size="sm" aria-label="Submit search">
            Search
          </Button>
        </form>

        <p className="mb-3 font-semibold text-ink-900 md:hidden" aria-live="polite">
          {pagination && !loading
            ? pagination.total === 0
              ? 'No tutors found'
              : `${pagination.total} tutor${pagination.total === 1 ? '' : 's'} found`
            : null}
        </p>

        <div className="mb-4 flex items-center justify-between md:hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="filter-drawer"
          >
            Filters
            {hasActiveFilters && (
              <span
                aria-label="Filters active"
                className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white"
              >
                •
              </span>
            )}
          </Button>
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-sm text-ink-600">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => applySort(e.target.value as TutorSortOption)}
              aria-label="Sort tutors"
              className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-900"
            >
              {TUTOR_SORT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{SORT_LABELS[opt]}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-8">
          <FilterPanel
            filters={filters}
            fixed={fixed}
            currency={data?.market}
            onChange={applyFilters}
            isOpen={drawerOpen}
            onClose={() => setDrawerOpen(false)}
          />

          <div className="min-w-0 flex-1">
            <div className="mb-5 hidden items-center justify-between gap-4 md:flex">
              {pagination && (
                /*
                  The count is the page's headline number, so it is set at
                  heading weight rather than as a quiet caption. It stays a
                  <p> with aria-live rather than an <h2>: it is a status
                  message, not a section title, and promoting it would add a
                  heading level the page does not otherwise have.
                */
                <p className="text-lg font-semibold tracking-[-0.01em] text-ink-900" aria-live="polite">
                  {pagination.total === 0
                    ? 'No tutors found'
                    : `${pagination.total} tutor${pagination.total === 1 ? '' : 's'} found`}
                </p>
              )}
              <div className="flex shrink-0 items-center gap-2">
                <label htmlFor="sort-select-desktop" className="text-sm text-ink-600">
                  Sort:
                </label>
                <select
                  id="sort-select-desktop"
                  value={sort}
                  onChange={(e) => applySort(e.target.value as TutorSortOption)}
                  aria-label="Sort tutors"
                  className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-900"
                >
                  {TUTOR_SORT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{SORT_LABELS[opt]}</option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading && (
              <div aria-busy="true" aria-label="Loading tutors" className="flex flex-col gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            )}

            {!loading && !error && items.length > 0 && (
              // One column, not three. The row card puts the price and the call
              // to action in a rail beside the tutor's own words, which needs
              // width to work; three of those across a directory leaves each card
              // too narrow to read. The three-across grid is still available on
              // the component for the homepage featured section.
              <ul aria-label="Tutors" className="flex flex-col gap-4">
                {items.map((tutor) => (
                  <li key={tutor.id}>
                    <TutorCard tutor={tutor} variant="row" />
                  </li>
                ))}
              </ul>
            )}

            {!loading && !error && items.length === 0 && data !== null && (
              <EmptyState isFiltered={hasActiveFilters} />
            )}

            {pagination && !loading && (
              <Pagination pagination={pagination} onPageChange={applyPage} />
            )}
          </div>
        </div>
        {after}
      </Container>
    </PageShell>
  )
}
