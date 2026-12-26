export interface FtpDeployment {
  kind: 'ftp'
  /** `ftps` encrypts the connection; `ftp` sends the password in clear text. */
  protocol: 'ftps' | 'ftp'
  server: string
  port: number
  /** Absolute directory on the server, with a final slash. */
  directory: string
  /** Public address of the Site. A path means that the Site is not at the root of the domain. */
  siteUrl: string
}

export type FtpField = 'server' | 'port' | 'directory' | 'siteUrl'

const hostName = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/

/** Adds the slashes that the User may have left out. */
export function normalizeFtpSettings(settings: FtpDeployment): FtpDeployment {
  const siteUrl = settings.siteUrl.trim()
  return {
    ...settings, server: settings.server.trim().toLowerCase(), directory: `/${settings.directory.trim()}/`.replace(/\/{2,}/g, '/'),
    siteUrl: URL.canParse(siteUrl) && !/[?#]/.test(siteUrl) ? new URL(siteUrl).href.replace(/\/*$/, '/') : siteUrl,
  }
}

/** Fields of normalized settings that cannot work. */
export function findFtpProblems({ server, port, directory, siteUrl }: FtpDeployment): FtpField[] {
  return [
    ...(hostName.test(server) ? [] : ['server' as const]),
    ...(Number.isInteger(port) && port >= 1 && port <= 65535 ? [] : ['port' as const]),
    ...(isDirectory(directory) ? [] : ['directory' as const]),
    ...(isSiteUrl(siteUrl) ? [] : ['siteUrl' as const]),
  ]
}

/** Destination in the text of `bro/config.json`: null for GitHub Pages, `invalid` when a developer broke the settings. */
export function readFtpSettings(config: string): FtpDeployment | null | 'invalid' {
  const { deployment } = JSON.parse(config) as { deployment?: unknown }
  if (deployment === undefined) return null
  return isFtpDeployment(deployment) && findFtpProblems(deployment).length === 0 ? deployment : 'invalid'
}

/** Replaces only the destination. */
export function writeFtpSettings(config: string, settings: FtpDeployment | null): string {
  const { deployment: _previous, ...others } = JSON.parse(config)
  return `${JSON.stringify({ ...others, ...(settings && { deployment: settings }) }, null, 2)}\n`
}

function isFtpDeployment(value: unknown): value is FtpDeployment {
  const { kind, protocol, server, port, directory, siteUrl } = (value ?? {}) as Record<string, unknown>
  return kind === 'ftp' && (protocol === 'ftps' || protocol === 'ftp') && typeof port === 'number'
    && [server, directory, siteUrl].every((text) => typeof text === 'string')
}

function isDirectory(directory: string): boolean {
  // eslint-disable-next-line no-control-regex
  return /^\/(?:.*\/)?$/.test(directory) && !/[\u0000-\u001f\\]|\/\.{1,2}\//.test(directory)
}

function isSiteUrl(address: string): boolean {
  if (!URL.canParse(address) || !address.endsWith('/')) return false
  const { protocol, search, hash, username, password } = new URL(address)
  return /^https?:$/.test(protocol) && !search && !hash && !username && !password
}
