# <Scanner name> (ocr scanner)

> TEMPLATE. To add a scanner:
> 1. Copy `features/ocr/_template/` to `features/ocr/scanners/<id>/`.
> 2. Fill `scanner.js`: every field in `core/scanner-contract.js`.
> 3. Add one import line to `core/scanners.js` and the scanner's name to its list. The app checks it at start-up.
>
> Folders, only the ones you need: `models/ schema/ services/ controllers/ views/ views/parts/ data/ tests/`. A plug-in imports its own files, its master's `core/`, and the app's `core/`, `shared/` and design system `index.js`; never another plug-in. Never put scanner-specific code in the master's `core/`.

**Purpose.** What this scanner is for.

## Screens

## Diagram classes

## Plug-in object (`scanner.js`)

## Collections owned

## Events

## Mocks

## How to add a datapoint

## Status
