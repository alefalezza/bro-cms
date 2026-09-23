// @vitest-environment jsdom

import { StrictMode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CmsClient } from './worker/cmsClient'

const clientApi = {
  setToken: vi.fn(async () => undefined),
  listRepositories: vi.fn(),
  select: vi.fn(),
  clear: vi.fn(async () => undefined),
  terminate: vi.fn(),
}
const api = clientApi as unknown as CmsClient
const logout = vi.fn()

vi.mock('./hooks/useGitHubAuth', () => ({
  useGitHubAuth: () => ({
    token: 'token',
    user: { login: 'owner', avatar_url: 'avatar', name: null, bio: null },
    login: vi.fn(), logout, isLoading: false,
  }),
}))
vi.mock('./worker/cmsClient', () => ({ createCmsClient: () => api }))

import App from './App'

const repository = {
  id: 1, name: 'site', owner: 'owner', description: null, private: true, defaultBranch: 'main', status: 'configured' as const,
}

describe('repository routing', () => {
  afterEach(cleanup)

  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState({}, '', '/')
    clientApi.listRepositories.mockResolvedValue([repository])
  })

  it('keeps the Worker available during StrictMode effect replay', async () => {
    render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>)

    expect(await screen.findByRole('button', { name: /site/i })).toBeTruthy()
    expect(clientApi.terminate).not.toHaveBeenCalled()
  })

  it('shows a retry action when the initial repository listing fails', async () => {
    clientApi.listRepositories.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce([repository])
    render(<BrowserRouter><App /></BrowserRouter>)

    expect(await screen.findByText('Failed to load repositories')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('button', { name: /site/i })).toBeTruthy()
    expect(clientApi.listRepositories).toHaveBeenCalledTimes(2)
  })

  it('shows repository-creation guidance after loading no repositories', async () => {
    clientApi.listRepositories.mockResolvedValue([])
    render(<BrowserRouter><App /></BrowserRouter>)

    expect(await screen.findByRole('heading', { name: 'No repositories available' })).toBeTruthy()
    expect(screen.queryByText('Loading repositories...')).toBeNull()
  })

  it('clears the Worker session before logging out', async () => {
    render(<BrowserRouter><App /></BrowserRouter>)

    await userEvent.click(screen.getByRole('button', { name: 'Logout' }))

    expect(clientApi.clear).toHaveBeenCalledOnce()
    expect(logout).toHaveBeenCalledOnce()
  })

  it('logs out even when Worker cleanup fails', async () => {
    clientApi.clear.mockRejectedValueOnce(new Error('worker unavailable'))
    render(<BrowserRouter><App /></BrowserRouter>)

    await userEvent.click(screen.getByRole('button', { name: 'Logout' }))

    expect(logout).toHaveBeenCalledOnce()
  })

  it('opens the empty index page after selecting a configured site', async () => {
    clientApi.select.mockResolvedValue({ kind: 'site', repository })
    render(<BrowserRouter><App /></BrowserRouter>)

    await userEvent.click(await screen.findByRole('button', { name: /site/i }))

    expect(await screen.findByRole('heading', { name: 'Index' })).toBeTruthy()
  })

  it('opens the provisional Setup page after selecting an initializable repository', async () => {
    const initializable = { ...repository, status: 'ready-to-initialize' as const }
    clientApi.listRepositories.mockResolvedValue([initializable])
    clientApi.select.mockResolvedValue({ kind: 'setup', repository: initializable })
    render(<BrowserRouter><App /></BrowserRouter>)

    expect(await screen.findByText('Ready to initialize')).toBeTruthy()
    await userEvent.click(await screen.findByRole('button', { name: /site/i }))

    expect(await screen.findByRole('heading', { name: 'Setup' })).toBeTruthy()
  })
})
