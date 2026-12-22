import type { Ingredient } from './types';

const STOPWORDS = new Set([
  'und',
  'oder',
  'mit',
  'ohne',
  'fuer',
  'für',
  'zum',
  'zur',
  'aus',
  'dem',
  'den',
  'der',
  'die',
  'das',
  'ein',
  'eine',
  'einen',
  'einem',
  'einer',
  'nach',
  'etwas',
  'mehr',
  'wenig',
  'sehr',
  'ganz',
  'ganze',
  'ganzer',
  'gross',
  'grosse',
  'grosser',
  'grosses',
  'klein',
  'kleine',
  'kleiner',
  'kleines',
  'frisch',
  'frische',
  'frischer',
  'frisches',
  'fein',
  'feine',
  'feiner',
  'grob',
  'grobe',
  'grober',
  'roh',
  'rohe',
  'optional',
  'geschmack',
  'bedarf',
  'servieren',
  'toppen',
  'bestreuen',
  'bestaeuben',
  'anbraten',
  'braten',
  'backen',
  'kochen',
  'garnieren',
  'marinieren',
  'packung',
  'stueck',
  'dose',
  'dosen',
  'glas',
  'bund',
  'handvoll',
  'prise',
  'tasse',
  'becher',
  'flasche',
  'tube',
  'rote',
  'roter',
  'rotes',
  'gelbe',
  'gelber',
  'gelbes',
  'gruene',
  'gruener',
  'gruenes',
  'weisse',
  'weisser',
  'weisses',
  'braune',
  'brauner',
  'braunes',
  'schwarze',
  'schwarzer',
  'dunkle',
  'dunkler',
  'helle',
  'heller',
  'scharfe',
  'scharfer',
  'milde',
  'milder',
  'fluessig',
  'fluessiger',
  'fluessiges',
  'neutrales',
  'neutraler',
  'getrocknet',
  'getrocknete',
  'getrockneter',
  'geroestet',
  'geroestete',
  'gehackt',
  'gehackte',
  'gerieben',
  'geriebener',
  'geriebene',
  'gemahlen',
  'gemahlene',
  'abgerieben',
  'abgeriebene',
  'eingelegte',
  'vegane',
  'veganer',
  'klassisch',
  'normal',
  'normale',
  'dicke',
  'duenne',
  'suesse',
  'suesser',
  'edelsuess',
  'mager',
  'bio',
  'lindt',
  'koro',
  'pahmeyer',
]);

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stripUmlautPlain(input: string): string {
  return input
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stemGerman(word: string): string {
  if (word.length <= 4) return word;
  for (const suffix of ['ern', 'eln', 'en', 'er', 'es', 'el', 'e', 'n', 's']) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 4) {
      return word.slice(0, -suffix.length);
    }
  }
  return word;
}

const SPECIFIC_COMPOUNDS: { base: string; specifics: string[] }[] = [
  { base: 'zucker', specifics: ['puderzucker', 'vanillezucker', 'rohrzucker', 'kokosbluetenzucker'] },
  {
    base: 'oel',
    specifics: ['olivenoel', 'sesamoel', 'rapsoel', 'sonnenblumenoel', 'pflanzenoel', 'chilioel', 'chilli oel', 'chili oel'],
  },
  {
    base: 'sauce',
    specifics: ['sojasauce', 'sojasosse', 'worcestersauce', 'tabasco', 'chilisauce', 'chilli sauce', 'erdnusssauce'],
  },
  {
    base: 'sosse',
    specifics: ['sojasosse', 'sojasauce', 'worcestersauce', 'erdnusssosse'],
  },
  {
    base: 'essig',
    specifics: ['rotweinessig', 'weissweinessig', 'reisessig', 'apfelessig', 'balsamico'],
  },
  {
    base: 'tomat',
    specifics: ['cherrytomat', 'kirschtomat', 'tomatenmark', 'tomatenketchup', 'getrocknete tomat'],
  },
];

const SYNONYM_GROUPS: string[][] = [
  ['moehre', 'mohre', 'karotte'],
  ['nudel', 'pasta', 'spaghetti', 'farfalle', 'penne', 'bandnudel', 'reisbandnudel', 'glasnudel'],
  ['fruhling', 'fruehlingszwiebel', 'lauchzwiebel'],
  ['champignon', 'pilz'],
  ['suesskartoffel', 'susskartoffel'],
  ['erdnussbutter', 'erdnussmus'],
  ['tahin', 'tahini', 'sesammus'],
  ['koriander', 'kraeuter'],
  ['petersilie', 'kraeuter'],
  ['basilikum', 'kraeuter'],
  ['minze', 'kraeuter'],
  ['dill', 'kraeuter'],
  ['schnittlauch', 'kraeuter'],
  ['peperoni', 'pepperoni'],
  ['chili', 'chilli'],
  ['sosse', 'sauce'],
  ['schokolade', 'schoko', 'kuvertuere'],
  ['aprikose', 'doerraprikose', 'marille'],
  ['pflaume', 'doerrpflaume', 'zwetschge'],
  ['trockenfrucht', 'doerraprikose', 'doerrpflaume', 'rosine'],
  ['zitronat', 'rumfruechte'],
  ['orangeat', 'rumfruechte'],
  ['rosine', 'rumfruechte'],
  ['backfett', 'fett'],
];

const CULINARY_SUFFIX_ROOTS = [
  'marmelade',
  'essig',
  'senf',
  'joghurt',
  'kaese',
  'mehl',
  'quark',
  'milch',
  'butter',
  'sahne',
  'honig',
  'sirup',
  'nudeln',
  'tofu',
  'gnocchi',
  'paprika',
  'zwiebel',
  'knoblauch',
  'zitrone',
  'limette',
  'orange',
  'banane',
  'apfel',
  'gurke',
  'avocado',
  'tomate',
  'bohne',
  'linse',
  'erbse',
  'salat',
  'rucola',
  'spinat',
  'sesam',
  'kerne',
  'mandel',
  'nuss',
  'hefe',
  'pulver',
  'flocken',
  'brot',
  'chips',
  'wrap',
  'tortilla',
  'marzipan',
  'biskuit',
  'glasur',
  'dekor',
  'schoko',
  'rum',
  'likoer',
  'lachs',
  'haehnchen',
];

function hasWord(haystack: string, word: string): boolean {
  const re = new RegExp(`(?:^| )${word}(?: |$)`);
  return re.test(haystack);
}

function hasSubToken(words: string[], stem: string): boolean {
  if (stem.length < 4) return words.some((w) => w === stem);
  return words.some((w) => w.includes(stem) || (w.length >= 4 && stem.includes(w)));
}

function stripSpecificsFromStep(stepNorm: string, specifics: string[]): string {
  let cleaned = stepNorm;
  for (const spec of specifics) {
    cleaned = cleaned.replace(new RegExp(spec + '[a-z]*', 'g'), ' ');
  }
  return cleaned;
}

/**
 * Finds indices of ingredients likely referenced in a given recipe step.
 * Designed for German recipes (handles umlauts, plurals, compounds, and ingredient groups).
 */
export function findStepIngredientIndices(stepText: string, ingredients: Ingredient[]): number[] {
  const stepNorm = normalize(stepText);
  const stepPlain = stripUmlautPlain(stepText);
  if (!stepNorm) return [];

  const stepWords = stepNorm.split(' ').filter(Boolean);
  const stepPlainWords = stepPlain.split(' ').filter(Boolean);
  const matched = new Set<number>();

  // Check if a step explicitly refers to an ingredient group (e.g. "Zutaten für das Dressing", "alle Toppings")
  const matchedGroups = new Set<string>();
  const uniqueGroups = Array.from(
    new Set(ingredients.map((i) => i.group).filter((g): g is string => Boolean(g)))
  );
  for (const grp of uniqueGroups) {
    const grpTokens = normalize(grp)
      .split(' ')
      .filter((t) => t.length >= 4 && !STOPWORDS.has(t));
    for (const tok of grpTokens) {
      const stem = stemGerman(tok);
      // Only match whole group if step mentions the group name AND implies using a multi-ingredient sub-group (e.g. "Zutaten für das Dressing", "alle Toppings", "Verzierung")
      if (
        hasSubToken(stepWords, stem) &&
        /(dressing|dip|glasur|verzierung|topping|toppings|garnieren)/.test(tok) &&
        /(zutaten|alles|alle|fuer das|fuer den|fuer die|uebrigen|restlichen|verzieren|toppen|toppings|dressing|dip|glasur)/.test(
          stepNorm
        )
      ) {
        matchedGroups.add(grp);
      }
    }
  }

  ingredients.forEach((ing, idx) => {
    const nameNorm = normalize(ing.name);
    const namePlain = stripUmlautPlain(ing.name);
    if (!nameNorm) return;

    // 1. Exact phrase match
    if (nameNorm.length >= 4 && stepNorm.includes(nameNorm)) {
      matched.add(idx);
      return;
    }

    // 2. Special short German words: Ei/Eier, Öl, Rum
    if (hasWord(nameNorm, 'ei') || hasWord(nameNorm, 'eier')) {
      if (/\b(ei|eier|eiern|eigelb|eiweiss)\b/.test(stepNorm)) {
        matched.add(idx);
      }
      return;
    }
    if (hasWord(nameNorm, 'rum')) {
      if (/\b(rum|rumfruechte)\b/.test(stepNorm)) {
        matched.add(idx);
        return;
      }
    }
    if (hasWord(nameNorm, 'oel')) {
      // Only match plain "Öl" if step mentions generic "öl" (or if no more specific oil is named)
      const cleaned = stripSpecificsFromStep(
        stepNorm,
        SPECIFIC_COMPOUNDS.find((c) => c.base === 'oel')!.specifics
      );
      if (/\boel\b/.test(cleaned) || (stepWords.some((w) => w.endsWith('oel')) && !ingredients.some((other, j) => j !== idx && normalize(other.name).includes('oel')))) {
        matched.add(idx);
        return;
      }
    }

    // 3. Specific-vs-generic guard (e.g., step mentions "Puderzucker" -> don't match plain "Zucker")
    const isPlainBase = SPECIFIC_COMPOUNDS.find((c) => nameNorm === c.base || hasWord(nameNorm, c.base));
    let effectiveStepNorm = stepNorm;
    let effectiveStepWords = stepWords;
    if (isPlainBase && !isPlainBase.specifics.some((s) => nameNorm.includes(s))) {
      effectiveStepNorm = stripSpecificsFromStep(stepNorm, isPlainBase.specifics);
      effectiveStepWords = effectiveStepNorm.split(' ').filter(Boolean);
    }

    // Special guard for "Zimt & Zucker" / "Zimt und Zucker" so plain "Zucker" in dough steps doesn't match topping
    if (nameNorm.includes('zimt') && nameNorm.includes('zucker')) {
      if (stepNorm.includes('zimt')) {
        matched.add(idx);
      }
      return;
    }

    // 4. Meaningful tokens from ingredient name
    const tokens = nameNorm
      .split(' ')
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
    const plainTokens = namePlain
      .split(' ')
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t));

    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      const stem = stemGerman(tok);
      if (hasSubToken(effectiveStepWords, stem)) {
        matched.add(idx);
        return;
      }
      const pTok = plainTokens[t];
      if (pTok) {
        const pStem = stemGerman(pTok);
        if (hasSubToken(stepPlainWords, pStem) && (!isPlainBase || hasSubToken(effectiveStepWords, stem))) {
          matched.add(idx);
          return;
        }
      }
    }

    // 5. Culinary suffix/root extraction from German compounds (e.g. "Aprikosenmarmelade" -> "marmelade", "Marzipanrohmasse" -> "marzipan", "Biskuitteig" -> "biskuit")
    for (const root of CULINARY_SUFFIX_ROOTS) {
      if (nameNorm.includes(root) || namePlain.includes(root)) {
        // Respect specific-vs-generic guard for roots like oel/essig/sauce/tomat
        const guard = SPECIFIC_COMPOUNDS.find((c) => root.includes(c.base));
        if (guard) {
          // If step mentions a DIFFERENT specific compound (e.g. step says "Sesamöl", ing is "Olivenöl"), do NOT match via generic root!
          const stepHasDifferentSpecific = guard.specifics.some(
            (s) => stepNorm.includes(s) && !nameNorm.includes(s)
          );
          if (stepHasDifferentSpecific) continue;
        }
        if (hasSubToken(stepWords, root) || hasSubToken(stepPlainWords, root)) {
          matched.add(idx);
          return;
        }
      }
    }

    // 6. Synonym match
    for (const group of SYNONYM_GROUPS) {
      const ingInGroup = group.some((syn) => nameNorm.includes(syn) || namePlain.includes(syn));
      if (!ingInGroup) continue;
      const stepInGroup = group.some(
        (syn) => hasSubToken(stepWords, syn) || hasSubToken(stepPlainWords, syn)
      );
      if (stepInGroup) {
        matched.add(idx);
        return;
      }
    }

    // 7. Group-level reference match
    if (ing.group && matchedGroups.has(ing.group)) {
      matched.add(idx);
    }
  });

  return Array.from(matched).sort((a, b) => a - b);
}
