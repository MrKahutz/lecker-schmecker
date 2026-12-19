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
  /** Defaults to 'recipe' for backwards compatibility */
  kind?: 'recipe' | 'idea';
  recipeId: string;
  servings: number;
}

export interface LiveTimer {
  id: string;
  label: string;
  recipeTitle: string;
  totalSeconds: number;
  remainingSeconds: number;
  endsAt?: number;
  running: boolean;
  done: boolean;
  muted?: boolean;
}

export interface CustomShoppingItem {
  id: string;
  name: string;
  checked: boolean;
}

export interface DirectShoppingSource {
  entryId: string;
  kind: 'recipe' | 'drink';
  itemId: string;
  /** Portion multiplier for recipes (servings / baseServings or pan factor) or glass count for drinks */
  factor: number;
  /** Human-readable scale note, e.g. "4 Portionen", "2 Gläser", "1 Flasche" */
  scaleLabel?: string;
  /** Optional 0-based ingredient indices already at home and excluded from shopping */
  excludedIndices?: number[];
}
