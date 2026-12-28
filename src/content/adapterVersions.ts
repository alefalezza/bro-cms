/**
 * Git hashes of the files that Bro has released, from the oldest to the current one.
 * Whenever one of these files changes, add its new hash at the end and keep the others:
 * they tell an earlier version, which can be updated, from one that a developer changed.
 */
export const adapterVersions = {
  'bro/astro/content.ts': ['d23f5d7640f9997a7dbc05125558aad6a3029855', 'a020fb2a634cd801cd7bb36bb3863f1778cd2ebf', '95e95bce6187099c61fa2db3974ce426f477880b'],
  'bro/astro/contract.ts': ['6e5f9ab7b5a2f56f40dcc9c65187097486800620', 'e7677ab1f0dfa94c9ba29fcf980c630938a54e8c', '9c8b11a0fdcb5240ec686f6f52180b3b402b56ad'],
  'bro/astro/languages.ts': ['707f40b7e118a20527e2e79ec5c3b090e2dba916'],
  'bro/astro/BroMenu.astro': ['3eafa10b4fe24f9c56e5fe0f6f8af71ac0185335', '86bb27ee635f69d4c36877e89b935566a67b73d9'],
  'bro/astro/BroLanguages.astro': ['a9b45741ca949240659df62b4c121c849ca62e98'],
  'bro/astro/BroAlternates.astro': ['be17e882d404f1ede72a3e118cda29b3b7a607d8'],
}

/** The same for the layouts of Bro Pages, by their path under `site/`. */
export const layoutVersions = {
  'new/layout.astro': ['31c425ff9b0118dfe80ff713b8ac75498a9d8257', '01a0893d50063f4c11c06e6eb0fc5aa3d1b20f97'],
  'src/layouts/plain.astro': ['ebd397fc0e5f31dab577ca20fb6150690cbe0397', 'a4e276d6455b5dd9c1bfdb6259b160eb05180f0b'],
  'src/layouts/wrapped.astro': ['97feb24579b54528b5ee3b085e9b66187e574f21', '97cda41495cb8713842f106b0291a24269d84fb4'],
}

type AdapterFile = keyof typeof adapterVersions
/** What the content of a site can use, and an earlier adapter may not support. */
export type AdapterFeature = 'subpages' | 'languages'

/** First version, by position in `adapterVersions`, that supports each feature. */
const requiredVersions: Record<AdapterFeature, Partial<Record<AdapterFile, number>>> = {
  subpages: { 'bro/astro/content.ts': 1, 'bro/astro/contract.ts': 1 },
  languages: {
    'bro/astro/content.ts': 2, 'bro/astro/contract.ts': 2, 'bro/astro/languages.ts': 0, 'bro/astro/BroMenu.astro': 1,
    'bro/astro/BroLanguages.astro': 0, 'bro/astro/BroAlternates.astro': 0,
  },
}

export interface AdapterUpdate {
  path: string
  /** The installed file is not a version released by Bro. */
  isCustom: boolean
}

/**
 * Files to replace or add so that the adapter supports a feature; none when the installed ones already do.
 * `blobs` has the Git hash of each file. `isInUse` means that the site already publishes content with that feature:
 * files changed by a developer are then expected to support it.
 */
export function findAdapterUpdates(blobs: Record<string, string>, feature: AdapterFeature, isInUse: boolean): AdapterUpdate[] {
  const required = requiredVersions[feature]
  const isCustom = (path: AdapterFile) => blobs[path] !== undefined && !adapterVersions[path].includes(blobs[path])
  // A missing file has position -1.
  const isOutdated = (path: AdapterFile) => !isCustom(path) && adapterVersions[path].indexOf(blobs[path]) < (required[path] ?? 0)
  const isKept = (path: AdapterFile) => isCustom(path) && isInUse && !isOutdated('bro/astro/content.ts')

  const named = Object.keys(required) as AdapterFile[]
  if (!named.some((path) => isOutdated(path) || (isCustom(path) && !isKept(path)))) return []
  // The current contract imports the language rules, whatever the feature.
  const files = [...new Set<AdapterFile>([...named, 'bro/astro/languages.ts'])]
    // Every other file needs what only the current `content.ts` exports.
    .filter((path) => !isKept('bro/astro/content.ts') || path === 'bro/astro/contract.ts' || path === 'bro/astro/languages.ts')
  return files.filter((path) => !isKept(path) && blobs[path] !== adapterVersions[path].at(-1))
    .map((path) => ({ path, isCustom: isCustom(path) }))
}
