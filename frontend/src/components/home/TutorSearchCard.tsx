import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { EDUCATION_LEVELS, LEARNING_MODES, SUBJECTS } from '@/features/tutorRequest/tutorRequest.constants'
import { OTHER_SUBJECT_ENTRY, SUBJECT_GROUPS } from '@/components/home/subjectCatalog'

/** Map from subject display name to its URL slug. */
const SUBJECT_SLUG_MAP: Record<string, string> = Object.fromEntries(
  [...SUBJECT_GROUPS.flatMap((g) => g.subjects), OTHER_SUBJECT_ENTRY].map((e) => [
    e.subject,
    e.slug,
  ]),
)

const CONTROL_CLASSES =
  'w-full appearance-none rounded-lg border border-ink-200 bg-white py-2.5 pl-10 pr-9 text-[0.95rem] text-ink-900 shadow-sm transition-[border-color,box-shadow] hover:border-ink-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-500 focus:ring-offset-1'

/** Chevron drawn as a background image so the control stays a plain select. */
const CHEVRON_CLASSES =
  "[background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%235b6879' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='M5 8l5 5 5-5'/%3E%3C/svg%3E\")] bg-[length:20px_20px] bg-[right_0.6rem_center] bg-no-repeat"

/**
 * Discovery panel at the top of the homepage.
 *
 * This is discovery UI, not a matching engine: it collects three preferences
 * and forwards them to the existing request form, which is where a tutor is
 * actually arranged.
 *
 * The card is the one white object on the navy, which is what makes it read as
 * the thing to do rather than as one more thing to look at. Its button is the
 * same `.tt-cta--primary` the navbar and every closing panel use, so the orange
 * means one thing across the whole site.
 *
 * Each control carries an icon naming what it is for, because "Level" and
 * "Learning mode" are words this marketplace has to teach, and the pictogram is
 * the half of the label a first-time visitor understands without reading it.
 */

/** The three pictograms, one 24×24 grid, at `currentColor`. */
const FIELD_ICONS: Record<'subject' | 'level' | 'mode', ReactNode> = {
  // What is being taught: a stack of courses.
  subject: (
    <>
      <path d="M12 3 21 8l-9 5-9-5 9-5Z" />
      <path d="m3 12.5 9 5 9-5" />
      <path d="m3 16.5 9 5 9-5" />
    </>
  ),
  // How far along the learner is: one person.
  level: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" />
    </>
  ),
  // Where the lesson happens: a connection.
  mode: (
    <>
      <path d="M2.5 9.5a14 14 0 0 1 19 0" />
      <path d="M6 13a9 9 0 0 1 12 0" />
      <path d="M9.3 16.4a4.4 4.4 0 0 1 5.4 0" />
      <circle cx="12" cy="19.4" r="1" fill="currentColor" stroke="none" />
    </>
  ),
}

function FieldIcon({ name }: { name: 'subject' | 'level' | 'mode' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute left-3.5 top-1/2 h-[1.15rem] w-[1.15rem] -translate-y-1/2 text-ink-400"
    >
      {FIELD_ICONS[name]}
    </svg>
  )
}
export function TutorSearchCard() {
  const navigate = useNavigate()
  const [subject, setSubject] = useState('')
  const [educationLevel, setEducationLevel] = useState('')
  const [learningMode, setLearningMode] = useState('')

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (subject) {
      const slug = SUBJECT_SLUG_MAP[subject]
      if (slug) params.set('subject', slug)
    }
    if (educationLevel) params.set('level', educationLevel)
    if (learningMode) params.set('mode', learningMode)
    const query = params.toString()
    navigate(query ? `/tutors?${query}` : '/tutors')
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[1.5rem] border border-ink-200/70 bg-white p-5 shadow-panel sm:p-6"      aria-labelledby="tutor-search-heading"
    >
      <h2
        id="tutor-search-heading"
        className="text-lg font-semibold text-ink-900 sm:text-xl"
      >
        What do you want to learn?
      </h2>
      <p className="mt-1.5 text-sm text-ink-500">
        Choose what you can — we will help you find a tutor who fits.
      </p>

      <div className="mt-5 flex flex-col gap-4">
        <div>
          <label htmlFor="search-subject" className="mb-1.5 block text-sm font-medium text-ink-700">
            Subject
          </label>
          <div className="relative">
            <FieldIcon name="subject" />
            <select
              id="search-subject"
              name="subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              className={`${CONTROL_CLASSES} ${CHEVRON_CLASSES}`}
            >
              <option value="">Any subject</option>
              {SUBJECTS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="search-level" className="mb-1.5 block text-sm font-medium text-ink-700">
              Level
            </label>
            <div className="relative">
              <FieldIcon name="level" />
              <select
                id="search-level"
                name="level"
                value={educationLevel}
                onChange={(event) => setEducationLevel(event.target.value)}
                className={`${CONTROL_CLASSES} ${CHEVRON_CLASSES}`}
              >
                <option value="">Any level</option>
                {EDUCATION_LEVELS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="search-mode"
              className="mb-1.5 block text-sm font-medium text-ink-700"
            >
              Learning mode
            </label>
            <div className="relative">
              <FieldIcon name="mode" />
              <select
                id="search-mode"
                name="mode"
                value={learningMode}
                onChange={(event) => setLearningMode(event.target.value)}
                className={`${CONTROL_CLASSES} ${CHEVRON_CLASSES}`}
              >
                <option value="">Online or in person</option>
                {LEARNING_MODES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/*
          The one filled orange button on the screen, in the shared action weight
          so it is recognisably the same control as the navbar's.
        */}
        <button type="submit" data-tedor-cta className="tt-cta tt-cta--primary w-full group">
          Find a Tutor
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:translate-x-1"
          >
            <path d="M2 8h11" />
            <path d="M9 4l4 4-4 4" />
          </svg>
        </button>

        <p className="text-center text-xs text-ink-500">
          No account needed. Our team reviews every request.
        </p>
      </div>
    </form>
  )
}
