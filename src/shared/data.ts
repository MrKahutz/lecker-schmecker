import type { Drink, MealIdea, Recipe } from './types';
import ideasData from '../../data/yummy/ideas.json';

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
    .sort((a, b) => {
      // Real user photos first, then AI-generated photos, then alphabetical
      const rank = (r: Recipe) => (r.image && !r.aiGeneratedImage ? 0 : r.image ? 1 : 2);
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return a.title.localeCompare(b.title, 'de');
    });
}

export function loadDrinks(): Drink[] {
  return Object.values(drinkModules)
    .map((m) => m.default)
    .sort((a, b) => {
      const rank = (d: Drink) => (d.image && !d.aiGeneratedImage ? 0 : d.image ? 1 : 2);
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      return a.title.localeCompare(b.title, 'de');
    });
}

export function loadIdeas(): MealIdea[] {
  return [...(ideasData as MealIdea[])].sort((a, b) =>
    a.title.localeCompare(b.title, 'de')
  );
}
