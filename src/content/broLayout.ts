import { siteFile } from '../activation/siteFiles'
import { gitBlobId } from '../repositories/gitBlob'
import { layoutVersions } from './adapterVersions'

/** Layout of every Bro Page. It belongs to the site: Bro replaces it only while nobody has changed it. */
export const layoutPath = 'src/layouts/BroPage.astro'

export interface BroLayout {
  /** `outdated` when Bro can replace it with one that supports languages; `custom` when a developer must change it. */
  state: 'ready' | 'outdated' | 'custom'
  /** Content of the version to install; null unless the layout is outdated. */
  update: string | null
  /** The page comes from a layout of the project, so its head is not Bro's. */
  isWrapped: boolean
}

const placeholder = "'__SITE_LAYOUT__'"
/** The only part of an installed layout that depends on the site. */
const siteLayoutImport = /(?<=^import SiteLayout from )"(?:[^"\\\n]|\\.)*"(?=$)/m

export async function describeLayout(text: string | null): Promise<BroLayout> {
  if (text !== null) {
    const specifier = siteLayoutImport.exec(text)?.[0]
    // Functions keep characters such as `$` in the file name literal.
    const isWrapped = specifier !== undefined
    const id = await gitBlobId(specifier ? text.replace(siteLayoutImport, () => placeholder) : text)
    const [source, versions] = Object.entries(layoutVersions).find(([, released]) => released.includes(id)) ?? []
    if (source && versions) {
      if (id === versions.at(-1)) return { state: 'ready', update: null, isWrapped }
      const current = siteFile(source)
      return { state: 'outdated', update: specifier ? current.replace(placeholder, () => specifier) : current, isWrapped }
    }
    // A developer has already added what languages need.
    if (/<BroLanguages\b/.test(text)) return { state: 'ready', update: null, isWrapped }
  }
  return { state: 'custom', update: null, isWrapped: false }
}
