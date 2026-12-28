import type { ReactNode } from 'react'
import { Unlink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useContent } from './contentContext'

interface TranslationConflictsProps { conflicts: string[][]; onUnlink(slug: string): void; children: ReactNode }

/** Pages that are translations of each other in the same language, with a way to unlink each one. */
export function TranslationConflicts({ conflicts, onUnlink, children }: TranslationConflictsProps) {
  const { view, baseUrl, isLocked } = useContent()
  return (
    <div className="notice">
      <p>{children}</p>
      {conflicts.map((slugs) => <ul className="site-list" key={slugs.join(' ')}>
        {slugs.map((slug) => {
          const { title, address } = view.pages.find((page) => page.slug === slug) ?? { title: slug, address: '' }
          return (
            <li className="site-item" key={slug}>
              <span className="site-name"><Link to={`${baseUrl}/pages/${slug}`}>{title || slug}</Link><span className="secondary">{address}</span></span>
              <button type="button" className="btn-secondary" disabled={isLocked} aria-label={`Scollega: ${title || slug} (${address})`} onClick={() => onUnlink(slug)}><Unlink />Scollega</button>
            </li>
          )
        })}
      </ul>)}
    </div>
  )
}
