/// <reference lib="webworker" />

import * as compiler from '@astrojs/compiler'
import wasmURL from '@astrojs/compiler/astro.wasm?url'
import { PageRenderer, type PreviewRequest, type RenderedPage } from './pageRenderer'

/** `isFatal` means that this Worker cannot render any page. */
export type PreviewResponse = { id: number; page: RenderedPage } | { id: number; error: string; isFatal: boolean }

const renderer = new PageRenderer()
// The types describe the Node version of the package, which needs no initialization.
const ready = (compiler as unknown as { initialize(options: { wasmURL: string }): Promise<void> }).initialize({ wasmURL })
// A failure is reported to the first request.
ready.catch(() => undefined)

/**
 * Components are code written by others. This Worker never receives the GitHub token, but it has
 * the same origin as Bro: without these functions, components cannot reach the drafts stored in
 * the browser, nor start another Worker that still has them.
 */
for (const name of ['indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker']) {
  for (let owner: object | null = self; owner; owner = Object.getPrototypeOf(owner)) Reflect.deleteProperty(owner, name)
}

self.onmessage = async ({ data }: MessageEvent<PreviewRequest & { id: number }>) => {
  let response: PreviewResponse
  let isReady = false
  try {
    await ready
    isReady = true
    response = { id: data.id, page: await renderer.render(data) }
  } catch (error) {
    response = { id: data.id, error: error instanceof Error ? error.message : String(error), isFatal: !isReady }
  }
  self.postMessage(response)
}
