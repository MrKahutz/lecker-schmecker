import type { BakingPanSpec, Drink, Ingredient, SupermarketAisle } from './types';

export const AISLE_ORDER: SupermarketAisle[] = [
  'Obst & Gemüse',
  'Kühlregal & Milch',
  'Fleisch & Fisch',
  'Vorrat & Trockenes',
  'Gewürze & Öle',
  'Backzutaten',
  'Getränke & Sonstiges',
];

const FRACTION_MAP: [number, string][] = [
  [0.125, '⅛'],
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

/**
 * Formats scaled ingredient amounts cleanly in German style (e.g., 0.5 → "½", 1.5 → "1 ½", 125 → "125").
 */
export function formatAmount(value: number, unit?: string): string {
  if (!Number.isFinite(value) || value <= 0) return '';

  // For grams and ml, round to clean kitchen numbers
  const lowerUnit = (unit ?? '').toLowerCase();
  if (lowerUnit === 'g' || lowerUnit === 'ml') {
    if (value >= 100) {
      return String(Math.round(value / 5) * 5);
    }
    if (value >= 10) {
      return String(Math.round(value));
    }
    return formatDecimalDE(Math.round(value * 10) / 10);
  }

  const whole = Math.floor(value);
  const frac = value - whole;

  if (frac < 0.06) {
    return String(Math.max(1, whole));
  }
  if (frac > 0.94) {
    return String(whole + 1);
  }

  for (const [target, glyph] of FRACTION_MAP) {
    if (Math.abs(frac - target) < 0.05) {
      return whole > 0 ? `${whole} ${glyph}` : glyph;
    }
  }

  return formatDecimalDE(Math.round(value * 10) / 10);
}

function formatDecimalDE(n: number): string {
  return String(n).replace('.', ',');
}

export function scaleAmount(amount: number | undefined, factor: number): number | undefined {
  if (amount === undefined) return undefined;
  return amount * factor;
}

export interface PanOption {
  id: string;
  label: string;
  spec: BakingPanSpec;
}

export const PAN_OPTIONS: PanOption[] = [
  { id: 'round-18', label: 'Springform Ø 18 cm', spec: { type: 'round', sizeA: 18 } },
  { id: 'round-20', label: 'Springform Ø 20 cm', spec: { type: 'round', sizeA: 20 } },
  { id: 'round-22', label: 'Springform Ø 22 cm', spec: { type: 'round', sizeA: 22 } },
  { id: 'round-24', label: 'Springform Ø 24 cm', spec: { type: 'round', sizeA: 24 } },
  { id: 'round-26', label: 'Springform Ø 26 cm', spec: { type: 'round', sizeA: 26 } },
  { id: 'round-28', label: 'Springform Ø 28 cm', spec: { type: 'round', sizeA: 28 } },
  { id: 'rect-20x20', label: 'Eckig 20 × 20 cm', spec: { type: 'rect', sizeA: 20, sizeB: 20 } },
  { id: 'rect-24x24', label: 'Eckig 24 × 24 cm', spec: { type: 'rect', sizeA: 24, sizeB: 24 } },
  { id: 'rect-30x40', label: 'Backblech 30 × 40 cm', spec: { type: 'rect', sizeA: 30, sizeB: 40 } },
  { id: 'loaf-25', label: 'Kastenform 25 cm', spec: { type: 'loaf', sizeA: 25 } },
  { id: 'loaf-30', label: 'Kastenform 30 cm', spec: { type: 'loaf', sizeA: 30 } },
];

export function panArea(spec: BakingPanSpec): number {
  if (spec.type === 'round') {
    const r = spec.sizeA / 2;
    return Math.PI * r * r;
  }
  if (spec.type === 'rect') {
    return spec.sizeA * (spec.sizeB ?? spec.sizeA);
  }
  // Standard loaf width ~11 cm
  return spec.sizeA * 11;
}

export function panSpecId(spec: BakingPanSpec): string {
  if (spec.type === 'round') return `round-${spec.sizeA}`;
  if (spec.type === 'rect') return `rect-${spec.sizeA}x${spec.sizeB ?? spec.sizeA}`;
  return `loaf-${spec.sizeA}`;
}

export function panFactor(base: BakingPanSpec, target: BakingPanSpec): number {
  return panArea(target) / panArea(base);
}

/**
 * Infers a sensible German supermarket aisle if not explicitly tagged on an ingredient.
 */
export function inferAisle(ingredient: Ingredient): SupermarketAisle {
  if (ingredient.aisle) return ingredient.aisle;
  const n = ingredient.name.toLowerCase();

  if (
    /(wein|prosecco|champagner|sekt|gin|campari|vermouth|vermut|espresso|saft|nektar|brühe|fond|wasser|wodka|vodka|rum|tequila|whiskey|bourbon|cachaça|cachaca|pitú|pitu|malibu|passoã|passoa|lillet|likör|liqueur|licor|amaretto|baileys|southern comfort|pampelle|aperol|curaçao|curacao|sirup|grenadine|tonic|ginger beer|limonade|sprudel|kokoswasser|eiswürfel|crushed ice)/.test(
      n
    )
  ) {
    return 'Getränke & Sonstiges';
  }
  if (
    /(kartoffel|zwiebel|knoblauch|möhre|karotte|lauch|porree|sellerie|gurke|tomate|zitrone|limette|apfel|äpfel|birne|orange|ananas|passionsfrucht|pfirsich|beeren|erdbeer|himbeer|blaubeer|kirsch|blumenkohl|rotkohl|weißkohl|brokkoli|kürbis|petersilie|dill|basilikum|koriander|schnittlauch|spinat|avocado|ingwer|paprika|salat|rucola|frühlingszwiebel|minze|rosmarin|thymian|chili|pak choi|champignon|pilze|spargel|kohlrabi|aubergine|zucchini|banane)/.test(
      n
    )
  ) {
    return 'Obst & Gemüse';
  }
  if (
    /(butter|sahne|milch|schmand|joghurt|skyr|quark|ricotta|feta|burrata|parmesan|käse|gouda|mozzarella|frischkäse|crème fraîche|mascarpone|\bei(er|gelb|weiß)?\b)/.test(
      n
    )
  ) {
    return 'Kühlregal & Milch';
  }
  if (
    /(hackfleisch|rind|schwein|hähnchen|hühnchen|lachs|fisch|speck|wurst|würstchen|schinken|sardelle|bündnerfleisch)/.test(
      n
    )
  ) {
    return 'Fleisch & Fisch';
  }
  if (
    /(mehl|zucker|kandis|backpulver|vanille|hefe|speisestärke|stärke|kakao|schokolade|kuvertüre|mandeln|nüsse|haselnuss|haselnüsse|macadamia|rosinen|puderzucker|zimt|nelke|sternanis|kokosraspel|spekulatius)/.test(
      n
    )
  ) {
    return 'Backzutaten';
  }
  if (
    /(öl|olivenöl|sesamöl|essig|salz|pfeffer|muskat|paprikapulver|curry|kreuzkümmel|cumin|lorbeer|piment|sojasauce|miso|tahini|senf|honig|ahornsirup|kapern)/.test(
      n
    )
  ) {
    return 'Gewürze & Öle';
  }
  return 'Vorrat & Trockenes';
}

const FRACTION_GLYPHS: Record<string, number> = {
  '⅛': 0.125,
  '¼': 0.25,
  '⅓': 1 / 3,
  '½': 0.5,
  '⅔': 2 / 3,
  '¾': 0.75,
};

function parseLeadingNumber(raw: string): { value: number; rest: string } | null {
  const s = raw.replace(/^ca\.?\s*/i, '').replace(/^je\s+/i, '').trim();
  if (!s) return null;

  // Range like "1–2 cl" or "8-10 cl": take upper value so you don't buy too little
  const rangeMatch = s.match(/^(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (rangeMatch) {
    const high = parseFloat(rangeMatch[2].replace(',', '.'));
    return { value: high, rest: rangeMatch[3].trim() };
  }

  // Slash fraction like "1/2 Scheibe"
  const slashMatch = s.match(/^(\d+)\s*\/\s*(\d+)\s*(.*)$/);
  if (slashMatch) {
    const num = parseFloat(slashMatch[1]);
    const den = parseFloat(slashMatch[2]);
    if (den > 0) return { value: num / den, rest: slashMatch[3].trim() };
  }

  // Unicode fraction like "⅛ Flasche"
  const firstChar = s[0];
  if (firstChar && FRACTION_GLYPHS[firstChar] !== undefined) {
    return { value: FRACTION_GLYPHS[firstChar], rest: s.slice(1).trim() };
  }

  // Standard number like "5 cl", "120 ml", "1,5 EL"
  const numMatch = s.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (numMatch) {
    const val = parseFloat(numMatch[1].replace(',', '.'));
    return { value: val, rest: numMatch[2].trim() };
  }

  return null;
}

/**
 * Converts a Drink ingredient entry ({ name, amount? }) into a structured Ingredient
 * compatible with aggregateIngredients (including cl → ml conversion).
 */
export function parseDrinkIngredient(item: { name: string; amount?: string }): Ingredient {
  const rawAmt = item.amount?.trim();
  if (!rawAmt) {
    return { name: item.name };
  }

  const parsed = parseLeadingNumber(rawAmt);
  if (!parsed) {
    return { name: item.name, unit: rawAmt };
  }

  let amount = parsed.value;
  let unit = parsed.rest.replace(/\(.*?\)/g, '').trim();

  // Convert cl → ml so drink quantities aggregate cleanly with ml/l
  if (unit.toLowerCase() === 'cl') {
    amount = amount * 10;
    unit = 'ml';
  }

  return {
    name: item.name,
    amount,
    unit: unit || undefined,
  };
}

/**
 * Produces structured Ingredient items for a Drink (or a Wine bottle).
 */
export function drinkToShoppingIngredients(
  drink: Drink,
  excludedIndices?: number[]
): Ingredient[] {
  if (drink.category === 'Wein' || !drink.ingredients || drink.ingredients.length === 0) {
    const label = drink.winery ? `${drink.title} (${drink.winery})` : drink.title;
    return [
      {
        name: label,
        amount: 1,
        unit: 'Flasche',
        aisle: 'Getränke & Sonstiges',
      },
    ];
  }

  const excluded = excludedIndices && excludedIndices.length > 0 ? new Set(excludedIndices) : null;
  const out: Ingredient[] = [];
  drink.ingredients.forEach((item, idx) => {
    if (excluded?.has(idx)) return;
    out.push(parseDrinkIngredient(item));
  });
  return out;
}

export interface AggregatedShoppingItem {
  key: string;
  name: string;
  aisle: SupermarketAisle;
  entries: { amount?: number; unit?: string }[];
  recipes: string[];
}

function normalizeUnit(unit?: string): string {
  if (!unit) return '';
  const u = unit.trim().toLowerCase();
  if (u === 'stk' || u === 'stk.' || u === 'stück') return 'Stück';
  if (u === 'el' || u === 'el.') return 'EL';
  if (u === 'tl' || u === 'tl.') return 'TL';
  if (u === 'g' || u === 'gramm') return 'g';
  if (u === 'kg') return 'kg';
  if (u === 'ml') return 'ml';
  if (u === 'cl') return 'cl';
  if (u === 'l' || u === 'liter') return 'l';
  if (u === 'flasche' || u === 'flaschen') return 'Flasche';
  if (u === 'prise' || u === 'prisen') return 'Prise';
  if (u === 'bund') return 'Bund';
  if (u === 'dose' || u === 'dosen') return 'Dose';
  if (u === 'zehe' || u === 'zehen') return 'Zehe';
  return unit.trim();
}

function normalizeKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-zäöüß0-9]+/g, ' ')
    .trim();
}

export function aggregateIngredients(
  items: { ingredient: Ingredient; factor: number; recipeTitle: string }[]
): AggregatedShoppingItem[] {
  const byKey = new Map<string, AggregatedShoppingItem>();

  for (const { ingredient, factor, recipeTitle } of items) {
    const key = normalizeKey(ingredient.name);
    if (!key) continue;

    let amount = ingredient.amount !== undefined ? ingredient.amount * factor : undefined;
    let unit = normalizeUnit(ingredient.unit);

    // Convert kg → g, cl → ml, and l → ml so they sum cleanly
    if (amount !== undefined && unit === 'kg') {
      amount = amount * 1000;
      unit = 'g';
    } else if (amount !== undefined && unit === 'cl') {
      amount = amount * 10;
      unit = 'ml';
    } else if (amount !== undefined && unit === 'l') {
      amount = amount * 1000;
      unit = 'ml';
    }

    let existing = byKey.get(key);
    if (!existing) {
      existing = {
        key,
        name: ingredient.name,
        aisle: inferAisle(ingredient),
        entries: [],
        recipes: [],
      };
      byKey.set(key, existing);
    }

    if (!existing.recipes.includes(recipeTitle)) {
      existing.recipes.push(recipeTitle);
    }

    if (amount !== undefined) {
      const sameUnit = existing.entries.find((e) => (e.unit ?? '') === unit && e.amount !== undefined);
      if (sameUnit && sameUnit.amount !== undefined) {
        sameUnit.amount += amount;
      } else {
        existing.entries.push({ amount, unit });
      }
    } else if (existing.entries.length === 0) {
      existing.entries.push({ unit: unit || undefined });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const aisleDiff = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
    if (aisleDiff !== 0) return aisleDiff;
    return a.name.localeCompare(b.name, 'de');
  });
}

export function formatAggregatedAmount(entries: { amount?: number; unit?: string }[]): string {
  const parts: string[] = [];
  for (const entry of entries) {
    if (entry.amount === undefined) {
      if (entry.unit) parts.push(entry.unit);
      continue;
    }
    let val = entry.amount;
    let unit = entry.unit ?? '';
    if (unit === 'g' && val >= 1000) {
      val = Math.round((val / 1000) * 100) / 100;
      unit = 'kg';
      parts.push(`${formatDecimalDE(val)} ${unit}`);
      continue;
    }
    if (unit === 'ml' && val >= 1000) {
      val = Math.round((val / 1000) * 100) / 100;
      unit = 'l';
      parts.push(`${formatDecimalDE(val)} ${unit}`);
      continue;
    }
    const formatted = formatAmount(val, unit);
    parts.push(unit ? `${formatted} ${unit}` : formatted);
  }
  return parts.join(' + ');
}
