import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

/** Buttons that format a text. Tab reaches one of them, and the arrow keys the others. */
export function Toolbar({ children, below }: { children: ReactNode; below?: ReactNode }) {
  const element = useRef<HTMLDivElement>(null)
  const current = useRef(0)
  const buttons = () => [...element.current!.querySelectorAll('button')]
  const indexOf = (target: EventTarget) => buttons().findIndex((button) => button === target)
  const reach = (index: number) => {
    current.current = index
    buttons().forEach((button, position) => { button.tabIndex = position === index ? 0 : -1 })
  }
  // Buttons can change after every rendering.
  useEffect(() => reach(Math.min(current.current, buttons().length - 1)))

  const handleKey = (event: KeyboardEvent) => {
    const all = buttons()
    const index = indexOf(event.target)
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: all.length - 1 }[event.key]
    if (index < 0 || next === undefined) return
    event.preventDefault()
    all[(next + all.length) % all.length].focus()
  }

  return (
    <div className="toolbar-area">
      <div
        className="toolbar" role="toolbar" aria-label="Formattazione" ref={element} onKeyDown={handleKey}
        // A click leaves the focus and the selection in the text.
        onMouseDown={(event) => event.preventDefault()}
        onFocus={(event) => reach(indexOf(event.target))}
      >
        {children}
      </div>
      {below}
    </div>
  )
}
