# Design

## Context

Activation installs `.github/workflows/bro-deploy.yml`, which builds the Site and publishes it to GitHub Pages after each commit. Browsers cannot open FTP connections, so the upload has to happen in GitHub Actions, as the product already intends.

GitHub offers encrypted secrets for credentials. Its API can be called from a browser, accepts only values encrypted with the public key of the repository, and never returns them.

## Goals / Non-Goals

**Goals:**

- A User who has the data of the hosting plan completes the setup without opening GitHub.
- A wrong setting never destroys files on the server.
- Changing a setting never requires rewriting the workflow.

**Non-Goals:**

- Replacing the site that is on the server: files with other names stay there.

## Decisions

### Settings in the configuration, credentials in secrets

```json
{
  "version": "1.0.0", "websiteName": "Demo", "framework": "astro", "productionBranch": "main",
  "deployment": {
    "kind": "ftp",
    "protocol": "ftps",
    "server": "ftp.example.com",
    "port": 21,
    "directory": "/public_html/",
    "siteUrl": "https://www.example.com/"
  }
}
```

```ts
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
```

A missing `deployment` means GitHub Pages, so existing Sites need no change. The username and the password are the secrets `BRO_FTP_USERNAME` and `BRO_FTP_PASSWORD`. Bro also saves `BRO_FTP_SERVER`, the server they belong to: when it differs from the configuration, for example because the commit that followed was refused, the script does not connect. Users who create the secrets by hand need only the first two. Credentials are not in the configuration because a repository can be public and its history is permanent. The other values are visible to whoever can read the repository, and the form says so.

| Field | Rule |
| --- | --- |
| Server | Host name or IPv4 address, without protocol or path |
| Port | 1 to 65535, 21 by default |
| Directory | Starts and ends with `/`; no `.` or `..` segments, no control characters; Bro adds missing outer slashes |
| Site address | `http` or `https`, no query or fragment; Bro adds the final slash |

### Our own upload script

`bro/deploy/ftp.mjs` is a file managed by Bro, based on the `basic-ftp` library, whose version is fixed.

```mermaid
sequenceDiagram
  participant A as GitHub Actions
  participant S as FTP server
  A->>A: build with the address of the Site
  A->>S: connect
  A->>S: read the list (repository, files uploaded earlier, with hashes)
  Note over A: missing: first upload, nothing to delete<br/>unreadable, damaged, or of another repository: stop
  A->>S: look for files of others with the names of new files
  A->>S: write the list with the files about to be uploaded
  A->>S: upload new and changed files, HTML pages last
  A->>S: delete files listed there that the Site no longer has
  A->>S: remove directories that became empty
  A->>S: write the final list
```

- Pages are uploaded after styles, scripts, and images, so that a visitor never receives a page whose resources are missing.
- Deletions use only the list of files that Bro uploaded. A directory is removed only when it is empty.
- Every path in the list is checked before use: relative, without `..`.
- Before uploading, the script writes the union of the earlier list and of the files about to be uploaded, so that an interruption never makes Bro forget a file. An empty hash means that the file has to be uploaded again. `?` means that a file with that name was there before Bro and may not have been replaced: such a file is never deleted.
- The list has two copies, `.bro-deploy.json` and `.bro-deploy.2.json`, written in turn with a growing revision. An interrupted upload leaves an incomplete file, but the other copy is complete; the complete copy with the highest revision is the current one. Uploading under a temporary name and renaming was rejected, because some servers do not rename over an existing file and others do not rename at all.
- Files about to be deleted lose their hash before the deletion: if they return to the Site after an interruption, they are uploaded again.
- The list names the repository, by its identifier: two Sites with the same directory would otherwise delete each other's files.
- Names that differ only in letter case count as the same file when deciding the order of deletions and uploads, because some servers ignore the case.
- A file that the server refuses to delete stays in the list, and the deployment ends with a warning.
- Three attempts for each operation, with a pause between them, because shared hosting plans often close connections.
- A file with the same name that was on the server before the first upload is replaced. The User is told before confirming.

Alternatives:

- *`SamKirkland/FTP-Deploy-Action`*, the most common action: its source shows that when a directory is no longer part of the site it deletes it with everything it contains, including files uploaded by others, and that any error while reading its list is taken for a first upload. It would also receive the password.
- *`lftp mirror --delete`*: deletes every file on the server that is not part of the Site.

### A workflow that reads the settings

```yaml
jobs:
  build:
    steps:
      - id: site
        run: node bro/deploy/ftp.mjs settings >> "$GITHUB_OUTPUT"
      - run: npm ci
      - run: npm run build -- --site "$SITE_ORIGIN" --base "$SITE_BASE/"
        env:
          SITE_ORIGIN: ${{ steps.site.outputs.origin }}
          SITE_BASE: ${{ steps.site.outputs.base_path }}
      - uses: actions/upload-artifact@v7 # dist, with hidden files such as .htaccess
  deploy:
    needs: build
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v8
      - run: npm install --prefix "$RUNNER_TEMP/bro-ftp" --no-save --ignore-scripts basic-ftp@<version>
      - run: node bro/deploy/ftp.mjs upload dist
        env:
          BRO_FTP_LIBRARY: ${{ runner.temp }}/bro-ftp
          BRO_FTP_SERVER: ${{ secrets.BRO_FTP_SERVER }}
          BRO_FTP_USERNAME: ${{ secrets.BRO_FTP_USERNAME }}
          BRO_FTP_PASSWORD: ${{ secrets.BRO_FTP_PASSWORD }}
```

The install and build commands are those already generated for GitHub Pages. The workflow depends only on the destination and on the package manager, so Bro can tell whether a developer changed it: it compares the file with the ones it would generate. A changed workflow is replaced only after a confirmation, and the earlier version stays in the Git history.

The credentials are given only to the upload step, in a job of its own. The build runs code of the project and its dependencies, which could change files or commands that later steps of the same job use.

### Saving a destination

```mermaid
flowchart TD
  F[User fills the form] --> V{Values valid?}
  V -->|no| F
  V -->|yes| C[Confirmation: server, directory, what is replaced]
  C --> S[Save the secrets]
  S -->|no permission| M[Explain: update the token, or enter the two secrets on GitHub]
  M -->|User confirms that they exist| W
  S -->|saved| W[One commit: configuration, workflow, script]
  W --> R[GitHub Actions publishes the current content]
```

- The secrets come first: a commit without them would start a deployment that fails.
- The commit is based on the current head and never forced, like every other commit of Bro. It does not include content drafts.
- The credentials are never stored in the browser. When the destination is already FTP, the form shows that they are saved and lets the User leave them unchanged. Changing the server requires entering them again, so that they are never sent to another server by mistake.
- Returning to GitHub Pages restores its workflow and removes `deployment` and the secrets. The files on the server stay.
- A Site without the Bro workflow is published by its developers: the section says so, and offers the choice as an addition.

### Token permission

The link that creates a token gains `secrets=write`. Existing tokens keep working for everything else. When GitHub refuses to save the secrets, the form offers two ways: change the permissions of the token on GitHub, or enter the two secrets in the settings of the repository, with a link and their exact names.

## Risks / Trade-offs

- [Wrong directory: files of another site with the same names, such as `index.html`, are replaced] → The confirmation names server and directory. No other file is touched.
- [Certificates of shared hosting plans often have another name] → FTPS verifies the certificate; when it does not match, the deployment fails with an explanation that suggests the server name written in the certificate. Bro does not silently accept it.
- [FTP without encryption] → Allowed because some plans offer nothing else, with a warning in the form.
- [Settings are checked only by the first deployment] → The Publishing section already shows its result and its details.
- [Two deployments at once] → The workflow allows one at a time.
