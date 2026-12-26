import type { IncompatibilityReason } from '../repositories/repositorySelection'

export const incompatibilityReasons: Record<IncompatibilityReason, string> = {
  'read-only': 'È archiviato oppure non hai il permesso di modificarlo.',
  'invalid-config': 'Il file bro/config.json non è valido.',
  'not-astro': 'Contiene file ma non è un progetto Astro.',
}
