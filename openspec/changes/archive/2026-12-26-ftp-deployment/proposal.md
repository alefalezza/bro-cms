# Proposal

## Why

Bro publishes only to GitHub Pages. Many small sites already have a domain and a hosting plan that accepts files through FTP, and their owners cannot or do not want to move them.

## What Changes

- Let the User choose where a Site is published: GitHub Pages, as today, or a hosting plan through FTP.
- Ask for the server, the directory, the site address, and the credentials in the Publishing section, and store the credentials as encrypted GitHub secrets.
- Build the Site in GitHub Actions for its real address and upload only the files that changed.
- Never delete files on the server that Bro did not upload.
- Request the Secrets permission for new tokens, and explain what to do with a token that lacks it.

## Capabilities

### New Capabilities

- `site-deployment`: destination of a Site, its settings and credentials, and the rules of the upload.

### Modified Capabilities

- `github-authentication`: the Secrets permission.
- `bro-repository-layout`: deployment settings in the configuration, the upload script, and ownership of the workflow.
- `content-publishing`: the deployment result links to the Site at its real address.

## Impact

- Affects the workflow generator, configuration, Publishing screen, token link, and GitHub adapter.
- New dependency of the CMS: `libsodium-wrappers`, which GitHub requires to encrypt secrets. It is loaded only when credentials are saved.
- The workflow installs `basic-ftp` in the runner, not in the project of the Site.
- Sites that publish to GitHub Pages do not change.

## Non-goals

SFTP and SSH, several destinations at once, a connection from the browser to the server, deletion of the previous site on the hosting plan, server rules for real 301 redirects, and custom workflows written by developers.
