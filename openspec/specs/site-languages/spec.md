# site-languages Specification

## Purpose

Let content managers offer a Site in several languages, as an option chosen from the interface that has no effect on Sites with one language.

## Requirements

### Requirement: Optional languages
The system SHALL treat a Site as having one language until the User turns languages on. While languages are off, the system SHALL show no language function except the section that turns them on and the menus left from a time when languages were on, and the published Site SHALL be the same as without this capability.

#### Scenario: Site with one language
- **WHEN** the User opens a Site whose languages are off
- **THEN** Pages, menus, and publishing appear without references to languages

### Requirement: Language settings
The system SHALL let the User turn languages on and off, choose the default language, and add or remove other languages, without editing files. Settings SHALL contain at least one language besides the default, without repetitions. Before saving, the system SHALL show the resulting form of the addresses, the number of existing Pages that will belong to each other language, and the files of the Site that will be updated.

#### Scenario: Languages turned on
- **WHEN** the User chooses Italian as the default language, adds English, and saves
- **THEN** the Site has both languages and the address of every existing Page is unchanged

#### Scenario: Pages already below the address of a language
- **WHEN** the Site has two Pages below `/en/` and the User adds English
- **THEN** the system says that two Pages will be English, and after saving they are

#### Scenario: Language missing from the list
- **WHEN** the User enters a valid language code that the list does not offer
- **THEN** the language is added

#### Scenario: Invalid settings
- **WHEN** the User saves without another language, with an invalid code, or with a repeated language
- **THEN** nothing is saved and the reason is shown beside the form

### Requirement: Saving language settings
The system SHALL save language settings in one commit of their own on the current default-branch head, without forcing the branch and without publishing drafts. The commit SHALL include the Site files that languages need. When saving fails, the settings SHALL be unchanged and the reason shown.

#### Scenario: Unpublished changes present
- **WHEN** the User saves languages while Pages have unpublished changes
- **THEN** the languages change and the drafts are still unpublished

#### Scenario: Site activated earlier
- **WHEN** the User turns languages on in a Site whose installed files do not support them
- **THEN** the same commit updates those files

#### Scenario: File changed by a developer
- **WHEN** a file of the adapter that must be updated was changed by a developer
- **THEN** the system names it and saves only after a specific confirmation

#### Scenario: Layout changed by a developer
- **WHEN** a developer changed the layout of Bro Pages
- **THEN** the layout is unchanged, languages are turned on, and the system shows what a technician has to add

### Requirement: Removing a language
The system SHALL refuse to remove a language, or to make it the default, while it has Pages, either published or among the drafts. It SHALL also refuse settings with which two translations of the same Page would have the same language, or two menus of the same language would have the same name. It SHALL apply these rules both to the content on GitHub and to the content with drafts applied, SHALL name the Pages or the menu, and SHALL let the User unlink the Pages, also while languages are off.

#### Scenario: Language in use
- **WHEN** the User removes English and the Site has three English Pages
- **THEN** nothing is saved and the system says that three Pages must be deleted first

#### Scenario: Deletion not published yet
- **WHEN** the English Pages are deleted only in the drafts
- **THEN** the language cannot be removed until the deletion is published

#### Scenario: Translation moved while languages were off
- **WHEN** the User turns languages off, moves the translation `/en/about/` to `/about/`, publishes, and turns the same languages on
- **THEN** nothing is saved, the system names the two Pages that would be Italian translations of each other, and after one is unlinked and published the languages can be turned on

#### Scenario: Conflict corrected only in the drafts
- **WHEN** two Pages on GitHub would be translations in the same language and a draft unlinks one
- **THEN** the settings cannot be saved until the draft is published

#### Scenario: Menus with the same name
- **WHEN** a menu `main` has no language, another has the language `en`, and the User makes English the default language
- **THEN** nothing is saved and the system names the menu

#### Scenario: Default language corrected
- **WHEN** the User changes the default language to one that no Page uses
- **THEN** the Pages of the default language have the new language and the same addresses

### Requirement: Turning languages off
The system SHALL let the User turn languages off after a confirmation that explains the effects, without deleting or changing content. Pages SHALL keep their addresses. Turning the same languages on again SHALL restore translations and menus.

#### Scenario: Languages turned off
- **WHEN** the User turns languages off in a Site with English Pages
- **THEN** the English Pages stay at their addresses as ordinary Pages, and visitors no longer see links between translations

#### Scenario: Languages turned on again
- **WHEN** the User then turns on the same languages
- **THEN** the Pages are linked to their translations as before

### Requirement: Creating a translation
The system SHALL let the User create the translation of a Page in each language in which it is missing, from a title and a proposed address. The new Page SHALL start with the layout and sections of the original, SHALL be a draft, and SHALL be linked to every other translation. The system SHALL propose an address below the translation of the parent when there is one. It SHALL say that the text is still to be translated.

#### Scenario: Page translated
- **WHEN** the User creates the English translation of `/chi-siamo/` with the title "About us"
- **THEN** an unpublished Page exists at `/en/about-us/` with the same sections, and each Page leads to the other in the editor

#### Scenario: Parent already translated
- **WHEN** `/servizi/` has the translation `/en/services/` and the User translates `/servizi/consulenza/` as "Advice"
- **THEN** the proposed address is `/en/services/advice/`

#### Scenario: Home translated
- **WHEN** the User translates the home into English
- **THEN** its address is `/en/`

#### Scenario: Address in use
- **WHEN** the address of the translation is already used
- **THEN** no Page is created or changed and the reason is shown

### Requirement: Linking existing Pages
The system SHALL let the User link two existing Pages of different languages as translations, and unlink a Page. It SHALL refuse a link that would give a Page two translations in the same language.

#### Scenario: Pages linked
- **WHEN** the User links `/contatti/` to the existing English Page `/en/contact/`
- **THEN** each is the translation of the other

#### Scenario: Link undone
- **WHEN** the User links two published Pages and then unlinks one before publishing
- **THEN** nothing is left to publish

#### Scenario: Translation already present
- **WHEN** the User links a Page that already has an English translation to another English Page
- **THEN** nothing changes and the reason is shown

### Requirement: Translations after other changes
Moving a Page SHALL NOT affect its translations. Deleting a Page SHALL leave its translations linked to each other. Discarding or unlinking a translation SHALL leave no change in another Page that only served to link it. When a discard brings back a Page whose place among the translations is now taken by another Page, the Page brought back SHALL keep its published link, the other SHALL be unlinked, and the confirmation SHALL name it. The confirmation that discards the change of an original SHALL say when a pending translation will no longer be linked.

#### Scenario: Translation moved
- **WHEN** the address of a translated Page changes
- **THEN** the Pages are still linked

#### Scenario: New translation discarded
- **WHEN** the User creates the first translation of a Page without other changes and then discards it
- **THEN** nothing is left to publish

#### Scenario: Deletion discarded after a new translation
- **WHEN** the User deletes the published English translation of a Page, creates another one, and discards the deletion
- **THEN** the published translation is linked again and the new Page remains, unlinked

#### Scenario: Original deleted
- **WHEN** a Page has an English and a German translation and the User deletes it
- **THEN** the English and German Pages are still translations of each other

### Requirement: Invalid settings left by a developer
When the language settings in the repository are invalid, the system SHALL keep the Site and its content editable as if it had one language, explain the problem, refuse to publish, and let the User save new settings.

#### Scenario: Default language repeated
- **WHEN** a developer writes the default language also among the others
- **THEN** the User sees the problem, can edit Pages, and can publish after saving valid settings
