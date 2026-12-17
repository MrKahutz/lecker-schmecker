export type YummyTab = 'rezepte' | 'planer' | 'einkauf' | 'drinks' | 'gitti';

export const WEEK_DAYS = [
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
  'Samstag',
  'Sonntag',
] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

export interface PlannedMeal {
  entryId: string;
  day: WeekDay;
  recipeId: string;
  servings: number;
}

export interface LiveTimer {
  id: string;
  label: string;
  recipeTitle: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  done: boolean;
}

export interface CustomShoppingItem {
  id: string;
  name: string;
  checked: boolean;
}
