# astro-adapter Specification

## Purpose

Convert Bro content into standard Astro output during development and deployment.

## Requirements

### Requirement: Build-time transformation
The installed adapter SHALL transform Bro Pages and Menus into standard Astro routes and component properties during `astro dev` and `astro build`. The published output SHALL require neither Bro CMS nor GitHub API access.

#### Scenario: Bro Page built
- **WHEN** `/bro/pages/chi-siamo.json` is valid and the Site is built
- **THEN** the output contains `/chi-siamo/` as static HTML

#### Scenario: Home page
- **WHEN** `/bro/pages/index.json` exists and the developer has no home page
- **THEN** the output contains it at the Site root

#### Scenario: Site without Bro content
- **WHEN** no Bro Pages or Menus exist
- **THEN** the build succeeds with the developer pages

### Requirement: Developer precedence
A page written by a developer SHALL take precedence over a Bro Page or a redirect with the same path, also when a dynamic route produces it. A Bro Page SHALL take precedence over a redirect.

#### Scenario: Same path
- **WHEN** a developer page and a Bro Page both use `/contatti/`
- **THEN** the output contains the developer page

#### Scenario: Redirect at the address of a dynamic page
- **WHEN** a developer route `[...slug].astro` produces `/guida/` and a redirect uses the same address
- **THEN** the output contains the developer page

#### Scenario: Redirect at the address of a Bro Page
- **WHEN** a Bro Page and a redirect use the same address
- **THEN** the output contains the Bro Page

### Requirement: Developer-defined rendering
Each section SHALL be rendered by an Astro component associated with its type. Developers SHALL be able to change components, add section types, and embed a Bro area in their own page.

#### Scenario: Embedded area
- **WHEN** a developer page includes one area of a Bro Page
- **THEN** its sections are rendered in order inside the developer page

### Requirement: No added dependencies
The adapter SHALL work with the dependencies already installed by the Astro project.

#### Scenario: Locked installation
- **WHEN** the workflow installs dependencies from the unchanged lockfile and builds
- **THEN** both operations succeed

### Requirement: Invalid content stops the build
The adapter SHALL validate content before rendering and SHALL identify the invalid file and field.

#### Scenario: Unknown section type
- **WHEN** a Page contains a section type that is not declared
- **THEN** the build fails and names the Page and type

### Requirement: Static redirects
The installed adapter SHALL turn each redirect into a static page that immediately leads the browser to the destination and contains a link to it. It SHALL include the base path of the Site in destinations inside the Site. It SHALL work with static hosting alone and SHALL require no change to the Astro configuration.

#### Scenario: Old address opened
- **WHEN** a visitor opens the old address of a redirect on the published Site
- **THEN** the browser opens the destination

#### Scenario: Site below a base path
- **WHEN** the Site is published at `/demo/` and a redirect leads to the Page `azienda`
- **THEN** the destination is `/demo/azienda/`

#### Scenario: Pages with a prefix
- **WHEN** Bro Pages have a prefix and the old address is outside it
- **THEN** the redirect works

#### Scenario: Site without redirects
- **WHEN** `/bro/redirects.json` does not exist
- **THEN** the build succeeds and contains no redirect

### Requirement: Nested addresses
The installed adapter SHALL publish a Page at the address formed by every segment of its slug, below the prefix of the Site if there is one, without any change to the installed route.

#### Scenario: Nested Page built
- **WHEN** `/bro/pages/servizi/consulenza.json` is valid and the Site is built
- **THEN** the output contains `/servizi/consulenza/`

#### Scenario: Developer page in the same section
- **WHEN** a developer page exists at `/servizi/listino/`
- **THEN** both pages are in the output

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
