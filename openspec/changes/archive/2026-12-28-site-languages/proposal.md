# Proposal

## Why

A Site can have only one language: Bro does not know which Pages are translations of each other, shows one menu to every visitor, and declares every new Site as Italian. Internationalization is the next iteration planned in `CONTEXT.md`. Many Sites will never need it, so it must be an option that the User turns on from the interface and that changes nothing for everyone else.

## What Changes

- Add a **Lingue** section to the Site sidebar, where the User turns languages on or off, chooses the default language, and adds or removes the others.
- Store the choice in the optional `languages` property of `bro/config.json`, with a commit of its own, like the destination. Without it, Bro and the published Site behave as today.
- Keep the addresses of the default language unchanged. Every other language has its own home and its Pages below it, such as `/en/` and `/en/about/`.
- Show Pages by language, and let the User create the translation of a Page from its content, link Pages that already exist, and see which translations are missing.
- Give each language its own menus, with the default language as fallback, and let the User create a menu from the one of the default language.
- Publish the language of each page, links between translations for visitors, and `hreflang` links for search engines.
- Update the adapter of Sites already active when languages are turned on, and their Bro layout only if nobody has changed it.

## Capabilities

### New Capabilities

- `site-languages`: language settings, translations of Pages, and what happens when a language is added, removed, or turned off.

### Modified Capabilities

- `cms-content-data`: the language of a Page, its translation group, and the language of a menu.
- `bro-repository-layout`: the `languages` property, and the replacement of an unchanged Bro layout.
- `page-editing`: Pages are listed, created, and moved within a language.
- `menu-editing`: menus belong to a language and can start from another one.
- `astro-adapter`: multilingual output, and languages as a reason to update the adapter.
- `content-publishing`: changes name their language.
- `site-navigation`: the sidebar includes Languages.

## Impact

- Affects the content workspace and view, the Page, menu, and publishing screens, the preview content, and the files installed in Sites (`site/`).
- Adds three files under `bro/astro/` and changes some of the existing ones. The installed routes do not change.
- Adds a chapter to the user guide in `doc/`.
- No new permission or dependency. No change to the Astro configuration of a Site.

## Non-goals

- Translating the interface of Bro, which stays in Italian.
- Automatic translation, or a warning when the original changes after its translation.
- Different values for the Site name, section labels, or images in each language.
- Sending visitors to a language according to their browser, separate domains for each language, or addresses with the default language in them.
- Moving a Page from one language to another, and integration with the `i18n` option of Astro.
- Correcting links written inside the text of a translated Page.
