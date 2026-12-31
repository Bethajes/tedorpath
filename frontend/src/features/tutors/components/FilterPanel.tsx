import { useEffect, useRef, useState, type ChangeEvent } from 'react'

import { Input, Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { getJson } from '@/lib/api'
import { CURRENCIES, DAYS, QUALIFICATIONS, TIMES } from '@/lib/format'
import { EDUCATION_LEVELS } from '@/types/tutorRequest'

import { getTutorPlaces } from '../tutors.api'
import type { TeachingMode, TutorFilters, TutorPlace } from '../tutors.types'
import { TEACHING_MODES } from '../tutors.types'

/** A menu that filters on one value, with "any" as its first option. */
function Choice({
  id,
  label,
  any,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  any: string
  value: string | undefined
  options: readonly (readonly [string, string])[]
  onChange: (value: string | undefined) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-800">
        {label}
      </label>
      <Select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">{any}</option>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </Select>
    </div>
  )
}

const TEACHING_MODE_LABELS: Record<TeachingMode, string> = {
  ONLINE: 'Online',
  IN_PERSON: 'In person',
  BOTH: 'Online & in person',
}

export interface FilterPanelProps {
  /** Current filter values, controlled from the parent page. */
  filters: TutorFilters
  /** Filters the page itself has set. Their controls are not offered. */
  fixed?: TutorFilters
  /**
   * Called whenever the user changes any filter control.
   * The parent is responsible for fetching new results; this component never
   * fetches directly (Requirements 8.7, 8.8).
   */
  onChange: (filters: TutorFilters) => void
  /**
   * Mobile-only: whether the drawer is currently open.
   * On desktop (md+) this prop has no effect — the panel is always visible.
   */
  isOpen?: boolean
  /**
   * Mobile-only: called when the user closes the drawer (Escape key or the
   * close button).
   */
  onClose?: () => void
}

/**
 * Sidebar / drawer filter panel for the tutor directory.
 *
 * Desktop (md+): renders as a sticky sidebar in the page layout.
 * Mobile (< md): renders as a slide-in bottom sheet triggered by the parent's
 * "Filters" button, controlled via `isOpen` / `onClose`.
 *
 * Every control calls `onChange` with the full updated `TutorFilters` object;
 * the panel never directly fetches. The parent page wires the callback to its
 * own state and kicks off the API call (Requirements 8.7, 8.8).
 *
 * Requirements: 8.7, 8.8, 10.1–10.5
 */
export function FilterPanel({ filters, fixed = {}, onChange, isOpen = false, onClose }: FilterPanelProps) {
  const [subjects, setSubjects] = useState<{ slug: string; name: string }[]>([])
  const [places, setPlaces] = useState<TutorPlace[]>([])
  useEffect(() => {
    // Both lists are conveniences: without them the text search still works.
    getJson<{ slug: string; name: string }[]>('/api/subjects').then((rows) => Array.isArray(rows) && setSubjects(rows), () => {})
    getTutorPlaces().then((rows) => Array.isArray(rows) && setPlaces(rows), () => {})
  }, [])
  const country = places.find((place) => place.slug === (fixed.country ?? filters.country))

  /** Merge one changed key into the existing filter object. */
  function update<K extends keyof TutorFilters>(key: K, value: TutorFilters[K]) {
    onChange({ ...filters, [key]: value })
  }

  function handleLanguageChange(e: ChangeEvent<HTMLInputElement>) {
    update('language', e.target.value || undefined)
  }

  function handleMinRateChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    update('minRate', raw === '' ? undefined : Number(raw))
  }

  function handleMaxRateChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    update('maxRate', raw === '' ? undefined : Number(raw))
  }

  function clearAll() {
    onChange({})
  }

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => !['q', 'sort'].includes(key) && value !== undefined)

  // ---------------------------------------------------------------------------
  // Keyboard: close drawer on Escape
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Focus trap: move focus into the panel when the drawer opens on mobile
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (isOpen && panelRef.current) {
      // Slight delay so the CSS transition has started before we steal focus
      const id = setTimeout(() => {
        const firstFocusable = panelRef.current?.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        firstFocusable?.focus()
      }, 50)
      return () => clearTimeout(id)
    }
  }, [isOpen])

  // ---------------------------------------------------------------------------
  // Controls — shared between the sidebar and the drawer
  // ---------------------------------------------------------------------------
  const controls = (
    <div className="flex flex-col gap-5">
      {fixed.subject ? null : (
        <Choice
          id="filter-subject"
          label="Subject"
          any="All subjects"
          value={filters.subject}
          options={subjects.map((subject) => [subject.slug, subject.name] as const)}
          onChange={(value) => update('subject', value)}
        />
      )}
      <Choice
        id="filter-level"
        label="Student level"
        any="All levels"
        value={filters.studentLevel}
        options={EDUCATION_LEVELS.map((level) => [level, level] as const)}
        onChange={(value) => update('studentLevel', value as TutorFilters['studentLevel'])}
      />
      {fixed.mode ? null : (
        <Choice
          id="filter-mode"
          label="Teaching mode"
          any="Any mode"
          value={filters.mode}
          options={TEACHING_MODES.map((mode) => [mode, TEACHING_MODE_LABELS[mode]] as const)}
          onChange={(value) => update('mode', value as TeachingMode | undefined)}
        />
      )}
      {fixed.country ? null : (
        <Choice
          id="filter-country"
          label="Country"
          any="All countries"
          value={filters.country}
          options={places.map((place) => [place.slug, `${place.name} (${place.tutors})`] as const)}
          // A city belongs to a country, so changing one clears the other.
          onChange={(value) => onChange({ ...filters, country: value, city: undefined })}
        />
      )}
      {country && country.cities.length > 0 && !fixed.city ? (
        <Choice
          id="filter-city"
          label="City"
          any="All cities"
          value={filters.city}
          options={country.cities.map((city) => [city.slug, `${city.name} (${city.tutors})`] as const)}
          onChange={(value) => update('city', value)}
        />
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="filter-language" className="text-sm font-medium text-ink-800">
          Language
        </label>
        <Input
          id="filter-language"
          type="text"
          value={filters.language ?? ''}
          onChange={handleLanguageChange}
          placeholder="Amharic"
          autoComplete="off"
        />
      </div>

      {/* Hourly rate range */}
      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-sm font-medium text-ink-800">Hourly Rate</legend>
        <div className="flex items-center gap-2">
          <label htmlFor="filter-min-rate" className="sr-only">
            Minimum hourly rate
          </label>
          <Input
            id="filter-min-rate"
            type="number"
            min={0}
            step={1}
            value={filters.minRate ?? ''}
            onChange={handleMinRateChange}
            placeholder="Min"
            aria-label="Minimum hourly rate"
          />
          <span className="shrink-0 text-sm text-ink-500" aria-hidden="true">
            –
          </span>
          <label htmlFor="filter-max-rate" className="sr-only">
            Maximum hourly rate
          </label>
          <Input
            id="filter-max-rate"
            type="number"
            min={0}
            step={1}
            value={filters.maxRate ?? ''}
            onChange={handleMaxRateChange}
            placeholder="Max"
            aria-label="Maximum hourly rate"
          />
        </div>
      </fieldset>

      <Choice
        id="filter-currency"
        label="Currency"
        any="Any currency"
        value={filters.currency}
        options={CURRENCIES.map((code) => [code, code] as const)}
        onChange={(value) => update('currency', value)}
      />
      <Choice id="filter-day" label="Available on" any="Any day" value={filters.day} options={DAYS} onChange={(value) => update('day', value)} />
      <Choice id="filter-time" label="Time of day" any="Any time" value={filters.time} options={TIMES} onChange={(value) => update('time', value)} />
      <Choice
        id="filter-experience"
        label="Experience"
        any="Any experience"
        value={filters.minExperience ? String(filters.minExperience) : undefined}
        options={[1, 3, 5, 10].map((years) => [String(years), years === 1 ? '1 year or more' : `${years} years or more`] as const)}
        onChange={(value) => update('minExperience', value ? Number(value) : undefined)}
      />
      <Choice
        id="filter-qualification"
        label="Qualification"
        any="Any qualification"
        value={filters.qualification}
        options={QUALIFICATIONS}
        onChange={(value) => update('qualification', value)}
      />
      <Choice
        id="filter-gender"
        label="Tutor's gender"
        any="No preference"
        value={filters.gender}
        options={[['FEMALE', 'Female'], ['MALE', 'Male']]}
        onChange={(value) => update('gender', value)}
      />
      <label className="flex items-center gap-2.5 text-sm font-medium text-ink-800">
        <input
          type="checkbox"
          checked={Boolean(filters.verified)}
          onChange={(e) => update('verified', e.target.checked || undefined)}
          className="h-5 w-5 accent-brand-600"
        />
        Verified tutors only
      </label>

      {/* Clear all */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearAll}
          aria-label="Clear all filters"
          className="self-start"
        >
          Clear all filters
        </Button>
      )}
    </div>
  )

  // ---------------------------------------------------------------------------
  // Desktop sidebar — always visible at md+
  // ---------------------------------------------------------------------------
  const sidebar = (
    <aside
      aria-label="Filter tutors"
      className="hidden md:block w-64 shrink-0"
    >
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Filters</h2>
        {controls}
      </div>
    </aside>
  )

  // ---------------------------------------------------------------------------
  // Mobile drawer — slide in from bottom when isOpen is true
  // ---------------------------------------------------------------------------
  const drawer = (
    <div
      // Also keeps the closed drawer's controls out of the tab order.
      inert={!isOpen}
      className={[
        'fixed inset-0 z-50 md:hidden',
        isOpen ? 'pointer-events-auto' : 'pointer-events-none invisible',
      ].join(' ')}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={[
          'absolute inset-0 bg-ink-900/40 transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />

      {/* Sheet */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Filter tutors"
        className={[
          'absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5',
          'shadow-[0_-4px_32px_rgba(18,26,36,0.15)]',
          'transition-transform duration-300',
          isOpen ? 'translate-y-0' : 'translate-y-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink-900">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-800 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 4l12 12M16 4L4 16" />
            </svg>
          </button>
        </div>

        {isOpen ? controls : null}

        {/* Done button at the bottom */}
        <div className="mt-6">
          <Button
            variant="primary"
            fullWidth
            onClick={onClose}
            aria-label="Apply filters and close"
          >
            Show results
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {sidebar}
      {drawer}
    </>
  )
}
