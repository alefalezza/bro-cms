export interface ProjectCommands {
  install: string
  build: string
  /** Whether the build command passes the address of the site to Astro. */
  receivesAddress: boolean
}

/** Workflow that builds the site and publishes it to GitHub Pages. */
export function pagesWorkflow(branch: string, { install, build }: ProjectCommands): string {
  return `name: Publish to GitHub Pages

on:
  push:
    branches: [${JSON.stringify(branch)}]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - id: pages
        uses: actions/configure-pages@v6
      - run: ${install}
      - run: ${build}
        env:
          SITE_ORIGIN: \${{ steps.pages.outputs.origin }}
          SITE_BASE: \${{ steps.pages.outputs.base_path }}
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
`
}

export function projectCommands(files: ReadonlySet<string>, packageManifest: string | null): ProjectCommands {
  const { install, run, exec } = packageManager(files)
  // Project sites are served under /<repository>/, so Astro needs the address assigned by GitHub Pages.
  const address = '--site "$SITE_ORIGIN" --base "$SITE_BASE/"'
  const script = readBuildScript(packageManifest)
  if (!script) return { install, build: `${exec} astro build ${address}`, receivesAddress: true }
  // Arguments reach only the last command of a script. Other scripts must read the variables themselves.
  const receivesAddress = /(^|&&\s*)astro build$/.test(script.trim())
  return { install, build: receivesAddress ? `${run} ${address}` : run.replace(/ --$/, ''), receivesAddress }
}

function packageManager(files: ReadonlySet<string>): { install: string; run: string; exec: string } {
  if (files.has('pnpm-lock.yaml')) {
    return { install: 'corepack enable && pnpm install --frozen-lockfile', run: 'pnpm run build', exec: 'pnpm exec' }
  }
  if (files.has('yarn.lock')) return { install: 'corepack enable && yarn install', run: 'yarn run build', exec: 'yarn run' }
  if (files.has('bun.lock') || files.has('bun.lockb')) {
    return { install: 'npm install --global bun && bun install --frozen-lockfile', run: 'bun run build', exec: 'bunx' }
  }
  const install = files.has('package-lock.json') ? 'npm ci' : 'npm install'
  return { install, run: 'npm run build --', exec: 'npx' }
}

function readBuildScript(packageManifest: string | null): string | null {
  try {
    const script = JSON.parse(packageManifest ?? '{}')?.scripts?.build
    return typeof script === 'string' ? script : null
  } catch {
    return null
  }
}
