import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import type { VersionState, VersionWatch } from '../pwa/appVersion'

export type WatchVersion = (onChange: (state: VersionState) => void) => VersionWatch

/** Offers a new version of Bro, and never reloads without the User. */
export function UpdateNotice({ watchVersion }: { watchVersion: WatchVersion }) {
  const [state, setState] = useState<VersionState>('current')
  const watch = useRef<VersionWatch>(null)

  useEffect(() => {
    const current = watch.current = watchVersion(setState)
    return () => current.stop()
  }, [watchVersion])

  return (
    // Always present, because screen readers announce only what changes inside an existing region.
    <div role="status">
      {state !== 'current' && (
        <div className="update-notice">
          <span>{state === 'ready' ? 'È pronta una nuova versione di Bro.' : 'Bro è stato aggiornato: ricarica questa finestra.'}</span>
          <button type="button" className="btn-secondary" onClick={() => watch.current!.apply()}>
            <RefreshCw />{state === 'ready' ? 'Aggiorna' : 'Ricarica'}
          </button>
        </div>
      )}
    </div>
  )
}
