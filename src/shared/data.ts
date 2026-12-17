import type { Drink, Recipe } from './types';

const gittiModules = import.meta.glob<{ default: Recipe }>('../../data/gitti/recipes/*.json', {
  eager: true,
});

const yummyModules = import.meta.glob<{ default: Recipe }>('../../data/yummy/recipes/*.json', {
  eager: true,
});

const drinkModules = import.meta.glob<{ default: Drink }>('../../data/yummy/drinks/*.json', {
  eager: true,
});

export function loadGittiRecipes(): Recipe[] {
  return Object.values(gittiModules)
    .map((m) => m.default)
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));
}

export function loadYummyRecipes(): Recipe[] {
  return Object.values(yummyModules)
    .map((m) => m.default)
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));
}

export function loadDrinks(): Drink[] {
  return Object.values(drinkModules)
    .map((m) => m.default)
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));
}
