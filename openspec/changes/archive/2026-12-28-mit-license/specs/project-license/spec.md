# project-license Specification

## Purpose

State the terms under which anyone can use, change, and distribute Bro.

## ADDED Requirements

### Requirement: MIT license
The repository SHALL contain the standard text of the MIT license, with its copyright holder, in `LICENSE`. `package.json` and `README.md` SHALL name the same license.

#### Scenario: Reader of the repository
- **WHEN** a person or a tool looks for the license of Bro
- **THEN** `LICENSE`, `package.json`, and `README.md` all name MIT
