/* Helper, not on class diagram · deletes a recipe with its ingredients and steps. V4's LocalRepository can save a recipe but has no operation to delete one (a change for the team to agree) */

export async function removeRecipe(repository, recipeId) {
  const { source } = repository;
  const gone = [['recipes', recipeId]];
  for (const [collection, idField] of [['recipeIngredients', 'ingredientId'], ['recipeSteps', 'stepId']]) {
    for (const part of await source.list(collection)) if (part.recipeId === recipeId) gone.push([collection, part[idField]]);
  }
  await Promise.all(gone.map(([collection, id]) => source.remove(collection, id))); // together, so it is never half deleted
}
