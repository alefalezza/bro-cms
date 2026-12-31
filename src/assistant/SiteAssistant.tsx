import { createAssistant } from 'bro-ai-assistant'
import { AssistantPanel, createConfirmation } from 'bro-ai-assistant/react'
import 'bro-ai-assistant/style.css'
import { useState } from 'react'
import type { AssistantSite } from './assistantSite'
import { createFunctions } from './functions'
import { guide } from './guide'
import { instructions } from './instructions'
import { settings } from './settings'
import { dataDescription, describeSite, findOpenPage } from './siteData'

/** "Esci" alone is the logout of Bro. */
const texts = {
  logOut: 'Esci dall’assistente',
  keyPlaceNote: 'Puoi cancellarla in ogni momento con «Esci dall’assistente». Si cancella anche quando esci da Bro.',
  lockedNote: 'Dopo 5 tentativi sbagliati la chiave viene cancellata. Se hai dimenticato il PIN, premi «Esci dall’assistente» e inserisci di nuovo la chiave.',
}

const pageSuggestions = [
  { label: 'Migliora i testi', question: 'Leggi la pagina aperta e proponimi come migliorare i testi, partendo dal punto più importante.' },
  { label: 'Controlla la pagina', question: 'Controlla la pagina aperta: chiarezza, struttura, accessibilità e motori di ricerca. Dimmi che cosa cambieresti e perché.' },
]
const siteSuggestions = [
  { label: 'Che cosa manca al sito?', question: 'Guarda le pagine e i menu del sito: che cosa manca o andrebbe migliorato?' },
  { label: 'Come pubblico?', question: 'Come faccio a pubblicare le modifiche, e come capisco se è andato tutto bene?' },
]

function createSiteAssistant(site: AssistantSite) {
  const confirmation = createConfirmation()
  const functions = createFunctions(site)
  const assistant = createAssistant({
    settings, instructions, dataDescription, knowledge: guide,
    data: ({ size }) => describeSite(site, size),
    functions: () => functions,
    confirm: confirmation.confirm,
    // A new Page with its sections needs several.
    limits: { steps: 20 },
    onError: (error, source) => console.error(`Assistant, ${source}:`, error),
  })
  return { assistant, confirmation }
}

interface SiteAssistantProps { site: AssistantSite; screen: string; isOpen: boolean; onClose(): void }

/** Stays mounted while the panel is closed, because it holds the conversation about this Site. */
export function SiteAssistant({ site, screen, isOpen, onClose }: SiteAssistantProps) {
  const [{ assistant, confirmation }] = useState(() => createSiteAssistant(site))
  if (!isOpen) return null
  return (
    <AssistantPanel
      assistant={assistant} confirmation={confirmation} texts={texts} onClose={onClose}
      suggestions={findOpenPage(screen, site.read().pages) === undefined ? siteSuggestions : pageSuggestions}
    />
  )
}
