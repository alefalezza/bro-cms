# Spec Delta

## ADDED Requirements

### Requirement: Multilingual output
When the Site has languages, the installed adapter SHALL publish every Page at the address of its language without any change to the installed routes, to the Astro configuration, or to the dependencies. The layouts installed by Bro SHALL declare the language of the content. The one that shows the Site name SHALL link it to the home of that language, or to the home of the Site when that language has none.

#### Scenario: English Page built
- **WHEN** `/bro/pages/en.json` and `/bro/pages/en/about.json` are valid and English is among the languages
- **THEN** the output contains `/en/` and `/en/about/`, both declared as English

#### Scenario: Site below a base path with a prefix
- **WHEN** the Site is published at `/demo/` and Bro Pages have the prefix `info`
- **THEN** the English Page is at `/demo/info/en/about/`

#### Scenario: Site with one language
- **WHEN** the configuration has no languages
- **THEN** the output has the same addresses, declared language, and content as before

#### Scenario: Invalid languages
- **WHEN** the configuration has invalid languages, or two Pages of one language are in the same translation group
- **THEN** the build fails and names the file

### Requirement: Links between translations
The layouts installed by Bro SHALL show a link to each published translation of a Page, with the name of the language in that language, and SHALL identify the current one. Those that contain the head of the page SHALL also declare the translations to search engines with complete addresses, including the version of the default language as the default one, when the address of the Site is known. A Page without translations SHALL show neither.

#### Scenario: Translated Page
- **WHEN** a visitor opens a Page with an English translation
- **THEN** the page contains a link named "English" that opens the translation

#### Scenario: Page not translated
- **WHEN** a Page has no translation
- **THEN** the page has no language links

#### Scenario: Layout of the project
- **WHEN** Bro Pages use a layout written by a developer
- **THEN** the content declares its language and contains the links between translations

### Requirement: Menu of the visitor's language
The menu component SHALL show the menu of the language of the page that contains it, also in a layout installed before languages existed and in a developer page below the address of a language. When that language has no menu with the requested name, it SHALL show the one of the default language.

#### Scenario: English page
- **WHEN** the menu `main` exists in Italian and English and a visitor opens `/en/about/`
- **THEN** the English menu is shown

#### Scenario: Menu not translated
- **WHEN** the menu `main` exists only in Italian
- **THEN** English pages show the Italian menu

#### Scenario: Developer page
- **WHEN** a developer page at `/en/listino/` contains the menu
- **THEN** the English menu is shown

## MODIFIED Requirements

### Requirement: Adapter update
When published content or the languages of the Site need a newer adapter, the system SHALL update the outdated files under `/bro/astro/` in the same commit and SHALL name them before the User publishes or saves the languages. It SHALL NOT replace a file changed by a developer without a specific confirmation. It SHALL NOT replace files outside `/bro/astro/`, except the layout defined by `bro-repository-layout`.

#### Scenario: First subpage of an older Site
- **WHEN** the User publishes a subpage and the Site has an unchanged earlier adapter
- **THEN** the commit contains the subpage and the updated adapter

#### Scenario: Subpage added by a developer
- **WHEN** a developer has added a subpage that the installed adapter ignores and the User publishes any change
- **THEN** the commit also updates the adapter

#### Scenario: Ignored file that the new adapter rejects
- **WHEN** the update would make the build read an invalid Page file that the installed adapter ignores
- **THEN** nothing is published and the system names the file

#### Scenario: Adapter changed by a developer
- **WHEN** an outdated adapter file is not a version released by Bro
- **THEN** the system explains it, asks for confirmation, and publishes nothing if the User declines

#### Scenario: No need for the update
- **WHEN** published content works with the installed adapter
- **THEN** the adapter is not changed

#### Scenario: Languages configured by a developer
- **WHEN** a developer has added languages to the configuration, the installed adapter does not support them, and the User publishes any change
- **THEN** the commit also updates the adapter

#### Scenario: Menu component changed by a developer
- **WHEN** the User publishes the first subpage of a Site with one language, whose menu component was changed by a developer
- **THEN** the menu component is not changed and no confirmation is asked for it

#### Scenario: Preview before and after the update
- **WHEN** the update adds a file that the Site does not have
- **THEN** the preview works before the publication and after it, without reopening the Site

#### Scenario: Subpages that already work
- **WHEN** the Site has subpages and one language, and its adapter supports subpages but not languages
- **THEN** the adapter is not changed
