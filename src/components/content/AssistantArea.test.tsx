// @vitest-environment jsdom

import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

const { load } = vi.hoisted(() => ({ load: vi.fn() }))
vi.mock('../../assistant/SiteAssistant', () => { load(); throw new Error('Offline') })

import { openContentArea } from '../../test/openContentArea'

afterEach(cleanup)

it('loads the assistant only when it is opened, and keeps the Site usable if that fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  openContentArea('pages')
  const button = await screen.findByRole('button', { name: 'Assistente' })
  expect(load).not.toHaveBeenCalled()

  await userEvent.click(button)
  expect((await screen.findByRole('alert')).textContent).toContain('L’assistente non è disponibile')
  await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(document.activeElement).toBe(button)
  await userEvent.click(screen.getByRole('link', { name: 'Menu' }))
  expect(await screen.findByRole('heading', { name: 'Menu' })).toBeTruthy()
})

it('can be closed also when the assistant fails even while it is closed', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.doMock('../../assistant/SiteAssistant', () => ({ SiteAssistant: () => { throw new Error('Broken') } }))
  openContentArea('pages')
  await userEvent.click(await screen.findByRole('button', { name: 'Assistente' }))
  await screen.findByRole('alert')
  await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Pagine' })).toBeTruthy()
})
