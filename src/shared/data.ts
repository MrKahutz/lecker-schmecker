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

const YUMMY_FEATURED_ORDER = [
  'ofen-blumenkohl-tahini',
  'miso-butter-pasta',
  'shakshuka-feta',
  'knuspriger-lachs-bowl',
  'zitronen-ricotta-kuchen',
  'burrata-pfirsich-salat',
];

export function loadYummyRecipes(): Recipe[] {
  return Object.values(yummyModules)
    .map((m) => m.default)
    .sort((a, b) => {
      const ia = YUMMY_FEATURED_ORDER.indexOf(a.id);
      const ib = YUMMY_FEATURED_ORDER.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.title.localeCompare(b.title, 'de');
    });
}

export function loadDrinks(): Drink[] {
  return Object.values(drinkModules)
    .map((m) => m.default)
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));
}
