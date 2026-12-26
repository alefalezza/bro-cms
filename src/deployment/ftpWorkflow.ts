import type { ProjectCommands } from '../activation/pagesWorkflow'

export const ftpScript = 'bro/deploy/ftp.mjs'
export const ftpSecrets = { username: 'BRO_FTP_USERNAME', password: 'BRO_FTP_PASSWORD' }
/** Server that the credentials belong to: the script never sends them to another one. Optional, for Users who create the others by hand. */
export const ftpServerSecret = 'BRO_FTP_SERVER'
/** Fixed, because it receives the password. */
const ftpLibrary = 'basic-ftp@6.2.8'

/** Workflow that builds the Site and uploads it through FTP. The settings are in `bro/config.json`, so it never changes with them. */
export function ftpWorkflow(branch: string, { install, build }: ProjectCommands): string {
  return `name: Publish through FTP

on:
  push:
    branches: [${JSON.stringify(branch)}]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ftp
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - id: site
        run: node ${ftpScript} settings >> "$GITHUB_OUTPUT"
      - run: ${install}
      - run: ${build}
        env:
          SITE_ORIGIN: \${{ steps.site.outputs.origin }}
          SITE_BASE: \${{ steps.site.outputs.base_path }}
      - uses: actions/upload-artifact@v7
        with:
          name: site
          path: dist
          include-hidden-files: true
          if-no-files-found: error
          retention-days: 1

  # A separate machine receives the credentials, because the build runs code of the project and its dependencies.
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - uses: actions/download-artifact@v8
        with:
          name: site
          path: dist
      - run: npm install --prefix "$RUNNER_TEMP/bro-ftp" --no-save --ignore-scripts ${ftpLibrary}
      - run: node ${ftpScript} upload dist
        env:
          BRO_FTP_LIBRARY: \${{ runner.temp }}/bro-ftp
          BRO_FTP_SERVER: \${{ secrets.${ftpServerSecret} }}
          BRO_FTP_USERNAME: \${{ secrets.${ftpSecrets.username} }}
          BRO_FTP_PASSWORD: \${{ secrets.${ftpSecrets.password} }}
`
}
