# site-activation Specification

## Purpose

Let the User add Bro to an existing Astro project, or create a complete Astro Site, without changing the files already in the repository.

## Requirements

### Requirement: Additive activation
The system SHALL activate Bro on an existing Astro 5 or later project by adding files only. It SHALL NOT modify, move, or delete existing files, including `package.json`, lockfiles, and Astro configuration.

#### Scenario: Existing Astro site activated
- **WHEN** the User activates an adoptable Site
- **THEN** all existing files are unchanged, existing pages keep their URLs, and the repository is a configured Site

#### Scenario: Unsupported project
- **WHEN** the project uses an earlier Astro version or has no `src/` directory
- **THEN** the system explains the reason and prevents activation

### Requirement: New Site creation
The system SHALL create a complete Astro Site in a repository that is empty or contains only a README and Bro content. It SHALL add the Astro project, configuration, adapter, section definitions and components, a home Page, a main Menu, and a GitHub Pages workflow. It SHALL preserve an existing README.

#### Scenario: Created Site is valid
- **WHEN** creation succeeds
- **THEN** its configuration, Page, and Menu satisfy the Bro contract and the Astro build succeeds

#### Scenario: Repository initialized by an earlier version
- **WHEN** the repository contains only a README and valid configuration
- **THEN** the system keeps both files and adds the missing ones

### Requirement: Activation preview
Before writing, the system SHALL show the target branch, every file to add, existing Bro content that will be kept, and every problem that prevents activation. It SHALL write only after confirmation and only when no problem remains.

#### Scenario: Site name
- **WHEN** the repository has no configuration
- **THEN** the User can change the proposed Site name, which cannot be empty

#### Scenario: Layout choice
- **WHEN** an existing project has layouts under `src/layouts/`
- **THEN** the User can choose one for Bro Pages, or a plain page, and is told that the layout receives only the title

#### Scenario: No general-purpose layout
- **WHEN** no layout has a general-purpose name such as `Base` or `Layout`
- **THEN** the plain page is selected by default

#### Scenario: File already exists
- **WHEN** a path required by Bro, or a file named like one of its parent directories, already exists, ignoring letter case
- **THEN** the system names it and prevents activation

#### Scenario: Site-wide dynamic route
- **WHEN** the project has a root catch-all route or uses Starlight
- **THEN** the User must choose an unused URL prefix for Bro Pages

### Requirement: Publishing choice
For an existing project, the system SHALL let the User decide whether to add publishing to GitHub Pages. The option SHALL be selected by default only when the repository has no workflows. The added workflow SHALL install and build with the package manager identified by the project's lockfile and pass Astro the address assigned by GitHub Pages. When the build script cannot receive that address, the preview SHALL say so.

#### Scenario: Existing workflow
- **WHEN** the repository already contains a workflow
- **THEN** the option is not selected and the system explains when to use it

#### Scenario: Publishing declined
- **WHEN** the User declines publishing
- **THEN** activation succeeds without adding a workflow

#### Scenario: Publishing guidance
- **WHEN** the User opens a configured Site
- **THEN** the system links to its Pages settings and Actions, and explains the one-time setup

### Requirement: Guarded single commit
The system SHALL reread the repository before writing and SHALL add all files in one commit based on the reviewed branch head, without forcing the branch. In a repository without commits, GitHub requires a first commit: it SHALL contain only a README, so that a later failure leaves the repository eligible.

#### Scenario: Branch changed after preview
- **WHEN** the branch head changes before confirmation
- **THEN** the system writes nothing and offers to reread the repository, keeping the User's choices

#### Scenario: Write fails
- **WHEN** GitHub rejects any step
- **THEN** the branch contains no partial installation

#### Scenario: Known refusal
- **WHEN** GitHub refuses because of branch protection or a missing Workflows permission
- **THEN** the system explains that specific cause

### Requirement: Activation of an incomplete Site
The system SHALL complete a configured Site that lacks the adapter with the same preview, keeping its existing Bro content.

#### Scenario: Incomplete Site completed
- **WHEN** the User activates an incomplete Site
- **THEN** existing configuration and content are unchanged and the missing files are added
