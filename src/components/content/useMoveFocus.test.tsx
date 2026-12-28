// @vitest-environment jsdom
import { useLayoutEffect, useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { useMoveFocus } from './useMoveFocus'

afterEach(cleanup)

function List() {
  const [hasItem, setHasItem] = useState(false)
  const { container, focus } = useMoveFocus<HTMLDivElement>()
  return (
    <div ref={container}>
      <button onClick={() => { setHasItem(true); focus('input') }}>Aggiungi</button>
      {hasItem && <input />}
    </div>
  )
}

/** The User can press a button as soon as the screen appears, before React has run the other effects. */
function QuickUser() {
  useLayoutEffect(() => screen.getByRole('button').click(), [])
  return <List />
}

it('moves the focus to a new item also when the button is pressed right after another update', () => {
  render(<QuickUser />)

  expect(document.activeElement).toBe(screen.getByRole('textbox'))
})
