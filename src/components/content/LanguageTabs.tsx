import { Link } from 'react-router-dom'
import { languageLabel } from './contentText'
import { languageQuery, useSiteLanguage } from './useSiteLanguage'

/** Chooses the language that the screen shows. Nothing when the Site has one. */
export function LanguageTabs() {
  const { language, languages } = useSiteLanguage()
  if (!languages) return null
  return (
    <nav className="language-tabs" aria-label="Lingua">
      {[languages.default, ...languages.others].map((code) => (
        // An empty address would keep the current language.
        <Link key={code} to={languageQuery(code, languages) || '?'} replace aria-current={code === language ? 'page' : undefined}>{languageLabel(code)}</Link>
      ))}
    </nav>
  )
}
