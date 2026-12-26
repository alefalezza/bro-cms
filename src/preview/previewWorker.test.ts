import { afterEach, expect, it, vi } from 'vitest'

vi.mock('@astrojs/compiler', () => ({ initialize: async () => undefined, transform: vi.fn() }))
vi.mock('@astrojs/compiler/astro.wasm?url', () => ({ default: '/astro.wasm' }))

afterEach(() => { vi.unstubAllGlobals() })

it('removes access to drafts and other Workers before it renders site code', async () => {
  // Browsers define some of these on the Worker itself and others on its prototypes.
  const scope = Object.assign(Object.create({ indexedDB: {}, caches: {} }), { BroadcastChannel: class {}, Worker: class {}, SharedWorker: class {} }) as object
  vi.stubGlobal('self', scope)
  await import('./previewWorker')

  expect(['indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker'].filter((name) => name in scope)).toEqual([])
  expect(scope).toHaveProperty('onmessage')
})
