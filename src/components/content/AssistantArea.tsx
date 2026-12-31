import { X } from 'lucide-react'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AssistantSite } from '../../assistant/assistantSite'
import type * as SiteAssistantModule from '../../assistant/SiteAssistant'
import { Loader } from '../Loader'

interface AssistantAreaProps { site: AssistantSite; screen: string; isOpen: boolean; onClose(): void }

/** Place of the assistant, whose code is downloaded only when the User opens it. */
export function AssistantArea({ site, screen, isOpen, onClose }: AssistantAreaProps) {
  const [module, setModule] = useState<typeof SiteAssistantModule | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen || module) return
    let isCurrent = true
    setHasFailed(false)
    import('../../assistant/SiteAssistant').then(
      (loaded) => { if (isCurrent) setModule(loaded) },
      (error) => {
        console.error('Assistant not loaded:', error)
        if (isCurrent) setHasFailed(true)
      },
    )
    return () => { isCurrent = false }
  }, [isOpen, module])

  const focusPanel = () => (container.current?.querySelector<HTMLElement>('h2') ?? container.current)?.focus()
  useEffect(() => { if (isOpen) focusPanel() }, [isOpen])
  // From the place of the panel to its title, unless the User has gone elsewhere while it was loading.
  useEffect(() => { if (module && document.activeElement === container.current) focusPanel() }, [module])

  const failure = (
    <div className="error-message" role="alert">
      <p>L’assistente non è disponibile. Il resto di Bro funziona: chiudi e riprova più tardi.</p>
      <button type="button" className="btn-secondary" onClick={onClose}><X />Chiudi</button>
    </div>
  )
  return (
    <div className="assistant" ref={container} tabIndex={-1} hidden={!isOpen}>
      {hasFailed ? failure : module ? (
        <AssistantErrorBoundary isOpen={isOpen} failure={failure}>
          <module.SiteAssistant site={site} screen={screen} isOpen={isOpen} onClose={onClose} />
        </AssistantErrorBoundary>
      ) : isOpen && <Loader>Apertura dell’assistente...</Loader>}
    </div>
  )
}

/** An error of the assistant must not close the screens of the Site. Opening it again gives it another chance. */
class AssistantErrorBoundary extends Component<{ isOpen: boolean; failure: ReactNode; children: ReactNode }, { hasFailed: boolean; wasOpen: boolean }> {
  state = { hasFailed: false, wasOpen: this.props.isOpen }

  static getDerivedStateFromProps({ isOpen }: { isOpen: boolean }, { hasFailed, wasOpen }: { hasFailed: boolean; wasOpen: boolean }) {
    return { hasFailed: hasFailed && (wasOpen || !isOpen), wasOpen: isOpen }
  }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  render() {
    return this.state.hasFailed ? this.props.failure : this.props.children
  }
}
