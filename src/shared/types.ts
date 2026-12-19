export type GittiCategory =
  | 'Hauptgerichte'
  | 'Suppen & Eintöpfe'
  | 'Salate & Beilagen'
  | 'Kuchen & Gebäck'
  | 'Desserts & Süßes'
  | 'Feste & Weihnachten';

export type YummyCategory =
  | 'Hauptgericht'
  | 'Suppe'
  | 'Salat'
  | 'Beilage'
  | 'Frühstück'
  | 'Backen'
  | 'Plätzchen'
  | 'Eis'
  | 'Dessert'
  | 'Sonstiges';

export type SupermarketAisle =
  | 'Obst & Gemüse'
  | 'Kühlregal & Milch'
  | 'Fleisch & Fisch'
  | 'Vorrat & Trockenes'
  | 'Gewürze & Öle'
  | 'Backzutaten'
  | 'Getränke & Sonstiges';

export interface Ingredient {
  name: string;
  amount?: number;
  unit?: string;
  note?: string;
  aisle?: SupermarketAisle;
  group?: string;
}

export interface BakingPanSpec {
  type: 'round' | 'rect' | 'loaf';
  /** Diameter in cm for round, width in cm for rect, length in cm for loaf */
  sizeA: number;
  /** Length in cm for rect (ignored for round/loaf) */
  sizeB?: number;
  label?: string;
}

export interface Recipe {
  id: string;
  world: 'gitti' | 'yummy';
  title: string;
  subtitle?: string;
  category: GittiCategory | YummyCategory;
  prepMinutes: number;
  cookMinutes?: number;
  servings: number;
  servingsLabel?: string;
  image?: string;
  aiGeneratedImage?: boolean;
  originalImages?: string[];
  originalNote?: string;
  sourceNote?: string;
  sourceUrl?: string;
  tags?: string[];
  veggie?: boolean;
  bakingPan?: BakingPanSpec;
  ingredients: Ingredient[];
  steps: string[];
  tips?: string;
}

export type DrinkCategory = 'Cocktails' | 'Aperitifs' | 'Wein' | 'Alkoholfrei';

export interface Drink {
  id: string;
  title: string;
  category: DrinkCategory;
  subtitle: string;
  image?: string;
  aiGeneratedImage?: boolean;
  glass?: string;
  garnish?: string;
  vintageOrOrigin?: string;
  winery?: string;
  wineType?: 'Weißwein' | 'Rotwein';
  tasteProfile?: string[];
  occasion?: string;
  sourceNote?: string;
  sourceUrl?: string;
  tags?: string[];
  ingredients?: { name: string; amount?: string }[];
  steps?: string[];
  tastingNotes: string;
  rating?: number;
}

export interface MealIdea {
  id: string;
  title: string;
  category: YummyCategory;
  veggie?: boolean;
  tags?: string[];
  sourceNote?: string;
}
