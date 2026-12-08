# Spec Delta

## Purpose

Keeps each feature of Vi-Lekh in its own module that can be added, changed or removed on its own, so features can be offered upstream one at a time.

## ADDED Requirements

### Requirement: One folder and one entry per module
Every feature SHALL live in its own module folder with one public entry and a manifest naming the module's key, display name, category, whether it is core or optional, and the routes it owns.

#### Scenario: Module has entry and manifest
- **WHEN** a module folder is added
- **THEN** it contains a public entry and a manifest, and the checks fail if either is missing

### Requirement: Modules do not import each other
Code outside a module SHALL import only that module's public entry, and a module SHALL NOT import any other module. Code used by more than one module SHALL live in shared code.

#### Scenario: Import between modules is rejected
- **WHEN** a file in one module imports a file from another module
- **THEN** the lint check fails and names the file and the import

#### Scenario: Import of a module's internal file is rejected
- **WHEN** code outside a module imports a file inside it other than its public entry
- **THEN** the lint check fails

### Requirement: Optional modules plug in through extension points
Core modules SHALL expose named extension points (such as reader overlays, reader toolbar items, note menu items, editor tools and routes), and optional modules SHALL contribute to them only through their manifest, never by editing core module files.

#### Scenario: Feature appears through an extension point
- **WHEN** an optional module contributes a reader overlay in its manifest
- **THEN** the reader shows that overlay without any change to the reader module

### Requirement: The app works with any optional module removed
Removing any one optional module folder SHALL leave the app building, its checks passing, and every remaining feature working, with the removed feature's routes, buttons and overlays simply absent.

#### Scenario: Optional module removed
- **WHEN** an optional module's folder is deleted and the registry is regenerated
- **THEN** the production build succeeds and the remaining tests pass

#### Scenario: Removed module leaves no broken controls
- **WHEN** the reader is opened with an optional module removed
- **THEN** no button, menu item or link for that module is shown

### Requirement: Behaviour unchanged by the reorganisation
Moving existing code into modules SHALL NOT change what users see or can do; every existing capability spec SHALL still hold.

#### Scenario: Same behaviour after the move
- **WHEN** a reader, an editor and a super admin use the home page, course notes, the reader, annotations, PDF export, the editor and the studio on the reorganised branch
- **THEN** each works as on Jatin's main at 5d2be28
