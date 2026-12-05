import {Recipe} from './model.js';

const STORAGE_KEY = 'lab4-recipes';
const DELAY_MS = 200;

const form = document.querySelector('[data-testid="entity-form"]');
const list = document.querySelector('[data-testid="entity-list"]');

function runAsync(callback) {
  return new Promise((resolve) => {
    setTimeout(() => {
      callback();
      resolve();
    }, DELAY_MS);
  });
}

function loadRecipes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(
      (item) => new Recipe(item.title, item.ingredients, item.steps),
    );
  } catch {
    return [];
  }
}

let recipes = loadRecipes();

function saveRecipes() {
  const payload = recipes.map((recipe) => ({
    title: recipe.title,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function parseDelimitedList(value, separatorRegex) {
  return String(value ?? '')
    .split(separatorRegex)
    .map((part) => part.trim())
    .filter(Boolean);
}

function createButton(label, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function createRecipeCard(recipe) {
  const card = document.createElement('article');
  card.className = 'recipe-card';
  card.dataset.testid = 'entity-card';

  const titleEl = document.createElement('h2');
  titleEl.className = 'recipe-title';
  titleEl.textContent = recipe.title;

  const countsEl = document.createElement('p');
  countsEl.className = 'recipe-meta';
  countsEl.textContent = `Ингредиентов: ${recipe.ingredientCount} | Шагов: ${recipe.stepCount}`;

  const ingredientsTitle = document.createElement('h3');
  ingredientsTitle.className = 'recipe-section-title';
  ingredientsTitle.textContent = 'Ингредиенты';

  const ingredientsList = document.createElement('ul');
  ingredientsList.className = 'recipe-items';
  if (recipe.ingredients.length > 0) {
    for (const ingredient of recipe.ingredients) {
      const li = document.createElement('li');
      li.textContent = ingredient;
      ingredientsList.append(li);
    }
  } else {
    const li = document.createElement('li');
    li.textContent = 'Нет ингредиентов';
    ingredientsList.append(li);
  }

  const stepsTitle = document.createElement('h3');
  stepsTitle.className = 'recipe-section-title';
  stepsTitle.textContent = 'Шаги приготовления';

  const stepsList = document.createElement('ol');
  stepsList.className = 'recipe-items';
  if (recipe.steps.length > 0) {
    for (const step of recipe.steps) {
      const li = document.createElement('li');
      li.textContent = step;
      stepsList.append(li);
    }
  } else {
    const li = document.createElement('li');
    li.textContent = 'Нет шагов';
    stepsList.append(li);
  }

  const ingredientInput = document.createElement('input');
  ingredientInput.type = 'text';
  ingredientInput.className = 'item-input';
  ingredientInput.placeholder = 'Ингредиент';
  ingredientInput.setAttribute('aria-label', 'Ингредиент');

  const addIngredientBtn = createButton(
    'Добавить ингредиент',
    'btn',
    async () => {
      const value = ingredientInput.value.trim();
      if (!value) {
        return;
      }
      await runAsync(() => {
        recipe.addIngredient(value);
        saveRecipes();
      });
      render();
    },
  );

  const removeIngredientBtn = createButton(
    'Удалить ингредиент',
    'btn',
    async () => {
      const target = ingredientInput.value.trim();
      await runAsync(() => {
        if (target) {
          recipe.removeIngredient(target);
        } else if (recipe.ingredients.length > 0) {
          const last = recipe.ingredients[recipe.ingredients.length - 1];
          recipe.removeIngredient(last);
        }
        saveRecipes();
      });
      render();
    },
  );

  const stepInput = document.createElement('input');
  stepInput.type = 'text';
  stepInput.className = 'item-input';
  stepInput.placeholder = 'Шаг приготовления';
  stepInput.setAttribute('aria-label', 'Шаг приготовления');

  const addStepBtn = createButton('Добавить шаг', 'btn', async () => {
    const value = stepInput.value.trim();
    if (!value) {
      return;
    }
    await runAsync(() => {
      recipe.addStep(value);
      saveRecipes();
    });
    render();
  });

  const removeStepBtn = createButton('Удалить шаг', 'btn', async () => {
    const target = stepInput.value.trim();
    await runAsync(() => {
      if (target) {
        recipe.removeStep(target);
      } else if (recipe.steps.length > 0) {
        recipe.steps.pop();
      }
      saveRecipes();
    });
    render();
  });

  const deleteRecipeBtn = createButton(
    'Удалить рецепт',
    'btn btn-danger',
    async () => {
      await runAsync(() => {
        recipes = recipes.filter((item) => item !== recipe);
        saveRecipes();
      });
      render();
    },
  );
  deleteRecipeBtn.dataset.testid = 'delete-entity';

  const controls = document.createElement('div');
  controls.className = 'card-controls';
  controls.append(
    ingredientInput,
    addIngredientBtn,
    removeIngredientBtn,
    stepInput,
    addStepBtn,
    removeStepBtn,
    deleteRecipeBtn,
  );

  card.append(
    titleEl,
    countsEl,
    ingredientsTitle,
    ingredientsList,
    stepsTitle,
    stepsList,
    controls,
  );

  return card;
}

function render() {
  list.replaceChildren(...recipes.map(createRecipeCard));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const title = String(formData.get('title') ?? '').trim();
  const ingredients = parseDelimitedList(formData.get('ingredients'), /[,;]/);
  const steps = parseDelimitedList(formData.get('steps'), /[;\n]/);

  if (!title) {
    return;
  }

  await runAsync(() => {
    recipes.push(new Recipe(title, ingredients, steps));
    saveRecipes();
  });

  form.reset();
  render();
});

window.addEventListener('beforeunload', () => {
  saveRecipes();
});

render();
