export interface BroConfig {
  version: string
  websiteName: string
  framework: 'astro'
  productionBranch: string
  /** First URL segment of every Bro Page. */
  pagesPrefix?: string
  [key: string]: unknown
}

const semanticVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

export function parseBroConfig(content: string): BroConfig | null {
  try {
    const config: unknown = JSON.parse(content)
    if (!isObject(config)
      || typeof config.version !== 'string' || !semanticVersion.test(config.version)
      || typeof config.websiteName !== 'string' || !config.websiteName.trim()
      || config.framework !== 'astro'
      || ('productionBranch' in config
        && (typeof config.productionBranch !== 'string' || !config.productionBranch.trim()))
      || ('pagesPrefix' in config
        && (typeof config.pagesPrefix !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(config.pagesPrefix)))) {
      return null
    }

    return { ...config, productionBranch: config.productionBranch ?? 'main' } as BroConfig
  } catch {
    return null
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
