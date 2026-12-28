import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/** Modal while it is mounted. The browser handles Escape, the page behind, and the return of the focus. */
export function ConnectDialog({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const element = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  // No cleanup: in StrictMode the late `close` event would close the dialog just reopened.
  useEffect(() => {
    if (element.current!.open) return
    element.current!.showModal()
    // The instructions come before the field, which on a telephone would also open the keyboard over them.
    title.current!.focus()
  }, [])

  return (
    <dialog ref={element} className="dialog" aria-labelledby="connect-title" onClose={onClose}>
      {/* Closes the element and not the state, so that the browser returns the focus before React removes it. */}
      <button type="button" className="btn-icon" aria-label="Chiudi" title="Chiudi" onClick={() => element.current!.close()}><X /></button>
      <h2 id="connect-title" ref={title} tabIndex={-1}>Connetti GitHub</h2>
      {children}
    </dialog>
  )
}
