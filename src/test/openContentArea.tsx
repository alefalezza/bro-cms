import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ContentArea } from '../components/content/ContentArea'
import type { CmsClient } from '../worker/cmsClient'
import { createFakeSite } from './fakeSite'

/** Shows the real screens on the real content logic; only GitHub and browser storage are simulated. */
export function openContentArea(path: string, files: Record<string, string> = {}) {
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
      <Routes><Route path="/sites/:owner/:repository/*" element={<ContentArea api={api} owner="owner" name="site" />} /></Routes>
    </MemoryRouter>,
  )
  return { ...site, api }
}

export async function publish() {
  await userEvent.click(screen.getByRole('link', { name: /Pubblicazione/ }))
  await userEvent.click(await screen.findByRole('button', { name: /^Pubblica / }))
  await screen.findByText('Non ci sono modifiche da pubblicare.')
}
