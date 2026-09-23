## Context

See `proposal.md` for motivation. The repository list already distinguishes loading, error, and populated states, but renders no guidance for a completed empty result.

## Goals / Non-Goals

**Goals:**

- Represent the completed-empty state separately from loading and errors.
- Keep the guidance reusable and isolated from repository-fetching logic.

**Non-Goals:**

- Creating a repository through the GitHub API.
- Refreshing repository results after external GitHub changes.

## Decisions

### Use a dedicated presentational component

`RepositoryList` will render an `EmptyRepositoryState` component only after loading has completed and its result list is empty. The component owns its copy and its ordinary external anchor to GitHub's repository-creation page.

Alternative: place inline markup in `RepositoryList`. Rejected because the user-visible empty state is a distinct reusable UI outcome.

## Risks / Trade-offs

- A new repository may not immediately satisfy Bro eligibility → explain repository creation only; Setup eligibility remains governed by repository classification.
