/**
 * `ready`: a new version waits for the User to accept it.
 * `replaced`: the new version is in use, but this window still shows the previous one.
 */
export type VersionState = 'current' | 'ready' | 'replaced'

export interface VersionWatch {
  /** Moves this window to the new version. */
  apply(): void
  stop(): void
}

const checkInterval = 60 * 60 * 1000

/** Registers the service worker, which keeps the offline copy, and reports when there is a new version. */
export function watchAppVersion(
  container: ServiceWorkerContainer,
  onChange: (state: VersionState) => void,
  reload: () => void = () => window.location.reload(),
): VersionWatch {
  const listeners = new AbortController()
  const { signal } = listeners
  let registration: ServiceWorkerRegistration | undefined
  let state: VersionState = 'current'
  let isAccepted = false
  let lastCheck = Date.now()
  /** Without an earlier version, the first service worker that takes this window is not an update. */
  let hasEarlierVersion = container.controller !== null

  const report = (next: VersionState) => {
    state = next
    onChange(next)
  }

  const reportWaiting = () => {
    // Without an active version, the waiting one is the first and starts by itself.
    if (registration!.waiting && registration!.active && state === 'current') report('ready')
  }

  container.addEventListener('controllerchange', () => {
    if (!hasEarlierVersion) {
      hasEarlierVersion = true
      return
    }
    // The files of the previous version are gone. If the User cancels the reload, the notice stays.
    report('replaced')
    // Consent is for one version only: later ones can be accepted in another window.
    if (isAccepted) {
      isAccepted = false
      reload()
    }
  }, { signal })

  const check = () => {
    if (!registration || document.visibilityState !== 'visible' || Date.now() - lastCheck < checkInterval) return
    lastCheck = Date.now()
    // Without a connection, try again when the User returns.
    registration.update().catch(() => { lastCheck = 0 })
  }
  document.addEventListener('visibilitychange', check, { signal })
  // A window beside another one is always visible.
  window.addEventListener('focus', check, { signal })

  container.register('sw.js').then((registered) => {
    if (signal.aborted) return
    registration = registered
    // Reloaded without cache, a window has no controller although a version is installed.
    hasEarlierVersion ||= registered.active !== null
    const follow = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', reportWaiting, { signal })
    follow(registered.installing)
    registered.addEventListener('updatefound', () => follow(registered.installing), { signal })
    reportWaiting()
  }, () => {
    // Bro works without the offline copy.
  })

  return {
    apply() {
      if (state === 'replaced') return reload()
      isAccepted = true
      registration?.waiting?.postMessage({ type: 'SKIP_WAITING' })
    },
    stop: () => listeners.abort(),
  }
}
