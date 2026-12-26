/**
 * Git hashes of the adapter files that Bro has released, from the oldest to the current one.
 * Whenever one of these files changes, add its new hash at the end and keep the others:
 * they tell an earlier version, which can be updated, from one that a developer changed.
 */
export const adapterVersions: Record<string, string[]> = {
  'bro/astro/content.ts': ['d23f5d7640f9997a7dbc05125558aad6a3029855', 'a020fb2a634cd801cd7bb36bb3863f1778cd2ebf'],
  'bro/astro/contract.ts': ['6e5f9ab7b5a2f56f40dcc9c65187097486800620', 'e7677ab1f0dfa94c9ba29fcf980c630938a54e8c'],
}

export interface AdapterUpdate {
  path: string
  /** The installed file is not a version released by Bro. */
  isCustom: boolean
}

/** Installed adapter files that differ from the current version. `blobs` has the Git hash of each file. */
export function findAdapterUpdates(blobs: Record<string, string>): AdapterUpdate[] {
  return Object.entries(adapterVersions)
    .filter(([path, versions]) => blobs[path] !== versions.at(-1))
    .map(([path, versions]) => ({ path, isCustom: blobs[path] !== undefined && !versions.includes(blobs[path]) }))
}
