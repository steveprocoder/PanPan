# <Mode name> (cooking mode)

> TEMPLATE. To add a mode:
> 1. Copy `features/cooking/_template/` to `features/cooking/modes/<id>/`.
> 2. Fill `mode.js`: every field in `core/mode-contract.js`.
> 3. Add one import line to `core/modes.js` and the mode's name to its list. The app checks it at start-up.
>
> Folders, only the ones you need: `models/ schema/ services/ controllers/ views/ views/parts/ data/ tests/`. A plug-in imports its own files, its master's `core/`, and the app's `core/`, `shared/` and design system `index.js`; never another plug-in. Never put mode-specific code in the master's `core/`.

**Purpose.** What this mode is for.

## Screens

## Diagram classes

## Plug-in object (`mode.js`)

## Collections owned

## Events

## Mocks

## How to add a datapoint

## Status
