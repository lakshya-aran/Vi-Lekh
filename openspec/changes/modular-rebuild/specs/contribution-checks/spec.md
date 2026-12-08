# Spec Delta

## Purpose

Defines the automated checks every change to Vi-Lekh passes before it can be merged, so the contributing rules are enforced by tools rather than memory.

## ADDED Requirements

### Requirement: One command runs every local check
The project SHALL provide one command that runs the type check, the lint check and all tests with coverage, and exits non-zero if any of them fails.

#### Scenario: All checks pass
- **WHEN** the check command runs on a clean clone with a filled settings file
- **THEN** it exits with code 0

#### Scenario: A type error fails the check
- **WHEN** a file has a type error
- **THEN** the check command exits non-zero and names the file

### Requirement: Coverage gate
The check command SHALL fail when tests cover less than 80% of lines in the code the gate measures.

#### Scenario: Coverage below the gate
- **WHEN** line coverage of the measured code drops below 80%
- **THEN** the check command fails and reports the coverage

### Requirement: Commit rules are checked on every pull request
CI SHALL fail a pull request whose commits break the rules: each commit changes exactly one file (a package manifest may travel with its lockfile; a rename counts as one file), its message reads `area: what changed` in at most 72 characters, it is not a merge or WIP commit, and the pull request has at most 10 commits.

#### Scenario: Commit touching two files
- **WHEN** a pull request contains a commit that changes two unrelated files
- **THEN** the commits job fails and names that commit and the one-file rule

#### Scenario: Too many commits
- **WHEN** a pull request has 11 commits
- **THEN** the commits job fails and says the limit is 10

#### Scenario: Bad message
- **WHEN** a commit message is `WIP` or has no `area:` prefix
- **THEN** the commits job fails and names the commit and the message rule

### Requirement: Module independence is checked in CI
CI SHALL, for each optional module in turn, remove it, regenerate the module registry and build the app, failing if any build fails.

#### Scenario: Hidden dependency between modules
- **WHEN** a core module imports something only an optional module provides
- **THEN** the modules job fails and names the module whose removal broke the build

### Requirement: Settings come only from the environment
Every setting and secret SHALL be read once from environment variables in a single configuration place, with no real values in the code, and a committed example file SHALL list every setting with dummy values.

#### Scenario: Missing setting
- **WHEN** the app starts without a required setting
- **THEN** it stops with a message naming the missing setting, instead of falling back to a hard-coded value

#### Scenario: Example file is complete
- **WHEN** the configuration reads a setting
- **THEN** that setting is listed in the example file with a dummy value
