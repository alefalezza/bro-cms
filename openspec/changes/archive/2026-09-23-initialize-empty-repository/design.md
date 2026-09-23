# Design

## Context

See `proposal.md` and the `repository-initialization` delta spec for the user-visible behavior. The current application routes eligible repositories to a placeholder Setup page and routes configured repositories to an empty index. Repository metadata already includes the repository name and default branch; the GitHub adapter reads repository contents but does not create files.

## Goals / Non-Goals

**Goals:**

- Keep Setup to one explanatory message and one initialization CTA.
- Generate the minimal valid configuration without asking for a website name or branch.
- Use the repository name as the site title and the actual default branch as production branch in the generated config.
- Navigate to the existing empty Site index after successful initialization.
- Revalidate before writing, preserve README, and avoid CMS file creation.

**Non-Goals:**

- Defining or populating the Site index UI beyond existing empty-page routing.
- Creating Astro source files, package manifests, CI files, assets, pages, navigation, redirects, or CMS content.
- Supporting arbitrary frameworks or user-selected production branches.
- Adding a new-page flow in this change.
- Overwriting an existing `/bro/config.json`.
- Adding automatic repository-list pagination.

## Decisions

### Initialization port

Add an initialization operation to the repository application boundary that accepts the selected repository summary. The application re-inspects the repository immediately before writing, then delegates creation to the GitHub adapter. The operation returns success or a typed failure; no index data-loading contract is introduced by this change.

### Configuration payload

Generate this JSON object from the repository metadata used for initialization:

```json
{
  "version": "1.0.0",
  "websiteName": "<repository name>",
  "framework": "astro",
  "productionBranch": "<repository default branch>"
}
```

Encode the JSON as UTF-8 Base64 for GitHub's contents API and create exactly `bro/config.json` on the repository default branch. Do not include optional CMS files.

### Setup UI state

The Setup page renders the empty-repository explanation and CTA. During the request the CTA is disabled and a loading state is shown. On failure an error message is shown with the CTA available for retry. On success the UI navigates to the existing site index route. The index remains empty; this change does not add a config read or display model for it.

### Existing-file safety

Initialization must not overwrite a configuration that appears between selection and submission. The GitHub create operation uses create semantics and surfaces a conflict as a failure; no update operation is part of this POC.

## Risks / Trade-offs

- [A write can succeed while the response is lost] -> Keep the UI on Setup until success is known; a later revalidation can confirm the resulting configuration.
- [A repository changes after revalidation] -> Let GitHub reject conflicting writes and do not report success on failure; the POC does not promise atomic cross-request repository locking.
- [The default branch may have a non-standard name] -> Use repository metadata for both the target branch and `productionBranch`.
- [Repository name is not a polished marketing title] -> Use it deliberately as the zero-input POC site title in config; the index does not need to display it yet.

## Migration Plan

No migration is required. The new Setup operation only writes `/bro/config.json` to repositories that pass revalidation. Existing configured repositories and repositories containing other files are not modified.
