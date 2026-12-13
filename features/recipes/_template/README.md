# <Source name> (recipes source)

> TEMPLATE. To add a source:
> 1. Copy `features/recipes/_template/` to `features/recipes/sources/<id>/`.
> 2. Fill `source.js`: every field in `core/source-contract.js`.
> 3. Add one import line to `core/sources.js` and the source's name to its list. The app checks it at start-up.
>
> Folders, only the ones you need: `models/ schema/ services/ controllers/ views/ views/parts/ data/ tests/`. A plug-in imports its own files, its master's `core/`, and the app's `core/`, `shared/` and design system `index.js`; never another plug-in. Never put source-specific code in the master's `core/`.

**Purpose.** What this source is for.

## Screens

## Diagram classes

## Plug-in object (`source.js`)

## Collections owned

## Events

## Mocks

## How to add a datapoint

## Status
