import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

const outline = 'M56 14H32C20.954 14 12 22.954 12 34V62C12 73.046 20.954 82 32 82H64C75.046 82 84 73.046 84 62V42'

/** Announces a wait that has nothing else to show, with the animated symbol of the logo. */
export function Loader({ children }: { children: ReactNode }) {
  const element = useRef<HTMLDivElement>(null)

  // One wait often follows another, each with its own Loader: the animation continues instead of starting again.
  useLayoutEffect(() => {
    const now = performance.now()
    const isContinuation = previous !== null && now - previous.endedAt < 100
    const startedAt = isContinuation ? previous!.startedAt : now
    element.current!.style.setProperty('--loader-elapsed', `${startedAt - now}ms`)
    return () => { previous = { startedAt, endedAt: performance.now() } }
  }, [])

  return <div className="loader" role="status" ref={element}><LoaderMark /><p>{children}</p></div>
}

/** The wait shown by the last Loader removed from the page. */
let previous: { startedAt: number; endedAt: number } | null = null

/** The animated symbol alone, to put before a text that already describes the wait. */
export function LoaderMark() {
  const gradient = useId()
  return (
    <svg className="loader-mark" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="12" y1="12" x2="84" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FBBF24" />
          <stop offset=".3" stopColor="#F43F5E" />
          <stop offset=".65" stopColor="#A855F7" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${gradient})`} strokeWidth="8.5" strokeLinecap="round">
        <path className="loader-track" d={outline} />
        {/* The length is declared as 100, so that the dashes in App.css are percentages. */}
        <path className="loader-trace" d={outline} pathLength="100" />
      </g>
      <circle className="loader-dot" cx="48" cy="48" r="11.5" fill="#10B981" />
    </svg>
  )
}
