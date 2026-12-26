// @vitest-environment jsdom
import { StrictMode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Loader } from './Loader'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

const elapsed = () => screen.getByRole('status').style.getPropertyValue('--loader-elapsed')

it('continues the animation in a wait that follows immediately, and starts it again in a later one', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(1000)
  const { rerender } = render(<StrictMode><Loader key="site">Sito</Loader></StrictMode>)
  expect(elapsed()).toBe('0ms')

  clock.mockReturnValue(1900)
  rerender(<StrictMode><Loader key="content">Contenuti</Loader></StrictMode>)
  expect(elapsed()).toBe('-900ms')

  rerender(<StrictMode><p>Pronto</p></StrictMode>)
  clock.mockReturnValue(5000)
  rerender(<StrictMode><Loader key="site">Sito</Loader></StrictMode>)
  expect(elapsed()).toBe('0ms')
})
