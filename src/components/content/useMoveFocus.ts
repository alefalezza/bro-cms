import { useEffect, useRef } from 'react'

/**
 * Keeps keyboard focus on an item that changes position. Items need `data-item`
 * with their position, and their buttons `data-operation`. `focus` moves it to any
 * element that the next render shows, for example when the focused one disappears.
 */
export function useMoveFocus<T extends HTMLElement>() {
  const container = useRef<T>(null)
  const target = useRef<{ item: string; operation: string } | string | null>(null)

  useEffect(() => {
    if (!target.current) return
    const wanted = target.current
    target.current = null
    if (typeof wanted === 'string') return container.current?.querySelector<HTMLElement>(wanted)?.focus()
    const { item, operation } = wanted
    const buttons = [...container.current?.querySelectorAll<HTMLButtonElement>(`[data-item="${item}"] button[data-operation]`) ?? []]
      .filter(({ disabled }) => !disabled)
    // At the end of the list the same button is disabled: stay on the item anyway.
    ;(buttons.find(({ dataset }) => dataset.operation === operation) ?? buttons[0])?.focus()
  })

  return { container, follow: (item: string, operation: string) => { target.current = { item, operation } }, focus: (selector: string) => { target.current = selector } }
}
