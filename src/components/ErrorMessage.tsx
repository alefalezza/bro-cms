import { RotateCcw } from 'lucide-react'
import { describeError } from '../cmsError'

export function ErrorMessage({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="error-message" role="alert">
      <p>{describeError(error)}</p>
      {onRetry && <button type="button" className="btn-secondary" onClick={onRetry}><RotateCcw />Riprova</button>}
    </div>
  )
}
