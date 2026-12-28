import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate, type NavigateFunction } from 'react-router-dom'
import { ContentArea } from '../components/content/ContentArea'
import type { CmsClient } from '../worker/cmsClient'
import { createFakeSite } from './fakeSite'
import './patience'

/** jsdom has no `matchMedia`: this one understands only a minimum width. */
const queries = new Set<() => void>()
window.matchMedia = (query) => ({
  get matches() { return window.innerWidth >= Number(/^\(min-width:(\d+)px\)$/.exec(query)![1]) },
  addEventListener: (_type: string, listener: () => void) => { queries.add(listener) },
  removeEventListener: (_type: string, listener: () => void) => { queries.delete(listener) },
}) as MediaQueryList

export function resizeWindow(width: number) {
  window.innerWidth = width
  act(() => queries.forEach((listener) => listener()))
}

let navigate: NavigateFunction

/** The back button of the browser. */
export const goBack = () => act(async () => navigate(-1))

/** Shows the real screens on the real content logic; only GitHub and browser storage are simulated. */
export function openContentArea(path: string, files: Record<string, string> = {}, windowWidth = 1024) {
  window.innerWidth = windowWidth
  const History = () => {
    navigate = useNavigate()
    return null
  }
  const site = createFakeSite(files)
  const workspace = site.open()
  const unexpected = async () => { throw new Error('Unexpected request') }
  const api: CmsClient = {
    setToken: unexpected, listSites: unexpected, openSite: unexpected, previewActivation: unexpected, activateSite: unexpected,
    countDrafts: unexpected, clear: unexpected,
    content: (...args) => workspace.execute(...args),
    readAsset: async () => { throw new Error('No preview') },
    readPreviewFiles: (...args) => workspace.readPreviewFiles(...args),
    readDeployment: (...args) => workspace.readDeployment(...args),
    hasCredentials: (...args) => workspace.hasCredentials(...args),
    restartDeployment: (...args) => workspace.restartDeployment(...args),
  }
  render(
    <MemoryRouter initialEntries={[`/sites/owner/site/${path}`]}>
      <History />
      <Routes><Route path="/sites/:owner/:repository/*" element={<ContentArea api={api} owner="owner" name="site" />} /></Routes>
    </MemoryRouter>,
  )
  return { ...site, api }
}

export async function publish() {
  await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
  // Disabled until the last edit is saved in the browser.
  const button = await waitFor(() => {
    const found = screen.getByRole<HTMLButtonElement>('button', { name: /^Pubblica / })
    if (found.disabled) throw new Error('The last edit is not saved yet')
    return found
  })
  await userEvent.click(button)
  await screen.findByText('Non ci sono modifiche da pubblicare.')
}
