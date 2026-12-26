/** Identifier that Git gives to a file with this content. */
export async function gitBlobId(content: Uint8Array | string): Promise<string> {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content
  const header = new TextEncoder().encode(`blob ${bytes.length}\0`)
  const digest = await crypto.subtle.digest('SHA-1', new Uint8Array([...header, ...bytes]))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
