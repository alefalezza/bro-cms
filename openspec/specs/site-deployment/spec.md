# site-deployment Specification

## Purpose

Let the User choose where a Site is published and publish it safely on a hosting plan that accepts files through FTP.

## Requirements

### Requirement: Destination choice
The system SHALL let the User choose between GitHub Pages and FTP for a configured Site, SHALL show the current destination, and SHALL apply a change in one commit that does not include content drafts. A Site without deployment settings SHALL be published to GitHub Pages. The system SHALL NOT replace a workflow changed by a developer without a specific confirmation.

#### Scenario: FTP chosen
- **WHEN** the User saves valid FTP settings and credentials
- **THEN** one commit adds the settings, the workflow, and the upload script, and a deployment starts

#### Scenario: Drafts present
- **WHEN** the User changes the destination while content drafts exist
- **THEN** the drafts are neither published nor lost

#### Scenario: Return to GitHub Pages
- **WHEN** the User chooses GitHub Pages again
- **THEN** its workflow is restored, the settings and credentials are removed, and the files on the server stay

#### Scenario: Workflow changed by a developer
- **WHEN** the installed workflow is not one that Bro generates for the Site
- **THEN** the system asks for confirmation and changes nothing if the User declines

### Requirement: FTP settings
The system SHALL ask for protocol, server, port, directory, and Site address, SHALL validate them before saving, and SHALL state that they are visible to whoever can read the repository. It SHALL warn that plain FTP does not encrypt the password. Before the first upload, it SHALL name the server and the directory and state that files with the same names are replaced.

#### Scenario: Invalid value
- **WHEN** the server contains a protocol or the Site address is not a web address
- **THEN** the field is marked and nothing is saved

#### Scenario: Site in a directory of the domain
- **WHEN** the Site address is `https://www.example.com/demo/`
- **THEN** links and resources of the published Site start with `/demo/`

### Requirement: Credentials
The system SHALL store the FTP username and password only as encrypted secrets of the repository, and SHALL NOT write them in files, commits, browser storage, or messages. It SHALL save them before the commit. It SHALL require them again when the server changes, and a deployment SHALL NOT send them to a server other than the one they were saved for. The build of the Site SHALL NOT run on the machine that receives them.

#### Scenario: Settings changed on the same server
- **WHEN** the User changes only the directory
- **THEN** the saved credentials can be left unchanged

#### Scenario: Missing permission
- **WHEN** GitHub refuses to save the credentials
- **THEN** no commit is created, and the system explains how to update the token or enter the secrets on GitHub

#### Scenario: Commit refused after the credentials were saved
- **WHEN** the User chooses another server and GitHub saves the credentials but refuses the commit
- **THEN** the system explains it, and deployments to the previous server stop without sending the new credentials

#### Scenario: Credentials that cannot be deleted
- **WHEN** the User returns to GitHub Pages with a token that cannot delete secrets
- **THEN** the change is saved and the system names the secrets to delete on GitHub

### Requirement: Incremental upload
A deployment SHALL upload only new and changed files, pages after the resources they use. It SHALL delete only files uploaded by an earlier deployment that are no longer part of the Site, and only empty directories. It SHALL stop without changing the published files when the list of uploaded files is damaged, cannot be read, or belongs to another repository. A missing list means a first upload.

#### Scenario: Files of others
- **WHEN** the directory on the server contains files that Bro did not upload
- **THEN** they are unchanged, also when Bro removes other files from the same directory

#### Scenario: Page deleted
- **WHEN** a Page has been removed from the Site
- **THEN** the next deployment removes its file from the server

#### Scenario: Interrupted deployment
- **WHEN** a deployment stops halfway
- **THEN** the next one completes the upload and still knows every file uploaded by Bro

#### Scenario: First deployment interrupted over an earlier site
- **WHEN** a first deployment stops before replacing a file that was already on the server, and the User then removes the Page with that name
- **THEN** the file is unchanged

#### Scenario: Two Sites in one directory
- **WHEN** a Site is deployed to a directory where another repository publishes
- **THEN** the deployment fails with a clear reason and both the files and the list are unchanged

#### Scenario: Wrong credentials
- **WHEN** the server refuses the credentials
- **THEN** the deployment fails with a clear reason and nothing on the server changes
