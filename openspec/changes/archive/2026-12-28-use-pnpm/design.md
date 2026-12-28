# Design

## Decisions

- **One source for the version of pnpm**: `packageManager` in `package.json`, read by pnpm itself and by `pnpm/action-setup`.
- **`pnpm install --frozen-lockfile` in the workflow**, so that it fails when the lockfile does not match `package.json`.
- **The FTP step of the Sites keeps npm**, because it installs one library outside the project and npm is always available with Node.js.
- **No change to new Sites.** They have no lockfile, so their workflow uses npm, which needs no further installation.

```yaml
- uses: pnpm/action-setup@v6
- uses: actions/setup-node@v7
  with:
    node-version: 24
    cache: pnpm
- run: pnpm install --frozen-lockfile
```
