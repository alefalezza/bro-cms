import { vi } from 'vitest'
import { settings } from '../assistant/settings'

export interface Reply { text?: string; calls?: { name: string; input: object }[] }
interface ChatRequest { messages: { role: string; content: unknown }[]; tools?: { function: { name: string } }[] }

/** A model on the User's computer, which gives the replies of the scenario in order. */
export function simulateModel(replies: Reply[]) {
  const requests: ChatRequest[] = []
  const chunk = (delta: object, finish_reason: string | null = null) => ({ id: 'c', object: 'chat.completion.chunk', created: 1, model: 'm', choices: [{ index: 0, delta, finish_reason }] })
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input)
    if (!url.startsWith('http://localhost:11434/')) throw new Error(`Unexpected request: ${url}`)
    if (url.endsWith('/models')) return Response.json({ data: [{ id: 'model' }] })
    requests.push(JSON.parse(String(init?.body)))
    const { text, calls = [] } = replies.shift() ?? { text: 'Fine.' }
    const events = [
      ...(text ? [chunk({ role: 'assistant', content: text })] : []),
      ...(calls.length > 0 ? [chunk({ tool_calls: calls.map(({ name, input: values }, index) => ({ index, id: `${requests.length}-${index}`, type: 'function', function: { name, arguments: JSON.stringify(values) } })) })] : []),
      chunk({}, calls.length > 0 ? 'tool_calls' : 'stop'),
      { ...chunk({}), choices: [], usage: { prompt_tokens: 1_000_000, completion_tokens: 1, total_tokens: 1_000_001 } },
    ]
    return new Response(`${events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('')}data: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream' } })
  }))
  return { requests }
}

/** Connects the assistant as the User does in its panel. */
export async function connectModel(key?: string) {
  await settings.configure(await settings.check({ providerId: 'local', address: 'http://localhost:11434', key }), { model: 'model', keep: 'memory' })
}
