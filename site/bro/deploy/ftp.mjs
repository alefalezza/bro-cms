/**
 * Publishes the built site through FTP. Managed by Bro: upgrades replace this file.
 *
 *   node bro/deploy/ftp.mjs settings        prints the address of the site for the build
 *   node bro/deploy/ftp.mjs upload <dir>    uploads the built site
 *
 * The server keeps a list of the files uploaded by Bro. Only those can be deleted, so files that
 * others put in the same directory are safe. The list has two copies, written in turn: an interrupted
 * write leaves the other one complete, and the complete copy with the highest revision is the current one.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { Readable, Writable } from 'node:stream'
import { fileURLToPath } from 'node:url'

export const listNames = ['.bro-deploy.json', '.bro-deploy.2.json']
const attempts = 3
const chunkSize = 64 * 1024

/** Marks in the list for files whose content on the server is not known. Bro may delete only the first ones. */
const pending = { own: '', others: '?' }

/** @typedef {{ protocol: 'ftp' | 'ftps', server: string, port: number, directory: string, siteUrl: string }} Settings */
/**
 * Part of the `basic-ftp` client that the upload uses.
 * @typedef {{
 *   readonly closed: boolean, close(): void, ensureDir(path: string): Promise<unknown>,
 *   uploadFrom(source: Readable, path: string): Promise<unknown>, downloadTo(target: Writable, path: string): Promise<unknown>,
 *   remove(path: string): Promise<unknown>, list(path: string): Promise<{ name: string }[]>, send(command: string): Promise<unknown>,
 * }} FtpClient
 */

/** @returns {Settings} */
export function readSettings(text) {
  const { deployment } = JSON.parse(text)
  if (deployment?.kind !== 'ftp') throw new Error('bro/config.json has no FTP deployment')
  const { protocol, server, port, directory, siteUrl } = deployment
  // Any other value must not fall back to a connection that is not encrypted.
  if (protocol !== 'ftp' && protocol !== 'ftps') throw new Error('The protocol in bro/config.json must be "ftps" or "ftp"')
  if (typeof server !== 'string' || !/^[a-z0-9.-]+$/i.test(server)) throw new Error('The server in bro/config.json must be a host name')
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('The port in bro/config.json must be a number from 1 to 65535')
  if (typeof directory !== 'string' || !/^\/(.*\/)?$/.test(directory) || (directory !== '/' && !isSafePath(directory.slice(1, -1)))) {
    throw new Error('The FTP directory in bro/config.json must start and end with a slash, without ".."')
  }
  if (!URL.canParse(siteUrl)) throw new Error('The Site address in bro/config.json is not valid')
  return deployment
}

/** Address parts that Astro needs, as outputs of a workflow step. */
export function describeSite({ siteUrl }) {
  const { origin, pathname } = new URL(siteUrl)
  return `origin=${origin}\nbase_path=${pathname.replace(/\/$/, '')}`
}

/**
 * Makes the server directory match `files`.
 *
 * @param {FtpClient} client
 * @param {() => Promise<unknown>} connect opens the connection, also after it has been lost
 * @param {string} directory with outer slashes
 * @param {Map<string, Buffer>} files by path relative to the directory
 * @param {{ site?: string, pause?: number, log?: (text: string) => void }} options `site` identifies the repository
 */
export async function synchronize(client, connect, directory, files, { site = '', pause = 5000, log = console.log } = {}) {
  const run = async (operation) => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        if (client.closed) await connect()
        return await operation()
      } catch (error) {
        // The server has refused: it would answer the same again.
        if (error.code >= 500 || attempt === attempts) throw error
        log(`Connection problem, new attempt: ${error.message}`)
        client.close()
        await new Promise((resolve) => { setTimeout(resolve, pause * attempt) })
      }
    }
  }
  const server = { client, run, directory }
  const put = (path, content) => run(() => client.uploadFrom(inChunks(content), directory + path))
  const saveList = async (list) => {
    revision += 1
    copy = 1 - copy
    await put(listNames[copy], Buffer.from(JSON.stringify({ version: 1, site, revision, files: Object.fromEntries(list) })))
  }
  /** Returns false when the server keeps the file. */
  const remove = (path) => run(async () => {
    try {
      await client.remove(directory + path)
    } catch (error) {
      if (!isRefusal(error)) throw error
      // Someone may have deleted it already.
      const parent = parentDirectory(path)
      const names = await createListing(server)(parent)
      // The name may now belong to a file or a directory of the Site.
      if (!names || sameNames(names, path).some((name) => !inUse.has(parent ? `${parent}/${name}` : name))) return false
    }
    log(`Deleted ${path}`)
    return true
  })

  await run(() => client.ensureDir(directory))
  const { files: uploaded, ...latest } = await readList(server, site)
  let { revision, copy } = latest
  const current = new Map([...files].map(([path, content]) => [path, createHash('sha256').update(content).digest('hex')]))
  const inUse = new Set([...current.keys()].flatMap((path) => [path, ...parentDirectories(path)]))
  // A file that was there before Bro, and that Bro may not have replaced yet, is not Bro's to delete.
  const obsolete = [...uploaded.keys()].filter((path) => !current.has(path) && uploaded.get(path) !== pending.others)
  // On servers that ignore letter case, deleting the old name of a file deletes the new one as well.
  const obsoleteNames = new Set(obsolete.map((path) => path.toLowerCase()))
  const changed = [...current.keys()].filter((path) => uploaded.get(path) !== current.get(path) || obsoleteNames.has(path.toLowerCase()))
  log(`Files to upload: ${changed.length}, to delete: ${obsolete.length}, unchanged: ${current.size - changed.length}`)
  if (changed.length + obsolete.length === 0) return

  // Written first, so that a run that stops halfway forgets no file. The files to delete lose their hash too:
  // if they return to the Site after an interruption, they have to be uploaded again.
  const others = await findOthers(server, changed.filter((path) => !uploaded.has(path)), uploaded)
  const mark = (path) => (others.has(path) || uploaded.get(path) === pending.others ? pending.others : pending.own)
  await saveList(new Map([...uploaded, ...obsolete.map((path) => [path, pending.own]), ...changed.map((path) => [path, mark(path)])]))

  // A file cannot take the name of a directory, or the contrary, until the earlier one is gone. On servers that
  // ignore letter case, a name that changes only its case is the same file.
  const isInTheWay = (path) => changed.some((other) => {
    const [first, second] = [path.toLowerCase(), other.toLowerCase()]
    return first === second || first.startsWith(`${second}/`) || second.startsWith(`${first}/`)
  })
  const kept = []
  const removeAll = async (paths) => {
    for (const path of paths) if (!await remove(path)) kept.push(path)
    await removeEmptyDirectories(server, paths)
  }
  await removeAll(obsolete.filter(isInTheWay))

  const directories = new Set()
  // Pages come last, when everything they use is already there.
  const isPage = (path) => path.endsWith('.html')
  for (const path of [...changed.filter((name) => !isPage(name)), ...changed.filter(isPage)]) {
    const parent = parentDirectory(path)
    if (parent && !directories.has(parent)) {
      await run(() => client.ensureDir(directory + parent))
      directories.add(parent)
    }
    await put(path, files.get(path))
    log(`Uploaded ${path}`)
  }

  await removeAll(obsolete.filter((path) => !isInTheWay(path)))
  kept.forEach((path) => log(`::warning title=Bro::The server refused to delete ${path}`))
  // The next deployment tries again to delete what has been kept.
  await saveList(new Map([...current, ...kept.filter((path) => !current.has(path)).map((path) => [path, pending.own])]))
}

/** Small chunks show progress on slow connections: without it, the client gives up. */
function inChunks(content) {
  return Readable.from((function* () {
    for (let start = 0; start < content.length; start += chunkSize) yield content.subarray(start, start + chunkSize)
  })())
}

/** An answer of the server, except the one that closes the connection. */
function isRefusal({ code }) {
  return typeof code === 'number' && code >= 400 && code !== 421
}

/** Files uploaded earlier, with their hashes, and the copy of the list that tells them. */
async function readList(server, site) {
  const names = await createListing(server)('')
  const texts = []
  for (const name of listNames) texts.push(await readText(server, name, names))
  const lists = texts.map(parseList)
  const latest = lists.filter(Boolean).sort((first, second) => second.revision - first.revision)[0]
  if (latest) {
    if (latest.site && site && latest.site !== site) {
      throw new Error(`${server.directory} already holds a site that another repository publishes. Choose another directory, or delete ${listNames.join(' and ')} there if that site is no longer needed.`)
    }
    return { ...latest, copy: lists.indexOf(latest) }
  }
  // Without a second copy, an incomplete one means that the first upload stopped before sending any file.
  if (texts.includes(null)) return { files: new Map(), revision: 0, copy: 1 }
  throw damaged(`${server.directory}${listNames[0]}`)
}

/** Null when the file is missing. */
async function readText({ client, run, directory }, name, names) {
  const text = await run(async () => {
    const chunks = []
    try {
      await client.downloadTo(new Writable({ write(chunk, _encoding, done) { chunks.push(chunk); done() } }), directory + name)
    } catch (error) {
      if (isRefusal(error)) return null
      throw error
    }
    return Buffer.concat(chunks).toString()
  })
  // Servers give the same answer for a missing file and for one that cannot be read.
  if (text === null && names?.has(name)) throw new Error(`${directory}${name} on the server cannot be read. Check its permissions.`)
  return text
}

/** Null when the list is missing or incomplete. */
function parseList(text) {
  let list
  try {
    list = JSON.parse(text)
  } catch {
    return null
  }
  if (list === null) return null
  const entries = Object.entries(list.files ?? {})
  if (!Number.isInteger(list.revision) || !entries.every(([name, hash]) => isSafePath(name) && typeof hash === 'string')) throw damaged(listNames[0])
  return { site: list.site, revision: list.revision, files: new Map(entries) }
}

function damaged(path) {
  return new Error(`${path} on the server is damaged. Delete ${listNames.join(' and ')} to upload the whole site again: Bro will then no longer delete the files uploaded so far.`)
}

/** Reads each directory once. Gives its names, or null when the server does not tell. */
function createListing({ client, run, directory }) {
  const known = new Map()
  const isMissing = (names, path) => names !== null && sameNames(names, path).length === 0
  const read = async (path) => {
    // Not every server answers with an error for a missing directory, so look for it from above.
    if (path !== '' && isMissing(await list(parentDirectory(path)), path)) return new Set()
    return run(async () => {
      try {
        return new Set((await client.list(directory + path)).map(({ name }) => name))
      } catch (error) {
        if (isRefusal(error)) return null
        throw error
      }
    })
  }
  const list = (path) => {
    if (!known.has(path)) known.set(path, read(path))
    return known.get(path)
  }
  return list
}

/** New paths whose name is already used on the server by a file that Bro did not upload. When in doubt, it is included. */
async function findOthers(server, paths, uploaded) {
  const own = new Set([...uploaded].filter(([, hash]) => hash !== pending.others).map(([path]) => path.toLowerCase()))
  const list = createListing(server)
  const found = new Set()
  for (const path of paths) {
    const names = await list(parentDirectory(path))
    const isTaken = !names || sameNames(names, path).length > 0
    // Another file of Bro may have this name in a different letter case, unless both names are there.
    if (isTaken && (!own.has(path.toLowerCase()) || names?.has(baseName(path)))) found.add(path)
  }
  return found
}

/** Refuses paths that could lead outside the directory of the site. */
function isSafePath(path) {
  return !/[\u0000-\u001f\\]/.test(path) && path.split('/').every((part) => part !== '' && part !== '.' && part !== '..')
}

/** Removes the directories that held `paths` if nothing is left in them, from the deepest one. */
async function removeEmptyDirectories({ client, run, directory }, paths) {
  const candidates = new Set(paths.flatMap(parentDirectories))
  for (const path of [...candidates].sort((first, second) => second.length - first.length)) {
    await run(async () => {
      try {
        if ((await client.list(directory + path)).some(({ name }) => name !== '.' && name !== '..')) return
        // The server refuses if it holds files that the listing does not show.
        await client.send(`RMD ${directory}${path}`)
      } catch (error) {
        // An empty directory left behind is harmless.
        if (!isRefusal(error)) throw error
      }
    })
  }
}

/** Every directory above a file, from the highest one. */
function parentDirectories(path) {
  const parts = path.split('/').slice(0, -1)
  return parts.map((_part, index) => parts.slice(0, index + 1).join('/'))
}

/** Names of a directory that a server ignoring letter case takes for the one of `path`. */
function sameNames(names, path) {
  return [...names].filter((name) => name.toLowerCase() === baseName(path).toLowerCase())
}

function baseName(path) {
  return path.slice(path.lastIndexOf('/') + 1)
}

function parentDirectory(path) {
  return path.slice(0, Math.max(0, path.lastIndexOf('/')))
}

/** Explains the most common failures to whoever filled the settings. */
export function explain(error, { server, directory }) {
  if (error.code === 530) return `${server} refused the username or the password.`
  if (error.code === 'ENOTFOUND') return `The server ${server} does not exist. Check its name.`
  if (error.code === 'ERR_TLS_CERT_ALTNAME_INVALID') return `The certificate of ${server} belongs to another name: use that name as server. ${error.message}`
  if (/certificate/i.test(error.message)) return `The certificate of ${server} is not valid, so the connection is not secure. ${error.message}`
  if (error.code === 550 || error.code === 553) return `${server} refused to write in ${directory}. Check the directory and its permissions. ${error.message}`
  return error.message
}

function readFiles(root) {
  return new Map(readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => {
    const path = join(entry.parentPath, entry.name)
    return [path.slice(resolve(root).length + 1).replaceAll('\\', '/'), readFileSync(path)]
  }))
}

async function main([command, root]) {
  const settings = readSettings(readFileSync('bro/config.json', 'utf8'))
  if (command === 'settings') return console.log(describeSite(settings))
  const { BRO_FTP_USERNAME: user, BRO_FTP_PASSWORD: password, BRO_FTP_SERVER: owner, BRO_FTP_LIBRARY: library } = process.env
  if (!user || !password) throw new Error('The secrets BRO_FTP_USERNAME and BRO_FTP_PASSWORD are missing.')
  // Bro saves the credentials together with the server they belong to.
  if (owner && owner !== settings.server) {
    throw new Error(`The saved credentials belong to another server, not to ${settings.server}. Save the destination again in Bro with its credentials or, if you entered them on GitHub, delete the secret BRO_FTP_SERVER.`)
  }
  const files = readFiles(resolve(root))
  if (files.size === 0) throw new Error(`${root} is empty: nothing has been uploaded.`)

  const { Client } = createRequire(`${library}/`)('basic-ftp')
  const client = new Client(60_000)
  const { protocol, server: host, port } = settings
  try {
    await synchronize(client, () => client.access({ host, port, user, password, secure: protocol === 'ftps' }), settings.directory, files, { site: process.env.GITHUB_REPOSITORY_ID })
  } catch (error) {
    throw new Error(explain(error, settings), { cause: error })
  } finally {
    client.close()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    // Standard output can be the file with the outputs of the step.
    console.error(`::error title=Bro::${error.message.replace(/\s+/g, ' ')}`)
    process.exitCode = 1
  })
}
