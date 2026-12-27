/* Helper, not on class diagram · deletes a recipe with its ingredients and steps. V4's LocalRepository can save a recipe but has no operation to delete one (a change for the team to agree) */

export async function removeRecipe(repository, recipeId) {
  const { source } = repository;
  await source.remove('recipes', recipeId); // first, so a recipe that is half deleted never shows
  for (const [collection, idField] of [['recipeIngredients', 'ingredientId'], ['recipeSteps', 'stepId']]) {
    for (const part of await source.list(collection)) if (part.recipeId === recipeId) await source.remove(collection, part[idField]);
  }
}
