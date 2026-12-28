import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { generateSW } from 'workbox-build'

/** Writes the service worker that keeps an offline copy of all the files of Bro and of its guide. */
export async function buildOfflineCopy(directory: string) {
  for (const [file, command] of [['index.html', 'pnpm build'], ['documentation/index.html', 'pnpm guide:build']]) {
    if (!existsSync(join(directory, file))) throw new Error(`${join(directory, file)} is missing: run "${command}" first.`)
  }
  const { count, size, warnings } = await generateSW({
    globDirectory: directory,
    swDest: join(directory, 'sw.js'),
    // Everything, so that a new kind of file cannot be forgotten.
    globPatterns: ['**/*'],
    // GitHub Pages never shows this 404, because it is not at the root. VitePress reads the map only after a publication.
    globIgnores: ['sw.js', 'documentation/404.html', 'documentation/hashmap.json'],
    // Not `bro_`: logout deletes those caches, and this one has no data of the User.
    cacheId: 'bro-app',
    // The Astro compiler of the preview has more than 5 MB.
    maximumFileSizeToCacheInBytes: 8 * 1024 ** 2,
    // Names that contain a hash: Vite writes `name-hash.js`, VitePress `name.hash.js` and `name.hash.lean.js`.
    dontCacheBustURLsMatching: /assets\/.*[-.][\w-]{8}(\.lean)?\.\w+$/,
    inlineWorkboxRuntime: true,
    sourcemap: false,
    cleanupOutdatedCaches: true,
    // The User chooses when to update: see src/pwa/appVersion.ts.
    skipWaiting: false,
    // The window of the first visit also needs the copy, when its files are no longer online.
    clientsClaim: true,
  })
  // Workbox leaves out the files that it cannot include, and only warns.
  if (warnings.length > 0) throw new Error(`The offline copy is not complete:\n${warnings.join('\n')}`)
  return { count, size }
}

if (import.meta.main) {
  const { count, size } = await buildOfflineCopy('dist')
  console.log(`Offline copy: ${count} files, ${(size / 1024 ** 2).toFixed(1)} MB`)
}
