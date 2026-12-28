# Design

## Decisions

- **Lint, tests, and type check run before publishing**, in the same job as the build, so that a failure leaves the published version online.
- **Two jobs.** Only the job that publishes, which runs no code of the project, can write to Pages.
- **Runs wait only for others on the same branch**, so that a manual run elsewhere cannot replace a waiting publication of `master`.
- **No address in the build.** Relative addresses work in any folder.
- **Same versions of Node.js and of the actions** as the workflows that Bro installs in Sites.

```mermaid
flowchart LR
  P[Push to master] --> I[pnpm install] --> L[Lint] --> T[Tests] --> B[Type check and build] --> Q{master?} -- yes --> D[Publish to Pages]
  Q -- no --> E[End]
  M[Manual run] --> I
  L & T & B -- failure --> K[Published version unchanged]
```

## Risks

- Bro shares its origin with the other project sites of the account, as described in the change `static-hosting-addresses`. A custom domain avoids it.
