import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import type { DropPosition, ItemPath } from '../../content/menuTree'

export interface DropTarget { path: ItemPath; position: DropPosition }
export interface ItemDrag { from: ItemPath; target: DropTarget | null }

/** Movement, in pixels, that turns a press into a drag. */
const threshold = 4
const scrollZone = 60
const scrollStep = 8

/**
 * Drags items with a mouse or a finger. Rows need `data-item` with their position. Pointer events
 * are used because the HTML drag API does not work on touch screens.
 */
export function useItemDrag(container: RefObject<HTMLElement | null>, onDrop: (from: ItemPath, target: DropTarget) => void) {
  const [drag, setDrag] = useState<ItemDrag | null>(null)
  /** Ends the drag in progress without moving anything. */
  const cancel = useRef<(() => void) | null>(null)
  useEffect(() => () => cancel.current?.(), [])

  const start = (event: ReactPointerEvent<HTMLElement>, from: ItemPath) => {
    if (event.button !== 0 || cancel.current) return
    event.preventDefault()
    const { pointerId, clientX: startX, clientY: startY } = event
    let point = { x: startX, y: startY }
    let current: ItemDrag | null = null
    let frame = 0

    const update = () => {
      current = { from, target: findTarget(container.current, from, point) }
      setDrag(current)
    }
    // Long menus scroll while the pointer stays near an edge of the window.
    const scroll = () => {
      const step = point.y < scrollZone ? -scrollStep : point.y > window.innerHeight - scrollZone ? scrollStep : 0
      if (step) {
        window.scrollBy(0, step)
        update()
      }
      frame = requestAnimationFrame(scroll)
    }
    const move = (moved: PointerEvent) => {
      if (moved.pointerId !== pointerId) return
      point = { x: moved.clientX, y: moved.clientY }
      if (!current) {
        if (Math.hypot(point.x - startX, point.y - startY) < threshold) return
        frame = requestAnimationFrame(scroll)
      }
      update()
    }
    const release = (released: PointerEvent) => {
      if (released.pointerId !== pointerId) return
      const target = current?.target
      stop()
      if (target) onDrop(from, target)
    }
    const interrupt = (interrupted: PointerEvent) => { if (interrupted.pointerId === pointerId) stop() }
    const press = ({ key }: KeyboardEvent) => { if (key === 'Escape') stop() }
    const listeners = new AbortController()
    const stop = () => {
      listeners.abort()
      cancelAnimationFrame(frame)
      cancel.current = null
      setDrag(null)
    }

    cancel.current = stop
    window.addEventListener('pointermove', move, listeners)
    window.addEventListener('pointerup', release, listeners)
    window.addEventListener('pointercancel', interrupt, listeners)
    window.addEventListener('keydown', press, listeners)
  }

  return { drag, start }
}

/** Space around the list where the lines before the first row and after the last one are drawn. */
const listMargin = 8

/** Between two rows, where the line that shows the destination is, the nearest row counts. */
function findRowNearGap(container: HTMLElement | null, x: number, y: number): HTMLElement | null {
  const list = container?.querySelector('.menu-items')?.getBoundingClientRect()
  if (!list || x < list.left || x > list.right || y < list.top - listMargin || y > list.bottom + listMargin) return null
  const distance = (row: HTMLElement) => {
    const { top, bottom } = row.getBoundingClientRect()
    return Math.max(top - y, y - bottom, 0)
  }
  return [...container!.querySelectorAll<HTMLElement>('[data-item]')]
    .reduce<HTMLElement | null>((nearest, row) => (nearest && distance(nearest) <= distance(row) ? nearest : row), null)
}

/** The upper and lower quarters of a row mean before and after; the middle means inside. */
function findTarget(container: HTMLElement | null, from: ItemPath, { x, y }: { x: number; y: number }): DropTarget | null {
  const pointed = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-item]')
  const row = pointed && container?.contains(pointed) ? pointed : findRowNearGap(container, x, y)
  if (!row) return null
  const path = row.dataset.item!.split('.').map(Number)
  if (from.every((index, level) => path[level] === index)) return null
  const { top, height } = row.getBoundingClientRect()
  const share = (y - top) / height
  return { path, position: share < 0.25 ? 'before' : share > 0.75 ? 'after' : 'inside' }
}
