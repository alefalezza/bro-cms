import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { buildOfflineCopy } from './build'

// Workbox takes a few seconds on a busy computer.
vi.setConfig({ testTimeout: 30_000 })

let directory: string
const write = (file: string, content: string | Uint8Array = file) => {
  mkdirSync(dirname(join(directory, file)), { recursive: true })
  writeFileSync(join(directory, file), content)
}
const serviceWorker = () => readFileSync(join(directory, 'sw.js'), 'utf8')

beforeEach(() => { directory = mkdtempSync(join(tmpdir(), 'bro-offline-')); write('index.html') })
afterEach(() => rmSync(directory, { recursive: true }))

it('lists every file, and gives a revision to those without a hash in their name', async () => {
  const hashed = ['assets/index-AbCd1234.js', 'documentation/assets/04-pagine.md.Ab_d-234.lean.js']
  const others = ['documentation/index.html', 'documentation/plan.pdf', 'icons/icon.svg', 'index.html']
  ;[...hashed, ...others].forEach((file) => write(file))
  await buildOfflineCopy(directory)

  const files = [...serviceWorker().matchAll(/\{url:"([^"]+)",revision:(null|"\w+")\}/g)].map(([, url, revision]) => ({ url, isHashed: revision === 'null' }))
  // Without a revision, a changed file with the same name would never reach the browsers.
  expect(files.filter(({ isHashed }) => isHashed).map(({ url }) => url).sort()).toEqual(hashed)
  expect(files.filter(({ isHashed }) => !isHashed).map(({ url }) => url).sort()).toEqual(others)
})

it('waits for the consent of the User, and serves also the window of the first visit', async () => {
  write('documentation/index.html')
  await buildOfflineCopy(directory)

  expect(serviceWorker()).toContain('SKIP_WAITING')
  expect(serviceWorker()).toContain('clients.claim()')
})

it('says which build is missing when there is no guide', async () => {
  await expect(buildOfflineCopy(directory)).rejects.toThrow('pnpm guide:build')
})

it('names a file that is too large to be included', async () => {
  write('documentation/index.html')
  write('assets/huge-AbCd1234.wasm', new Uint8Array(9 * 1024 ** 2))

  await expect(buildOfflineCopy(directory)).rejects.toThrow('huge-AbCd1234.wasm')
})
