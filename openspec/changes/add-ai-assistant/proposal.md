# Proposal

## Why

The people Bro is made for manage a website alone: they have to write its texts, learn the CMS, and decide what a good site needs. An assistant that knows the open Site and the guide of Bro can help with all three, but it must stay a choice, because it sends contents to an external service and needs an account with a provider.

**Status: waiting** for the first publication of `bro-ai-assistant` on npm. The library, shared with Business Plan Assistant, has its own specification in its repository.

## What Changes

- Add an **Assistente** button to the navigation of a Site. It opens a panel beside the content where the User connects a model of their choice: Claude, OpenAI, Mistral, Gemini, OpenRouter, or a program on their computer such as Ollama.
- The User chooses where to keep the key of the provider, can encrypt it with a PIN, and can delete it at any time. Logging out of Bro deletes it too.
- The assistant knows the list of Pages and the open screen, and reads the content of Pages, the menus, and the guide of Bro only when it needs them. The User accepts what is sent, for each provider, before the first question.
- It can propose four changes: the title of a Page, the fields of a section, a new section, and a new Page. Each is shown before and after, and becomes an ordinary draft only if the User confirms it.
- It cannot publish, delete, move, discard, upload, or change menus, redirects, languages, destination, or activation, and never receives the GitHub token.
- Correct the claims on privacy in the presentation, and add a chapter to the guide.

Whoever never opens the assistant sees one more button, and nothing else changes.

## Capabilities

### New Capabilities

- `ai-assistant`: optional panel in a Site, what the assistant knows, the changes it can propose, confirmation, and the end of its session.

### Modified Capabilities

- `product-presentation`: the features include the assistant, and the claims on privacy state what it sends.
- `user-documentation`: the guide explains the assistant, its costs, and its limits.
- `site-navigation`: the button of the assistant after the sections.
- `page-preview`: preview and assistant share the room of the window.
- `visual-style`: the buttons inside the panel, which comes from the library, are excluded from the rules on icons and on the color of those that delete.

## Impact

- New folder `src/assistant/`, loaded only when the panel opens, except the small port to the Site and the end of the session.
- `ContentArea.tsx`, `PageEditor.tsx`, `contentContext.ts`, `SiteNav.tsx`, `App.tsx`, `githubAuth.ts`, `App.css`, `HomePage.tsx`. No change to the Worker, to the format of contents, or to the adapter.
- New dependencies `bro-ai-assistant`, at an exact version, and `zod`.
- About 310 KB compressed more (measured on the demo of the library) in the offline copy, which contains every file of Bro, also for those who do not use the assistant.
- `CONTEXT.md`, `README.md`, and a new chapter of the guide.

## Non-goals

- Changes to menus and redirects, deleting and reordering sections: the User does them by hand. They can be added after the first use.
- Creating or uploading images.
- Web search, which would bring texts written by strangers next to the contents of the Site.
- Access with an OpenRouter account: its key can be entered by hand. See the design.
- Saving conversations, and an assistant outside an open Site.
- A Content Security Policy for Bro. See the design.
