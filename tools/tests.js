/* Helper, not on class diagram · every test file test-runner.html runs, one line each, as paths from tools/ */

export default [
  '../core/base/tests/Model.test.js',
  './design-check.test.js',
  '../core/tests/router.test.js',
  '../core/data/tests/HardcodedDataSource.test.js',
  '../core/data/tests/LocalRepository.test.js',
  '../shared/user/tests/UserProfile.test.js',
  '../design-system/components/tests/components.test.js',
  '../shared/catalogue/tests/catalogue.test.js',
  '../features/inventory/core/tests/kind-contract.test.js',
  '../features/inventory/core/tests/inventory-models.test.js',
  '../features/inventory/core/tests/InventoryController.test.js',
  '../features/inventory/kinds/food/tests/food.test.js',
  '../features/inventory/kinds/food/tests/KitchenView.test.js',
  '../features/macros/tests/nutrition.test.js',
  '../features/ocr/core/tests/scanner-contract.test.js',
  '../features/recipes/core/tests/source-contract.test.js',
  '../features/cooking/core/tests/mode-contract.test.js',
];
