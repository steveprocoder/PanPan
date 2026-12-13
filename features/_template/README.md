# <Feature name>

> TEMPLATE. Copy `features/_template/` to `features/<name>/`, fill in this card, and add one import line for the feature to `core/feature-registry.js`. Read `ARCHITECTURE.md` first.

Folders, only these, and only the ones you need (CLAUDE.md rule 4): `models/ schema/ services/ controllers/ views/ views/parts/ data/ tests/`. Every class file starts with its header (CLAUDE.md rule 3); every class must be on the class diagram.

**Purpose.** What this feature is for, in one or two sentences.

## Screens

Which prototype screens it shows, and which view shows each (also in `SCREEN-MAP.md`).

## Diagram classes

Every class it holds, with its stereotype (also in `CLASS-MAP.md`).

## Public API (`index.js`)

`routes`, `collections`, and anything else other features may import.

## Collections owned

One per entity model, with its seed file in `data/`.

## Events

What it emits and listens to (`'feature:thing-happened'`).

## Mocks

Any fake technology and its `Mock...` adapter.

## How to add a datapoint

Add one line to the model's schema in `schema/`.

## Status

What is built, stubbed or mocked.
