import { describe, expect, it } from 'vitest'
import { parseBroConfig } from './broConfig'

const validConfig = '{"version":"1.0.0","websiteName":"Bro","framework":"astro"}'

describe('Bro configuration', () => {
  it('accepts the required fields, extra fields, and the default production branch', () => {
    expect(parseBroConfig(`${validConfig.slice(0, -1)},"theme":"dark"}`)).toEqual({
      version: '1.0.0',
      websiteName: 'Bro',
      framework: 'astro',
      theme: 'dark',
      productionBranch: 'main',
    })
  })

  it.each([
    ['malformed JSON', '{'],
    ['missing version', '{"websiteName":"Bro","framework":"astro"}'],
    ['invalid semantic version', '{"version":"1.0","websiteName":"Bro","framework":"astro"}'],
    ['blank website name', '{"version":"1.0.0","websiteName":" ","framework":"astro"}'],
    ['unsupported framework', '{"version":"1.0.0","websiteName":"Bro","framework":"other"}'],
    ['invalid pages prefix', '{"version":"1.0.0","websiteName":"Bro","framework":"astro","pagesPrefix":"/x"}'],
    ['blank production branch', '{"version":"1.0.0","websiteName":"Bro","framework":"astro","productionBranch":" "}'],
  ])('rejects %s', (_scenario, content) => {
    expect(parseBroConfig(content)).toBeNull()
  })
})
