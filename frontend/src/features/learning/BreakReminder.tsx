import { useEffect, useState } from 'react'

import { Button } from '@/components/ui'

const LIMIT_MINUTES = 45
let minutes = 0

/** After 45 minutes of study in one visit, suggests resting. Many learners here are children. */
export function BreakReminder() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') minutes += 1
      if (minutes >= LIMIT_MINUTES) setShow(true)
    }, 60_000)
    return () => clearInterval(timer)
  }, [])
  if (!show) return null
  return (
    <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 p-4">
      <p className="text-ink-800">You have studied for 45 minutes. Rest your eyes and move a little. You will remember more.</p>
      <Button variant="outline" size="sm" onClick={() => { minutes = 0; setShow(false) }}>Done</Button>
    </div>
  )
}
