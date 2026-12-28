// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { watchAppVersion, type VersionWatch } from './appVersion'

/** The browser side: it installs versions and gives them control as a real one does. */
class FakeWorker extends EventTarget {
  state: ServiceWorkerState = 'installing'
  postMessage = vi.fn<(message: unknown) => void>()
}
class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null
  waiting: FakeWorker | null = null
  active: FakeWorker | null = null
  update = vi.fn<() => Promise<void>>().mockResolvedValue()
}
class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null
  registration = new FakeRegistration()
  register = vi.fn(async (_address: string) => this.registration)

  startInstalling(): FakeWorker {
    const worker = this.registration.installing = new FakeWorker()
    this.registration.dispatchEvent(new Event('updatefound'))
    return worker
  }

  install(worker = this.startInstalling()): FakeWorker {
    this.registration.installing = null
    this.registration.waiting = worker
    worker.state = 'installed'
    worker.dispatchEvent(new Event('statechange'))
    return worker
  }

  activate() {
    this.registration.active = this.controller = this.registration.waiting
    this.registration.waiting = null
    this.dispatchEvent(new Event('controllerchange'))
  }
}

let container: FakeContainer
let watch: VersionWatch
const states = vi.fn<(state: string) => void>()
const reload = vi.fn<() => void>()

async function start() {
  watch = watchAppVersion(container as unknown as ServiceWorkerContainer, states, reload)
  await vi.advanceTimersByTimeAsync(0)
}
/** A window opened when a version was already installed. */
async function startWithVersion() {
  container.registration.active = container.controller = new FakeWorker()
  await start()
}

beforeEach(() => { vi.resetAllMocks(); container = new FakeContainer(); vi.useFakeTimers() })
afterEach(() => { watch.stop(); vi.useRealTimers() })

it('reports nothing when the first version is installed', async () => {
  await start()
  container.install()
  container.activate()

  expect(container.register).toHaveBeenCalledWith('sw.js')
  expect(states).not.toHaveBeenCalled()
})

it('offers a new version and reloads only after the User accepts it', async () => {
  await startWithVersion()
  const worker = container.install()
  expect(states.mock.lastCall).toEqual(['ready'])
  expect(worker.postMessage).not.toHaveBeenCalled()

  watch.apply()
  expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  expect(reload).not.toHaveBeenCalled()
  container.activate()
  expect(reload).toHaveBeenCalledOnce()
})

it('offers a new version also in the window that installed the first one', async () => {
  await start()
  container.install()
  container.activate()
  container.install()

  expect(states.mock.lastCall).toEqual(['ready'])
})

it('offers a version that was already waiting when Bro was opened', async () => {
  container.registration.waiting = new FakeWorker()
  await startWithVersion()

  expect(states.mock.lastCall).toEqual(['ready'])
})

it('offers a version that was still being installed when Bro was opened', async () => {
  const worker = container.startInstalling()
  await startWithVersion()
  container.install(worker)

  expect(states.mock.lastCall).toEqual(['ready'])
})

it('notices an update made elsewhere also after a reload without cache', async () => {
  container.registration.active = new FakeWorker()
  await start()
  container.install()
  container.activate()

  expect(states.mock.lastCall).toEqual(['replaced'])
})

it('does not reload by itself for a later version when the User cancelled the first reload', async () => {
  await startWithVersion()
  container.install()
  watch.apply()
  // The page stays, because the browser asked for confirmation.
  container.activate()
  expect(reload).toHaveBeenCalledOnce()

  container.install()
  container.activate()
  expect(reload).toHaveBeenCalledOnce()
})

it('does not reload when another window updates Bro, until the User asks', async () => {
  await startWithVersion()
  container.install()
  container.activate()
  expect(states.mock.lastCall).toEqual(['replaced'])
  expect(reload).not.toHaveBeenCalled()

  watch.apply()
  expect(reload).toHaveBeenCalledOnce()
})

it('looks for a new version when the User returns, at most once an hour', async () => {
  await startWithVersion()
  const { update } = container.registration
  document.dispatchEvent(new Event('visibilitychange'))
  expect(update).not.toHaveBeenCalled()

  vi.advanceTimersByTime(61 * 60 * 1000)
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('focus'))
  expect(update).toHaveBeenCalledOnce()

  vi.advanceTimersByTime(61 * 60 * 1000)
  window.dispatchEvent(new Event('focus'))
  expect(update).toHaveBeenCalledTimes(2)
})

it('leaves Bro as it is when the offline copy cannot be registered', async () => {
  container.register.mockRejectedValue(new Error('not available'))
  await start()

  expect(() => watch.apply()).not.toThrow()
  expect(states).not.toHaveBeenCalled()
})
