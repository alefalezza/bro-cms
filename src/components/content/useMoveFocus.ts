import { useLayoutEffect, useRef } from 'react'

/**
 * Keeps keyboard focus on an item that changes position. Items need `data-item`
 * with their position, and their buttons `data-operation`. `focus` moves it to any
 * element, as soon as it can receive it, for example when the focused one disappears.
 */
export function useMoveFocus<T extends HTMLElement>() {
  const container = useRef<T>(null)
  const target = useRef<{ item: string; operation: string } | string | null>(null)

  // Not `useEffect`: React can run the pending one of an earlier render after `focus` is called but before
  // the new item is there, and the request would be lost.
  useLayoutEffect(() => {
    if (!target.current) return
    const wanted = target.current
    if (typeof wanted === 'string') {
      // During an action the screen is locked: wait for the render that unlocks it.
      const element = container.current?.querySelector<HTMLElement>(wanted)
      if (element?.matches(':disabled') || element?.closest('[inert]')) return
      target.current = null
      return element?.focus()
    }
    target.current = null
    const { item, operation } = wanted
    const buttons = [...container.current?.querySelectorAll<HTMLButtonElement>(`[data-item="${item}"] button[data-operation]`) ?? []]
      .filter(({ disabled }) => !disabled)
    // At the end of the list the same button is disabled: stay on the item anyway.
    ;(buttons.find(({ dataset }) => dataset.operation === operation) ?? buttons[0])?.focus()
  })

  return { container, follow: (item: string, operation: string) => { target.current = { item, operation } }, focus: (selector: string) => { target.current = selector } }
}
