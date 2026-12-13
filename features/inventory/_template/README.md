# <Kind name> (inventory kind)

> TEMPLATE. To add a kind:
> 1. Copy `features/inventory/_template/` to `features/inventory/kinds/<id>/`.
> 2. Fill `kind.js`: every field in `core/kind-contract.js`.
> 3. Add one import line to `core/kinds.js` and the kind's name to its list. The app checks it at start-up.
>
> Folders, only the ones you need: `models/ schema/ services/ controllers/ views/ views/parts/ data/ tests/`. A plug-in imports its own files, its master's `core/`, and the app's `core/`, `shared/` and design system `index.js`; never another plug-in. Never put kind-specific code in the master's `core/`.

**Purpose.** What this kind is for.

## Screens

## Diagram classes

## Plug-in object (`kind.js`)

## Collections owned

## Events

## Mocks

## How to add a datapoint

## Status
