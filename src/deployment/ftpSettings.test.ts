import { describe, expect, it } from 'vitest'
import { findFtpProblems, normalizeFtpSettings, readFtpSettings, writeFtpSettings, type FtpDeployment } from './ftpSettings'

const settings: FtpDeployment = {
  kind: 'ftp', protocol: 'ftps', server: 'ftp.example.com', port: 21, directory: '/public_html/', siteUrl: 'https://www.example.com/',
}
const config = (deployment?: unknown) => JSON.stringify({ version: '1.0.0', theme: 'dark', deployment })

describe('FTP settings', () => {
  it('complete addresses and directories as Users write them', () => {
    const written = { ...settings, server: ' FTP.Example.com ', directory: 'public_html', siteUrl: 'https://www.example.com/demo' }

    expect(normalizeFtpSettings(written)).toEqual({ ...settings, siteUrl: 'https://www.example.com/demo/' })
    expect(normalizeFtpSettings({ ...settings, directory: '' }).directory).toBe('/')
  })

  it.each([
    ['server', 'ftp://ftp.example.com'], ['server', 'example.com/site'], ['server', ''],
    ['port', 0], ['port', 70000], ['port', Number.NaN],
    ['directory', '/a/../b/'], ['directory', '/a\nb/'],
    ['siteUrl', 'www.example.com'], ['siteUrl', 'ftp://example.com/'], ['siteUrl', 'https://example.com/?a=1'], ['siteUrl', ''],
  ])('refuse %s %j', (field, value) => {
    expect(findFtpProblems(normalizeFtpSettings({ ...settings, [field]: value }))).toEqual([field])
  })

  it('are read from the configuration, where missing settings mean GitHub Pages', () => {
    expect(readFtpSettings(config(settings))).toEqual(settings)
    expect(readFtpSettings(config())).toBeNull()
  })

  it.each([['another kind', { ...settings, kind: 'ssh' }], ['a wrong value', { ...settings, server: 'a b' }], ['no object', null]])(
    'are invalid when a developer leaves %s', (_case, deployment) => {
      expect(readFtpSettings(config(deployment))).toBe('invalid')
    },
  )

  it('change without touching other properties', () => {
    const written = writeFtpSettings(config(), settings)
    expect(JSON.parse(written)).toEqual({ version: '1.0.0', theme: 'dark', deployment: settings })
    expect(JSON.parse(writeFtpSettings(written, null))).toEqual({ version: '1.0.0', theme: 'dark' })
  })
})
