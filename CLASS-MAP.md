# Class map

Every class on the class diagram (V3, `_reference/class-diagram/class-diagram.md`) and the file it lives in. Keep this up to date in the same change as the code (CLAUDE.md rule 13).

- **Diagram:** V3 if the class is new, renamed or changed in V3; otherwise V2.
- **Status:** `stub` (every method throws "Not built yet"), `built`, or `mock` (built, but fakes technology the app does not have yet).
- Entity models keep their fields in their schema (`schema/<name>.schema.js`), not in the class.

## Diagram classes

### Core data layer (`core/data/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| LocalRepository | «M» | `core/data/LocalRepository.js` | V3 | stub | changed in V3; async |
| DataSource | «M» | `core/data/DataSource.js` | V3 | stub | «interface»; new in V3; async |
| HardcodedDataSource | «M» | `core/data/sources/HardcodedDataSource.js` | V3 | stub | new in V3; implements DataSource; async |

### Shared (`shared/`)

| Class | Stereotype | File | Diagram | Status | Notes |
|---|---|---|---|---|---|
| FoodFamily | «M» | `shared/catalogue/models/FoodFamily.js` | V2 | stub | schema `food-family.schema.js`, collection `foodFamilies` |
| FoodItem | «M» | `shared/catalogue/models/FoodItem.js` | V2 | stub | schema `food-item.schema.js`, collection `foodItems` |
| FoodCatalogue | «M» | `shared/catalogue/services/FoodCatalogue.js` | V2 | stub |  |
| UnitConversionService | «M» | `shared/catalogue/services/UnitConversionService.js` | V2 | stub |  |
| FoodMatchingService | «M» | `shared/catalogue/services/FoodMatchingService.js` | V2 | stub |  |
| UserProfile | «M» | `shared/user/models/UserProfile.js` | V3 | stub | changed in V3; schema `user-profile.schema.js`, collection `userProfiles` |
| NotificationService | «M» | `shared/notifications/services/NotificationService.js` | V2 | stub | MOCK when built |

10 of 87 classes.

## Helpers (not on the class diagram)

Schemas (`*.schema.js`, one per entity model) are listed with their model above.

| File | What it does | Status |
|---|---|---|
| `core/router.js` | Screen stack: `go(name)`, `back()` (transitions in Phase 1) | working |
| `core/event-bus.js` | `on` / `off` / `emit`, events named `feature:thing-happened` | working |
| `core/dom.js` | `h(tag, attrs, ...children)` and `clear(el)` | working |
| `core/base/Model.js` | Base of every entity model: schema defaults, `validate`, `toJSON`, `fromJSON` | working |
| `core/base/View.js` | Base of every view: holds its controller, `render`, `destroy` | working |
| `core/base/Controller.js` | Base of every controller: `attach`, `enter`, `leave` hooks for the router | working |
| `core/util/dates.js` | `today`, `toISODate`, `addDays`, `isISODate`, `isISODateTime` | working |
| `core/util/ids.js` | `newId(prefix)` | working |
| `core/data/config.js` | Which DataSource to use: `'hardcoded'` | working |
| `core/data/seed-helpers.js` | `inDays(n)`, `newId(prefix)` | working |
