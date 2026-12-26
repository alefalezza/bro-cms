import { Buffer } from 'node:buffer'
import type { Readable, Writable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { describeSite, explain, listNames, readSettings, synchronize, type FtpClient } from '../../site/bro/deploy/ftp.mjs'

const list = `/www/${listNames[0]}`
const isList = (path: string) => listNames.some((name) => path === `/www/${name}`)

/** FTP server in memory, with the answers of a real one. `refusal` makes one operation on a path fail. */
function createServer(initial: Record<string, string> = {}, { ignoresCase = false } = {}) {
  const key = (path: string) => (ignoresCase ? path.toLowerCase() : path)
  const files = new Map(Object.entries(initial).map(([path, content]) => [key(path), content]))
  const directories = new Set<string>()
  const uploads: string[] = []
  const state = { refusal: null as { command: string; path: string; error: Error; once?: boolean } | null, closed: true, connections: 0 }
  const refuse = (code: number, message: string) => Object.assign(new Error(`${code} ${message}`), { code })
  const check = (command: string, path: string) => {
    const { refusal } = state
    if (refusal?.command !== command || refusal.path !== path) return
    if (refusal.once) state.refusal = null
    throw refusal.error
  }
  const names = (path: string) => {
    const parent = path.endsWith('/') ? path : `${path}/`
    return [...new Set([...files.keys(), ...directories].filter((entry) => entry.startsWith(parent)).map((entry) => entry.slice(parent.length).split('/')[0]))]
  }
  const client: FtpClient = {
    get closed() { return state.closed },
    close() { state.closed = true },
    async ensureDir(path) { if (path !== '/www/') directories.add(path) },
    async uploadFrom(source, path) {
      const chunks: Buffer[] = []
      for await (const chunk of source as Readable) chunks.push(chunk)
      // A refused upload has already emptied the file.
      files.set(key(path), '')
      check('STOR', path)
      files.set(key(path), Buffer.concat(chunks).toString())
      uploads.push(path)
    },
    async downloadTo(target, path) {
      check('RETR', path)
      const text = files.get(key(path))
      if (text === undefined) throw refuse(550, 'No such file')
      ;(target as Writable).write(Buffer.from(text))
    },
    async remove(path) {
      check('DELE', path)
      if (!files.delete(key(path))) throw refuse(550, 'No such file')
    },
    async list(path) {
      check('LIST', path)
      return names(path).map((name) => ({ name }))
    },
    async send(command) {
      const path = command.slice('RMD '.length)
      if (names(path).length > 0) throw refuse(550, 'Directory not empty')
      directories.delete(path)
    },
  }
  const connect = async () => { state.closed = false; state.connections += 1 }
  const upload = (content: Record<string, string>, site = '1') => synchronize(
    client, connect, '/www/', new Map(Object.entries(content).map(([path, text]) => [path, Buffer.from(text)])), { site, pause: 0, log: () => undefined },
  )
  const paths = () => [...files.keys()].filter((path) => !isList(path)).sort()
  return { files, directories, uploads, state, upload, paths, refuse }
}

describe('FTP upload', () => {
  it('sends pages after the files they use', async () => {
    const { upload, uploads } = createServer()
    await upload({ 'index.html': 'a', 'style.css': 'b' })

    expect(uploads.filter((path) => !isList(path))).toEqual(['/www/style.css', '/www/index.html'])
  })

  it('sends only changes and deletes only files that Bro uploaded', async () => {
    const { upload, uploads, paths, directories } = createServer({ '/www/blog/other.html': 'mine' })
    await upload({ 'index.html': 'a', 'blog/old.html': 'b', 'empty/old.html': 'b', 'same.css': 'c' })
    uploads.length = 0
    await upload({ 'index.html': 'new', 'same.css': 'c' })

    expect(uploads).not.toContain('/www/same.css')
    expect(paths()).toEqual(['/www/blog/other.html', '/www/index.html', '/www/same.css'])
    expect([...directories]).toEqual(['/www/blog'])
  })

  it('still knows every uploaded file after an interruption', async () => {
    const { upload, state, paths, refuse } = createServer()
    await upload({ 'index.html': 'a', 'old.html': 'b' })
    state.refusal = { command: 'STOR', path: '/www/second.html', error: refuse(552, 'Quota exceeded'), once: true }
    await expect(upload({ 'index.html': 'a', 'first.html': 'c', 'second.html': 'd' })).rejects.toThrow('Quota')
    await upload({ 'index.html': 'a' })

    expect(paths()).toEqual(['/www/index.html'])
  })

  it('does not delete a file of others that an interrupted upload had not replaced', async () => {
    const { upload, state, files, refuse } = createServer({ '/www/contatti.html': 'mine' })
    state.refusal = { command: 'STOR', path: '/www/a.css', error: refuse(552, 'Quota exceeded'), once: true }
    await expect(upload({ 'a.css': 'a', 'contatti.html': 'b' })).rejects.toThrow('Quota')
    await upload({ 'a.css': 'a' })

    expect(files.get('/www/contatti.html')).toBe('mine')
  })

  it('continues after an interruption while the list is written', async () => {
    const { upload, state, paths, refuse } = createServer()
    await upload({ 'index.html': 'a', 'old.html': 'b' })
    state.refusal = { command: 'STOR', path: list, error: refuse(552, 'Quota exceeded'), once: true }
    await expect(upload({ 'index.html': 'new' })).rejects.toThrow('Quota')
    await upload({ 'index.html': 'new' })

    expect(paths()).toEqual(['/www/index.html'])
  })

  it('uploads again a file that returns after an interruption that followed its deletion', async () => {
    const { upload, state, paths, refuse } = createServer()
    await upload({ 'index.html': 'a', 'back.html': 'b' })
    // The deletion is complete, but the final list is not.
    state.refusal = { command: 'STOR', path: `/www/${listNames[1]}`, error: refuse(552, 'Quota exceeded'), once: true }
    await expect(upload({ 'index.html': 'a' })).rejects.toThrow('Quota')
    await upload({ 'index.html': 'a', 'back.html': 'b' })

    expect(paths()).toEqual(['/www/back.html', '/www/index.html'])
  })

  it('stops when another repository publishes in the same directory', async () => {
    const { upload, paths } = createServer()
    await upload({ 'index.html': 'a', 'first.html': 'b' }, '1')

    await expect(upload({ 'index.html': 'c' }, '2')).rejects.toThrow('another repository')
    expect(paths()).toEqual(['/www/first.html', '/www/index.html'])
  })

  it('keeps a file whose name changes only its case on a server that ignores it', async () => {
    const { upload, paths } = createServer({}, { ignoresCase: true })
    await upload({ 'img/Foto.png': 'a' })
    await upload({ 'img/foto.png': 'a' })

    expect(paths()).toEqual(['/www/img/foto.png'])
  })

  it('never loses that file when the server had refused to delete its old name', async () => {
    const { upload, state, files, refuse } = createServer({}, { ignoresCase: true })
    await upload({ 'Foto.png': 'a' })
    state.refusal = { command: 'DELE', path: '/www/Foto.png', error: refuse(550, 'File in use'), once: true }
    await upload({ 'foto.png': 'a' })
    await upload({ 'foto.png': 'a' })

    expect(files.get('/www/foto.png')).toBe('a')
  })

  it('tries again later to delete a file that the server keeps', async () => {
    const { upload, state, paths, refuse } = createServer()
    await upload({ 'index.html': 'a', 'old.html': 'b' })
    state.refusal = { command: 'DELE', path: '/www/old.html', error: refuse(550, 'Permission denied') }
    await upload({ 'index.html': 'a' })
    expect(paths()).toContain('/www/old.html')

    state.refusal = null
    await upload({ 'index.html': 'a' })
    expect(paths()).toEqual(['/www/index.html'])
  })

  it('completes when a directory to clean up has disappeared', async () => {
    const { upload, state, files, directories, refuse } = createServer()
    await upload({ 'index.html': 'a', 'blog/old.html': 'b' })
    files.delete('/www/blog/old.html')
    directories.delete('/www/blog')
    state.refusal = { command: 'LIST', path: '/www/blog', error: refuse(450, 'No such directory') }
    await upload({ 'index.html': 'a' })

    const lists = listNames.map((name) => JSON.parse(files.get(`/www/${name}`)!)).sort((first, second) => second.revision - first.revision)
    expect(lists[0].files).not.toHaveProperty('blog/old.html')
  })

  it('connects again when the server closes the connection', async () => {
    const { upload, state, paths } = createServer()
    state.refusal = { command: 'STOR', path: '/www/index.html', error: new Error('Connection closed'), once: true }
    await upload({ 'index.html': 'a' })

    expect(state.connections).toBe(2)
    expect(paths()).toEqual(['/www/index.html'])
  })

  it.each([['damaged', '{'], ['naming files outside the directory', '{"revision":1,"files":{"../../x":"1"}}']])(
    'changes nothing when the list on the server is %s', async (_case, text) => {
      const { upload, uploads } = createServer({ [list]: text, [`/www/${listNames[1]}`]: '{' })

      await expect(upload({ 'index.html': 'a' })).rejects.toThrow('is damaged')
      expect(uploads).toEqual([])
    },
  )

  it('changes nothing when the list on the server cannot be read', async () => {
    const { upload, uploads, state, refuse } = createServer({ [list]: '{"files":{}}' })
    state.refusal = { command: 'RETR', path: list, error: refuse(550, 'Permission denied') }

    await expect(upload({ 'index.html': 'a' })).rejects.toThrow('cannot be read')
    expect(uploads).toEqual([])
  })

  it('gives the build the two parts of the Site address', () => {
    expect(describeSite({ siteUrl: 'https://example.com/demo/' })).toBe('origin=https://example.com\nbase_path=/demo')
    expect(describeSite({ siteUrl: 'https://example.com/' })).toBe('origin=https://example.com\nbase_path=')
  })

  it('stops when the configuration has no FTP settings', () => {
    expect(() => readSettings('{"version":"1.0.0"}')).toThrow('no FTP deployment')
  })

  it.each([['protocol', 'FTPS'], ['server', undefined], ['port', '21'], ['directory', '/a/../b/'], ['siteUrl', 'x']])(
    'does not connect with a wrong %s', (field, value) => {
      const settings = { kind: 'ftp', protocol: 'ftps', server: 'ftp.example.com', port: 21, directory: '/www/', siteUrl: 'https://example.com/' }
      expect(readSettings(JSON.stringify({ deployment: settings }))).toEqual(settings)
      expect(() => readSettings(JSON.stringify({ deployment: { ...settings, [field]: value } }))).toThrow('bro/config.json')
    },
  )

  it('explains refused credentials without naming them', () => {
    const { refuse } = createServer()
    expect(explain(refuse(530, 'Login incorrect'), { server: 'ftp.example.com', directory: '/' })).toBe('ftp.example.com refused the username or the password.')
  })
})
