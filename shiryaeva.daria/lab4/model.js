export class Recipe {
  constructor(title, ingredients = [], steps = []) {
    this.title = String(title ?? '');
    this.ingredients = Array.isArray(ingredients) ? [...ingredients] : [];
    this.steps = Array.isArray(steps) ? [...steps] : [];
  }

  addIngredient(ingredient) {
    const normalized = String(ingredient ?? '').trim();
    if (!normalized) {
      return;
    }
    if (!this.ingredients.includes(normalized)) {
      this.ingredients.push(normalized);
    }
  }

  removeIngredient(ingredient) {
    const target = String(ingredient ?? '').trim();
    this.ingredients = this.ingredients.filter((item) => item !== target);
  }

  addStep(step) {
    const normalized = String(step ?? '').trim();
    if (!normalized) {
      return;
    }
    this.steps.push(normalized);
  }

  removeStep(step) {
    const target = String(step ?? '').trim();
    this.steps = this.steps.filter((item) => item !== target);
  }

  get ingredientCount() {
    return this.ingredients.length;
  }

  get stepCount() {
    return this.steps.length;
  }
}

export function groupRecipesByIngredientCount(recipes) {
  const result = {};

  for (const recipe of recipes) {
    const count =
      typeof recipe.ingredientCount === 'number'
        ? recipe.ingredientCount
        : (recipe.ingredients?.length ?? 0);

    if (!result[count]) {
      result[count] = [];
    }
    result[count].push(recipe);
  }

  return result;
}

export function getUniqueIngredients(recipes) {
  const unique = new Set();

  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients ?? []) {
      unique.add(ingredient);
    }
  }

  return [...unique];
}

export function findRecipesByIngredient(recipes, ingredient) {
  const target = String(ingredient ?? '')
    .trim()
    .toLowerCase();
  if (!target) {
    return [];
  }

  return recipes.filter((recipe) =>
    (recipe.ingredients ?? []).some(
      (item) => String(item).trim().toLowerCase() === target,
    ),
  );
}

export function groupRecipesByStepCount(recipes) {
  const result = {};

  for (const recipe of recipes) {
    const count =
      typeof recipe.stepCount === 'number'
        ? recipe.stepCount
        : (recipe.steps?.length ?? 0);

    if (!result[count]) {
      result[count] = [];
    }
    result[count].push(recipe);
  }

  return result;
}

export function getRecipeTitles(recipes) {
  return recipes.map((recipe) => recipe.title);
}
