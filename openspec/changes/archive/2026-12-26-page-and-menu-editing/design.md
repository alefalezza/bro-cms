# Design

## Context

The installed adapter defines the content format. The CMS edits those files directly, so developers can change the same content in Git without a separate import step.

## Architecture

```mermaid
flowchart LR
  UI[React screens] -->|content action| Client[CMS client]
  Client --> Worker
  Worker --> Workspace[Content workspace]
  Workspace --> Drafts[(IndexedDB)]
  Workspace --> GitHub[GitHub adapter]
  Workspace --> Contract[Installed content contract]
  Workspace -->|content view| UI
```

Every action returns the complete content view. The interface therefore never merges state itself:

```ts
type ContentAction =
  | { type: 'open' }
  | { type: 'create-page'; title: string; slug: string }
  | { type: 'save-page'; slug: string; document: PageDocument; base: string | null }
  | { type: 'move-page'; slug: string; newSlug: string }
  | { type: 'delete-page'; slug: string }
  | { type: 'save-menus'; menus: Menu[]; base: string | null }
  | { type: 'add-image'; fileName: string; bytes: Uint8Array }
  | { type: 'discard'; path: string }
  | { type: 'keep-mine'; path: string }
  | { type: 'publish' }

content(owner: string, name: string, action: ContentAction): Promise<ContentView>
```

Actions on a Site run one at a time in the order received. Image downloads and deployment reads run outside that queue, so they never delay a save.

Editors hold no copy of the content. They show the last view, replaced by edits that the Worker has not confirmed:

```mermaid
stateDiagram-v2
  [*] --> Saved
  Saved --> Saving: edit
  Saving --> Saving: further edit
  Saving --> Saved: last save confirmed
  Saving --> Unsaved: last save failed
  Unsaved --> Saving: edit or retry
```

Unconfirmed edits survive navigation inside the Site area, block publishing, and trigger the browser warning when the tab is closed. Editors are locked while another action, such as publishing, is running.

## Drafts

```mermaid
classDiagram
  class Draft { path base content movedFrom }
  class ContentView { pages menus images changes conflicts problems }
  class PageView { slug title address state document problems overriddenBy }
  class Change { path kind subject }
  ContentView "1" *-- "*" PageView
  ContentView "1" *-- "*" Change
  Change "1" --> "1" Draft
```

A draft stores one changed file, its new content, and `base`: the GitHub content on which the User started working. A null content deletes the file. `base` comes from the view that the User was editing, not from the latest GitHub read, so an edit made on an old view is a conflict. This gives a precise rule for changes made on GitHub:

```mermaid
stateDiagram-v2
  [*] --> Pending: file edited
  Pending --> Pending: GitHub still equals base
  Pending --> Conflict: GitHub differs from base and draft
  Pending --> Removed: GitHub equals draft
  Conflict --> Pending: keep mine
  Conflict --> Removed: use GitHub version
  Pending --> Removed: discarded or published
```

Changes to other files never cause a conflict, so a developer can keep working while content is edited.

## Publishing

```mermaid
sequenceDiagram
  actor User
  participant W as Workspace
  participant G as GitHub
  User->>W: publish
  W->>G: read current branch head and content
  alt conflict or invalid draft
    W-->>User: explain what must be resolved
  else
    W->>G: one commit on current head
    W->>W: remove published drafts
    loop until completed
      W->>G: read Actions runs of the commit
    end
    W-->>User: published, or failed with a link and restart
  end
```

## Decisions

- **Save while typing.** Forms have no Save button. A publish action is the only one that reaches the Site.
- **Incomplete drafts are allowed.** Missing required fields are shown next to the field and block publishing, not editing.
- **Values Bro does not know are preserved.** Unknown properties remain in place, and sections of undeclared types can be moved or deleted but not edited.
- **Developer pages win.** A new Bro Page cannot use the address of a developer page. An existing overlap is reported in the list.
- **Menus follow Pages.** Changing a Page address updates menu items. Deleting a Page removes its menu items and moves their children up one level.
- **Images** are stored in `public/images/` under a unique name. Uploaded images no longer used by a draft are not published. If a different image is published meanwhile under the same name, the upload is renamed together with its references. An image is not discarded alone, because the content using it would break.
- **An address change is one change.** Its two files are listed, discarded, and resolved together, including the menu items.
- **Deployment status** considers only `bro-deploy.yml` when it is installed. Otherwise every run of the commit counts, because Bro cannot know which one publishes the Site.
- **Session end.** Drafts contain no credential. They survive a rejected token, because losing work would be worse than keeping it on the same browser. Explicit logout removes them after a warning.

## Risks

- Drafts exist only in one browser until published.
- Two tabs editing the same file keep the last change saved. Publishing in one tab never removes a later edit from another.
- Leaving a Page while an image is being stored leaves the image unassigned; it can be selected from the list.
- If the Worker is still saving when the User confirms a logout without knowing whether drafts exist, that last draft can remain in the browser. It contains no credential.
- An image uploaded but never used stays in browser storage until logout.
- Changing a published Page address breaks external links; redirects are a later change.
- The CMS assumes the default GitHub Pages address when linking to the published Site.
