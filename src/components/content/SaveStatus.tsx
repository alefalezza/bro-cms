import { LoaderMark } from '../Loader'
import { useContent } from './contentContext'

/** States where the edits of a file are, without claiming a save that has not happened. */
export function SaveStatus({ path }: { path: string }) {
  const { unsaved, isLocked } = useContent()
  const edit = unsaved[path]
  return (
    <span className="secondary" role="status">
      {isLocked ? <><LoaderMark />Attendi...</> : !edit ? 'Le modifiche sono salvate in questo browser' : edit.pending > 0 ? 'Salvataggio...' : 'Modifiche non salvate'}
    </span>
  )
}
