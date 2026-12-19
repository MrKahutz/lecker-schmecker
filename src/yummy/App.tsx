import { useEffect, useMemo, useState } from 'react';
import {
  BookHeart,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  Dices,
  Layers,
  Lightbulb,
  Monitor,
  Moon,
  Refrigerator,
  Search,
  ShoppingBag,
  Sun,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { loadDrinks, loadGittiRecipes, loadIdeas, loadYummyRecipes } from '../shared/data';
import { resolveAsset } from '../shared/pwa';
import { playTimerChime, stopTimerVibration, unlockTimerAudio } from '../shared/timers';
import type { Drink, MealIdea, Recipe, YummyCategory } from '../shared/types';
import { aggregateIngredients, drinkToShoppingIngredients } from '../shared/units';
import { DrinksView } from './components/DrinksView';
import { IdeasView } from './components/IdeasView';
import { PantryFinder } from './components/PantryFinder';
import { PlannerView } from './components/PlannerView';
import { RandomDice } from './components/RandomDice';
import { YummyRecipeDetail } from './components/RecipeDetail';
import { ShoppingListView } from './components/ShoppingListView';
import { SwipeView, type SwipeItem } from './components/SwipeView';
import { TimerDock } from './components/TimerDock';
import {
  WEEK_DAYS,
  type CustomShoppingItem,
  type DirectShoppingSource,
  type LiveTimer,
  type PlannedMeal,
  type WeekDay,
  type YummyTab,
} from './types';

type ModePref = 'light' | 'dark' | 'system';

const MODE_KEY = 'yummy-mode-pref-v2';
const PLAN_KEY = 'yummy-week-plan-v2';
const SHOP_SOURCES_KEY = 'yummy-shop-sources-v1';
const SHOP_CHECKED_KEY = 'yummy-shop-checked-v2';
const SHOP_CUSTOM_KEY = 'yummy-shop-custom-v2';

const CATEGORY_ORDER: YummyCategory[] = [
  'Hauptgericht',
  'Suppe',
  'Salat',
  'Beilage',
  'Frühstück',
  'Backen',
  'Plätzchen',
  'Eis',
  'Dessert',
  'Sonstiges',
];

function readModePref(): ModePref {
  try {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // ignore
  }
  return 'system';
}

function getSystemMode(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function loadInitialPlan(
  validRecipeIds: Set<string>,
  validIdeaIds: Set<string>
): PlannedMeal[] {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlannedMeal[];
      return parsed.filter((p) =>
        p.kind === 'idea' ? validIdeaIds.has(p.recipeId) : validRecipeIds.has(p.recipeId)
      );
    }
  } catch {
    // ignore
  }
  return [];
}

function loadInitialChecked(): Set<string> {
  try {
    const raw = localStorage.getItem(SHOP_CHECKED_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    // ignore
  }
  return new Set();
}

function loadInitialCustom(): CustomShoppingItem[] {
  try {
    const raw = localStorage.getItem(SHOP_CUSTOM_KEY);
    if (raw) return JSON.parse(raw) as CustomShoppingItem[];
  } catch {
    // ignore
  }
  return [];
}

function loadInitialDirectSources(
  validRecipeIds: Set<string>,
  validDrinkIds: Set<string>
): DirectShoppingSource[] {
  try {
    const raw = localStorage.getItem(SHOP_SOURCES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DirectShoppingSource[];
      return parsed.filter((s) =>
        s.kind === 'recipe' ? validRecipeIds.has(s.itemId) : validDrinkIds.has(s.itemId)
      );
    }
  } catch {
    // ignore
  }
  return [];
}

export default function App() {
  const yummyRecipes = useMemo(() => loadYummyRecipes(), []);
  const gittiRecipes = useMemo(() => loadGittiRecipes(), []);
  const allRecipes = useMemo(
    () => [...yummyRecipes, ...gittiRecipes],
    [yummyRecipes, gittiRecipes]
  );
  const validRecipeIds = useMemo(() => new Set(allRecipes.map((r) => r.id)), [allRecipes]);
  const drinks = useMemo(() => loadDrinks(), []);
  const validDrinkIds = useMemo(() => new Set(drinks.map((d) => d.id)), [drinks]);
  const ideas = useMemo(() => loadIdeas(), []);
  const validIdeaIds = useMemo(() => new Set(ideas.map((i) => i.id)), [ideas]);

  const [modePref, setModePref] = useState<ModePref>(() => readModePref());
  const [systemMode, setSystemMode] = useState<'light' | 'dark'>(() => getSystemMode());
  const resolvedMode = modePref === 'system' ? systemMode : modePref;

  const [tab, setTab] = useState<YummyTab>('rezepte');
  const [recipeSection, setRecipeSection] = useState<'rezepte' | 'ideen' | 'swipe'>('rezepte');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    return hash || null;
  });

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('Alle');
  const [gittiQuery, setGittiQuery] = useState('');

  const [pantryOpen, setPantryOpen] = useState(false);
  const [diceOpen, setDiceOpen] = useState(false);
  const [diceStartWithIdeas, setDiceStartWithIdeas] = useState(false);

  const [plan, setPlan] = useState<PlannedMeal[]>(() =>
    loadInitialPlan(validRecipeIds, validIdeaIds)
  );
  const [directShop, setDirectShop] = useState<DirectShoppingSource[]>(() =>
    loadInitialDirectSources(validRecipeIds, validDrinkIds)
  );
  const [checkedShop, setCheckedShop] = useState<Set<string>>(() => loadInitialChecked());
  const [customShop, setCustomShop] = useState<CustomShoppingItem[]>(() => loadInitialCustom());
  const [timers, setTimers] = useState<LiveTimer[]>([]);
  const [quickPlannedId, setQuickPlannedId] = useState<string | null>(null);

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemMode(e.matches ? 'dark' : 'light');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = resolvedMode;
    root.dataset.modePref = modePref;
    root.style.colorScheme = resolvedMode;
    const meta = document.getElementById('yummy-theme-color');
    if (meta) {
      meta.setAttribute('content', resolvedMode === 'dark' ? '#151412' : '#f8f6f1');
    }
    try {
      localStorage.setItem(MODE_KEY, modePref);
    } catch {
      // ignore
    }
  }, [modePref, resolvedMode]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    } catch {
      // ignore
    }
  }, [plan]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOP_CHECKED_KEY, JSON.stringify(Array.from(checkedShop)));
    } catch {
      // ignore
    }
  }, [checkedShop]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOP_CUSTOM_KEY, JSON.stringify(customShop));
    } catch {
      // ignore
    }
  }, [customShop]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOP_SOURCES_KEY, JSON.stringify(directShop));
    } catch {
      // ignore
    }
  }, [directShop]);

  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      setSelectedRecipeId(hash || null);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const hasRunningTimers = timers.some((t) => t.running && !t.done);
  const hasRingingTimers = timers.some((t) => t.done && !t.muted);

  useEffect(() => {
    if (!hasRunningTimers) return;
    const syncTimers = () => {
      const now = Date.now();
      let chimeNeeded = false;
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.done) return t;
          const next = t.endsAt
            ? Math.max(0, Math.ceil((t.endsAt - now) / 1000))
            : Math.max(0, t.remainingSeconds - 1);
          if (next <= 0) {
            chimeNeeded = true;
            return {
              ...t,
              remainingSeconds: 0,
              endsAt: undefined,
              running: false,
              done: true,
              muted: false,
            };
          }
          return next === t.remainingSeconds ? t : { ...t, remainingSeconds: next };
        })
      );
      if (chimeNeeded) playTimerChime();
    };
    const id = window.setInterval(syncTimers, 500);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncTimers();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [hasRunningTimers]);

  useEffect(() => {
    if (!hasRingingTimers) return;
    const id = window.setInterval(() => {
      playTimerChime();
    }, 3500);
    return () => {
      window.clearInterval(id);
      stopTimerVibration();
    };
  }, [hasRingingTimers]);

  const startTimer = (seconds: number, label: string, recipeTitle: string) => {
    unlockTimerAudio();
    setTimers((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        recipeTitle,
        totalSeconds: seconds,
        remainingSeconds: seconds,
        endsAt: Date.now() + seconds * 1000,
        running: true,
        done: false,
        muted: false,
      },
    ]);
  };

  const openRecipe = (id: string) => {
    window.location.hash = `#${id}`;
    setSelectedRecipeId(id);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const closeRecipe = () => {
    window.history.pushState(null, '', window.location.pathname);
    setSelectedRecipeId(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const addToPlan = (day: WeekDay, recipeId: string, servings: number) => {
    setPlan((prev) => [
      ...prev,
      {
        entryId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        day,
        kind: 'recipe',
        recipeId,
        servings,
      },
    ]);
  };

  const addIdeaToPlan = (day: WeekDay, ideaId: string) => {
    setPlan((prev) => [
      ...prev,
      {
        entryId: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        day,
        kind: 'idea',
        recipeId: ideaId,
        servings: 2,
      },
    ]);
  };

  const quickAddToNextFreeDay = (recipe: Recipe) => {
    const usedDays = new Set(plan.map((p) => p.day));
    const freeDay = WEEK_DAYS.find((d) => !usedDays.has(d)) ?? 'Montag';
    addToPlan(freeDay, recipe.id, recipe.servings);
    setQuickPlannedId(recipe.id);
    window.setTimeout(() => setQuickPlannedId(null), 1600);
  };

  const quickAddIdeaToNextFreeDay = (idea: MealIdea) => {
    const usedDays = new Set(plan.map((p) => p.day));
    const freeDay = WEEK_DAYS.find((d) => !usedDays.has(d)) ?? 'Montag';
    addIdeaToPlan(freeDay, idea.id);
  };

  const planManySwipeItems = (items: SwipeItem[]) => {
    setPlan((prev) => {
      const usedDays = new Set(prev.map((p) => p.day));
      const freeDays = WEEK_DAYS.filter((d) => !usedDays.has(d));
      const additions: PlannedMeal[] = items.map((item, idx) => {
        const day = freeDays[idx] ?? WEEK_DAYS[idx % WEEK_DAYS.length];
        if (item.kind === 'recipe') {
          return {
            entryId: `swipe-r-${Date.now()}-${idx}`,
            day,
            kind: 'recipe',
            recipeId: item.recipe.id,
            servings: item.recipe.servings,
          };
        }
        return {
          entryId: `swipe-i-${Date.now()}-${idx}`,
          day,
          kind: 'idea',
          recipeId: item.idea.id,
          servings: 2,
        };
      });
      return [...prev, ...additions];
    });
  };

  const addManyRecipesToShopping = (recipesToAdd: Recipe[]) => {
    setDirectShop((prev) => {
      const addIds = new Set(recipesToAdd.map((r) => r.id));
      const rest = prev.filter((s) => !(s.kind === 'recipe' && addIds.has(s.itemId)));
      const now = Date.now();
      const nextEntries: DirectShoppingSource[] = recipesToAdd.map((r, idx) => ({
        entryId: `r-${r.id}-${now}-${idx}`,
        kind: 'recipe',
        itemId: r.id,
        factor: 1,
        scaleLabel: `${r.servings} ${r.servingsLabel ?? 'Port'}`,
      }));
      return [...rest, ...nextEntries];
    });
  };

  const autoFillWeek = () => {
    const mealCats = new Set(['Hauptgericht', 'Suppe', 'Salat', 'Hauptgerichte', 'Suppen & Eintöpfe']);
    const pool = allRecipes.filter((r) => mealCats.has(r.category));
    if (pool.length === 0) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const picks: PlannedMeal[] = WEEK_DAYS.slice(0, 5).map((day, idx) => {
      const r = shuffled[idx % shuffled.length];
      return {
        entryId: `auto-${Date.now()}-${idx}`,
        day,
        recipeId: r.id,
        servings: r.servings,
      };
    });
    setPlan(picks);
    setCheckedShop(new Set());
  };

  const addRecipeToShopping = (
    recipe: Recipe,
    factor = 1,
    scaleLabel?: string,
    excludedIndices?: number[]
  ) => {
    setDirectShop((prev) => {
      const rest = prev.filter((s) => !(s.kind === 'recipe' && s.itemId === recipe.id));
      return [
        ...rest,
        {
          entryId: `r-${recipe.id}-${Date.now()}`,
          kind: 'recipe',
          itemId: recipe.id,
          factor,
          scaleLabel:
            scaleLabel ??
            `${Math.max(1, Math.round(recipe.servings * factor))} ${recipe.servingsLabel ?? 'Port'}`,
          excludedIndices:
            excludedIndices && excludedIndices.length > 0 ? excludedIndices : undefined,
        },
      ];
    });
  };

  const removeRecipeFromShopping = (recipeId: string) => {
    setDirectShop((prev) => prev.filter((s) => !(s.kind === 'recipe' && s.itemId === recipeId)));
  };

  const toggleRecipeShopping = (recipe: Recipe) => {
    const exists = directShop.some((s) => s.kind === 'recipe' && s.itemId === recipe.id);
    if (exists) removeRecipeFromShopping(recipe.id);
    else addRecipeToShopping(recipe, 1);
  };

  const addDrinkToShopping = (
    drink: Drink,
    glasses = 1,
    excludedIndices?: number[]
  ) => {
    setDirectShop((prev) => {
      const rest = prev.filter((s) => !(s.kind === 'drink' && s.itemId === drink.id));
      const isBatch =
        drink.title.toLowerCase().includes('likör') ||
        (drink.tags ?? []).includes('Likör');
      const scaleLabel =
        drink.category === 'Wein'
          ? '1 Flasche'
          : isBatch
            ? glasses === 1
              ? '1 Rezept'
              : `${glasses}× Rezept`
            : `${glasses} ${glasses === 1 ? 'Glas' : 'Gläser'}`;
      return [
        ...rest,
        {
          entryId: `d-${drink.id}-${Date.now()}`,
          kind: 'drink',
          itemId: drink.id,
          factor: drink.category === 'Wein' ? 1 : glasses,
          scaleLabel,
          excludedIndices:
            excludedIndices && excludedIndices.length > 0 ? excludedIndices : undefined,
        },
      ];
    });
  };

  const removeDrinkFromShopping = (drinkId: string) => {
    setDirectShop((prev) => prev.filter((s) => !(s.kind === 'drink' && s.itemId === drinkId)));
  };

  const shoppingRecipeIds = useMemo(
    () => new Set(directShop.filter((s) => s.kind === 'recipe').map((s) => s.itemId)),
    [directShop]
  );

  const shoppingDrinkIds = useMemo(
    () => new Set(directShop.filter((s) => s.kind === 'drink').map((s) => s.itemId)),
    [directShop]
  );

  const selectedRecipe = useMemo(
    () => allRecipes.find((r) => r.id === selectedRecipeId) ?? null,
    [allRecipes, selectedRecipeId]
  );

  const openShoppingCount = useMemo(() => {
    const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
    const drinkMap = new Map(drinks.map((d) => [d.id, d]));
    const raw: { ingredient: Recipe['ingredients'][number]; factor: number; recipeTitle: string }[] =
      [];
    for (const p of plan) {
      if (p.kind === 'idea') continue;
      const r = recipeMap.get(p.recipeId);
      if (!r) continue;
      for (const ing of r.ingredients) {
        raw.push({ ingredient: ing, factor: p.servings / r.servings, recipeTitle: r.title });
      }
    }
    for (const src of directShop) {
      if (src.kind === 'recipe') {
        const r = recipeMap.get(src.itemId);
        if (!r) continue;
        const excluded = src.excludedIndices ? new Set(src.excludedIndices) : null;
        r.ingredients.forEach((ing, idx) => {
          if (excluded?.has(idx)) return;
          raw.push({ ingredient: ing, factor: src.factor, recipeTitle: r.title });
        });
      } else {
        const d = drinkMap.get(src.itemId);
        if (!d) continue;
        const ings = drinkToShoppingIngredients(d, src.excludedIndices);
        const factor = d.category === 'Wein' ? 1 : src.factor;
        for (const ing of ings) {
          raw.push({ ingredient: ing, factor, recipeTitle: d.title });
        }
      }
    }
    const agg = aggregateIngredients(raw);
    return (
      agg.filter((i) => !checkedShop.has(i.key)).length +
      customShop.filter((c) => !c.checked).length
    );
  }, [allRecipes, drinks, plan, directShop, checkedShop, customShop]);

  const availableFilters = useMemo(() => {
    const presentCats = new Set(yummyRecipes.map((r) => r.category));
    const list: string[] = ['Alle', 'Schnell', 'Veggie'];
    for (const c of CATEGORY_ORDER) {
      if (presentCats.has(c)) list.push(c);
    }
    return list;
  }, [yummyRecipes]);

  const filteredYummy = useMemo(() => {
    const q = query.trim().toLowerCase();
    return yummyRecipes.filter((r) => {
      const mins = r.prepMinutes + (r.cookMinutes ?? 0);
      if (activeFilter === 'Schnell' && mins > 30) return false;
      if (activeFilter === 'Veggie' && !r.veggie) return false;
      if (
        activeFilter !== 'Alle' &&
        activeFilter !== 'Schnell' &&
        activeFilter !== 'Veggie' &&
        r.category !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.subtitle ?? '').toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.sourceNote ?? '').toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q)) ||
        (r.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [yummyRecipes, query, activeFilter]);

  const filteredGitti = useMemo(() => {
    const q = gittiQuery.trim().toLowerCase();
    if (!q) return gittiRecipes;
    return gittiRecipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
    );
  }, [gittiRecipes, gittiQuery]);

  const navItems: {
    id: YummyTab;
    label: string;
    mobileLabel: string;
    icon: typeof UtensilsCrossed;
    badge?: number;
  }[] = [
    { id: 'rezepte', label: 'Rezepte', mobileLabel: 'Rezepte', icon: UtensilsCrossed },
    { id: 'planer', label: 'Planer', mobileLabel: 'Planer', icon: CalendarDays, badge: plan.length || undefined },
    { id: 'einkauf', label: 'Einkauf', mobileLabel: 'Einkauf', icon: ShoppingBag, badge: openShoppingCount || undefined },
    { id: 'drinks', label: 'Drinks', mobileLabel: 'Drinks', icon: Wine },
    { id: 'gitti', label: 'Gittis Klassiker', mobileLabel: 'Gitti', icon: BookHeart },
  ];

  const renderRecipeCards = (list: Recipe[], featured = false) => (
    <div className={`y-grid ${featured && list.length >= 3 ? 'has-featured' : ''}`}>
      {list.map((recipe) => {
        const mins = recipe.prepMinutes + (recipe.cookMinutes ?? 0);
        const justAdded = quickPlannedId === recipe.id;
        return (
          <article key={recipe.id} className="y-card">
            <div className="y-card-media" onClick={() => openRecipe(recipe.id)}>
              {recipe.image ? (
                <img src={resolveAsset(recipe.image)} alt={recipe.title} loading="lazy" />
              ) : (
                <div className="y-media-fallback">
                  <UtensilsCrossed size={22} strokeWidth={1.5} />
                  <span className="y-media-fallback-title">{recipe.title}</span>
                </div>
              )}
              {recipe.image && recipe.aiGeneratedImage && (
                <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                  KI-Bild
                </span>
              )}
            </div>
            <div className="y-card-body">
              <div className="y-card-meta">
                <span>{recipe.category}</span>
                {mins > 0 && (
                  <>
                    <span>·</span>
                    <span className="y-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={14} strokeWidth={1.6} />
                      {mins} Min
                    </span>
                  </>
                )}
                {recipe.veggie && <span>· Veggie</span>}
              </div>

              <button
                type="button"
                className="y-card-title-btn"
                onClick={() => openRecipe(recipe.id)}
              >
                <h2 className="y-card-title">{recipe.title}</h2>
              </button>

              {recipe.subtitle && <p className="y-card-sub">{recipe.subtitle}</p>}

              {recipe.tags && recipe.tags.length > 0 && (
                <div className="y-featured-tags">
                  {recipe.tags.slice(0, 4).map((tag) => (
                    <span key={tag} className="y-featured-tag">
                      {tag}
                    </span>
                  ))}
                  <span className="y-featured-tag y-mono">
                    {recipe.ingredients.length} Zutaten
                  </span>
                </div>
              )}

              <div className="y-card-foot">
                <span className="y-tag-quiet">
                  {recipe.servings} {recipe.servingsLabel ?? 'Port'}
                  {recipe.bakingPan ? ' · Backform' : ''}
                </span>
                <div className="y-card-actions">
                  <button
                    type="button"
                    className={`y-btn y-btn-sm ${shoppingRecipeIds.has(recipe.id) ? 'y-btn-confirm' : ''}`}
                    onClick={() => toggleRecipeShopping(recipe)}
                  >
                    {shoppingRecipeIds.has(recipe.id) ? (
                      <Check size={14} strokeWidth={2} />
                    ) : (
                      <ShoppingBag size={14} strokeWidth={1.6} />
                    )}
                    {shoppingRecipeIds.has(recipe.id) ? 'Auf Liste' : 'Liste'}
                  </button>
                  <button
                    type="button"
                    className={`y-icon-btn ${justAdded ? 'y-btn-confirm' : ''}`}
                    style={{ width: 32, height: 32 }}
                    aria-label={justAdded ? 'Im Wochenplan' : `${recipe.title} in Wochenplan`}
                    title={justAdded ? 'Eingeplant' : 'In Wochenplan'}
                    onClick={() => quickAddToNextFreeDay(recipe)}
                  >
                    {justAdded ? (
                      <Check size={14} strokeWidth={2} />
                    ) : (
                      <CalendarPlus size={14} strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <>
      <header className="y-header">
        <div className="y-header-inner">
          <button
            type="button"
            className="y-brand-btn"
            onClick={() => {
              closeRecipe();
              setTab('rezepte');
            }}
          >
            <img
              className="y-brand-icon"
              src={resolveAsset('yummy/icons/icon.svg')}
              alt=""
              aria-hidden="true"
            />
            <span className="y-brand-word">Yummy</span>
          </button>

          <nav className="y-desktop-nav" aria-label="Hauptnavigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = !selectedRecipe && tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`y-nav-pill ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    closeRecipe();
                    setTab(item.id);
                  }}
                >
                  <Icon size={16} strokeWidth={1.6} />
                  <span className="y-nav-label-full">{item.label}</span>
                  <span className="y-nav-label-short">{item.mobileLabel}</span>
                  {item.badge !== undefined && (
                    <span className="y-count-quiet">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            className="y-icon-btn y-mode-compact-btn"
            title={resolvedMode === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
            aria-label={resolvedMode === 'dark' ? 'Zu hellem Modus wechseln' : 'Zu dunklem Modus wechseln'}
            onClick={() => setModePref(resolvedMode === 'dark' ? 'light' : 'dark')}
          >
            <span className="icon-morph-stack" aria-hidden="true">
              <Sun size={16} strokeWidth={1.6} className={resolvedMode === 'light' ? 'is-visible' : 'is-hidden'} />
              <Moon size={16} strokeWidth={1.6} className={resolvedMode === 'dark' ? 'is-visible' : 'is-hidden'} />
            </span>
          </button>

          <div className="y-mode-switch" role="group" aria-label="Farbmodus">
            <button
              type="button"
              className={`y-mode-btn ${modePref === 'light' ? 'is-active' : ''}`}
              aria-pressed={modePref === 'light'}
              title="Hell"
              aria-label="Heller Modus"
              onClick={() => setModePref('light')}
            >
              <Sun size={14} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              className={`y-mode-btn ${modePref === 'dark' ? 'is-active' : ''}`}
              aria-pressed={modePref === 'dark'}
              title="Dunkel"
              aria-label="Dunkler Modus"
              onClick={() => setModePref('dark')}
            >
              <Moon size={14} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              className={`y-mode-btn ${modePref === 'system' ? 'is-active' : ''}`}
              aria-pressed={modePref === 'system'}
              title="System"
              aria-label="Systemmodus"
              onClick={() => setModePref('system')}
            >
              <Monitor size={14} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>

      <main className="y-main">
        {selectedRecipe ? (
          <div className="y-view-fade" key={`recipe-${selectedRecipe.id}`}>
            <YummyRecipeDetail
              recipe={selectedRecipe}
              inShoppingList={shoppingRecipeIds.has(selectedRecipe.id)}
              onBack={closeRecipe}
              onStartTimer={startTimer}
              onAddToPlan={addToPlan}
              onAddToShopping={(factor, scaleLabel, excludedIndices) =>
                addRecipeToShopping(selectedRecipe, factor, scaleLabel, excludedIndices)
              }
              onRemoveFromShopping={() => removeRecipeFromShopping(selectedRecipe.id)}
              onGoToShopping={() => {
                closeRecipe();
                setTab('einkauf');
              }}
            />
          </div>
        ) : tab === 'rezepte' ? (
          <section className="y-view-fade" key="tab-rezepte">
            <div className="y-page-head">
              <div>
                <p className="y-eyebrow">
                  {recipeSection === 'rezepte'
                    ? `${filteredYummy.length} von ${yummyRecipes.length} Rezepten`
                    : recipeSection === 'ideen'
                      ? `${ideas.length} Inspirations-Ideen`
                      : 'Rechts merken · Links weiter'}
                </p>
                <h1 className="y-page-title">
                  {recipeSection === 'rezepte'
                    ? 'Heute auf dem Tisch'
                    : recipeSection === 'ideen'
                      ? 'Ideen für die Woche'
                      : 'Rezept-Swipe'}
                </h1>
                {recipeSection !== 'swipe' && (
                  <p className="y-page-sub">
                    {recipeSection === 'rezepte'
                      ? 'Hauptgerichte, Backen, Eis und Lieblingsrezepte'
                      : 'Gerichte ohne festes Rezept – zum Stöbern und direkten Einplanen'}
                  </p>
                )}
              </div>
              {recipeSection !== 'swipe' && (
                <div className="y-actions-row">
                  <button type="button" className="y-btn" onClick={() => setPantryOpen(true)}>
                    <Refrigerator size={16} strokeWidth={1.6} />
                    Zutaten-Finder
                  </button>
                  <button
                    type="button"
                    className="y-btn y-btn-primary"
                    onClick={() => {
                      setDiceStartWithIdeas(recipeSection === 'ideen');
                      setDiceOpen(true);
                    }}
                  >
                    <Dices size={16} strokeWidth={1.6} />
                    Zufalls-Würfel
                  </button>
                </div>
              )}
            </div>

            <div className="y-sub-tabs" role="tablist" aria-label="Bereich wählen">
              <button
                type="button"
                role="tab"
                aria-selected={recipeSection === 'rezepte'}
                className={`y-sub-tab ${recipeSection === 'rezepte' ? 'is-active' : ''}`}
                onClick={() => setRecipeSection('rezepte')}
              >
                <UtensilsCrossed size={15} strokeWidth={1.6} />
                Rezepte
                <span className="y-count-quiet">{yummyRecipes.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={recipeSection === 'ideen'}
                className={`y-sub-tab ${recipeSection === 'ideen' ? 'is-active' : ''}`}
                onClick={() => setRecipeSection('ideen')}
              >
                <Lightbulb size={15} strokeWidth={1.6} />
                Ideen
                <span className="y-count-quiet">{ideas.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={recipeSection === 'swipe'}
                className={`y-sub-tab ${recipeSection === 'swipe' ? 'is-active' : ''}`}
                onClick={() => setRecipeSection('swipe')}
              >
                <Layers size={15} strokeWidth={1.6} />
                Swipe
              </button>
            </div>

            {recipeSection === 'swipe' ? (
              <SwipeView
                yummyRecipes={yummyRecipes}
                gittiRecipes={gittiRecipes}
                ideas={ideas}
                shoppingRecipeIds={shoppingRecipeIds}
                onOpenRecipe={openRecipe}
                onQuickPlanRecipe={quickAddToNextFreeDay}
                onQuickPlanIdea={quickAddIdeaToNextFreeDay}
                onToggleRecipeShopping={toggleRecipeShopping}
                onPlanMany={planManySwipeItems}
                onAddManyToShopping={addManyRecipesToShopping}
                onGoToPlanner={() => setTab('planer')}
                onGoToShopping={() => setTab('einkauf')}
              />
            ) : recipeSection === 'ideen' ? (
              <IdeasView ideas={ideas} onAddIdeaToPlan={addIdeaToPlan} />
            ) : (
              <>
                <div className="y-toolbar">
                  <div className="y-search-box">
                    <Search className="y-search-icon" size={16} strokeWidth={1.6} />
                    <input
                      type="search"
                      className="y-input"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Suche nach Gericht, Zutat, Quelle oder Tag"
                    />
                  </div>
                </div>

                <div className="y-chips is-scroll-rail">
                  {availableFilters.map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`y-chip ${activeFilter === f ? 'is-active' : ''}`}
                      onClick={() => setActiveFilter(f)}
                    >
                      {f === 'Schnell' ? 'Unter 30 Min' : f}
                    </button>
                  ))}
                </div>

                {filteredYummy.length === 0 ? (
                  <div className="y-panel y-empty-panel">
                    <p style={{ margin: '0 0 16px', color: 'var(--ink-secondary)' }}>
                      Keine Treffer für diese Auswahl
                    </p>
                    <button
                      type="button"
                      className="y-btn"
                      onClick={() => {
                        setQuery('');
                        setActiveFilter('Alle');
                      }}
                    >
                      Filter zurücksetzen
                    </button>
                  </div>
                ) : (
                  renderRecipeCards(filteredYummy, !query && activeFilter === 'Alle')
                )}
              </>
            )}
          </section>
        ) : tab === 'planer' ? (
          <div className="y-view-fade" key="tab-planer">
            <PlannerView
              plan={plan}
              allRecipes={allRecipes}
              ideas={ideas}
              onAdd={addToPlan}
              onAddIdea={addIdeaToPlan}
              onRemove={(entryId) => setPlan((prev) => prev.filter((p) => p.entryId !== entryId))}
              onUpdateServings={(entryId, servings) =>
                setPlan((prev) =>
                  prev.map((p) => (p.entryId === entryId ? { ...p, servings } : p))
                )
              }
              onClearAll={() => {
                setPlan([]);
                setCheckedShop(new Set());
              }}
              onAutoFillWeek={autoFillWeek}
              onOpenRecipe={openRecipe}
              onGoToShopping={() => setTab('einkauf')}
            />
          </div>
        ) : tab === 'einkauf' ? (
          <div className="y-view-fade" key="tab-einkauf">
            <ShoppingListView
              plan={plan}
              directSources={directShop}
              allRecipes={allRecipes}
              allDrinks={drinks}
              allIdeas={ideas}
              checkedKeys={checkedShop}
              customItems={customShop}
              onToggleKey={(key) =>
                setCheckedShop((prev) => {
                  const next = new Set(prev);
                  if (next.has(key)) next.delete(key);
                  else next.add(key);
                  return next;
                })
              }
              onAddCustom={(name) =>
                setCustomShop((prev) => [
                  ...prev,
                  { id: `c-${Date.now()}`, name, checked: false },
                ])
              }
              onToggleCustom={(id) =>
                setCustomShop((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, checked: !c.checked } : c))
                )
              }
              onRemoveCustom={(id) =>
                setCustomShop((prev) => prev.filter((c) => c.id !== id))
              }
              onRemoveDirectSource={(entryId) =>
                setDirectShop((prev) => prev.filter((s) => s.entryId !== entryId))
              }
              onClearDirectSources={() => setDirectShop([])}
              onClearChecked={() => {
                setCheckedShop(new Set());
                setCustomShop((prev) => prev.map((c) => ({ ...c, checked: false })));
              }}
              onGoToRecipes={() => setTab('rezepte')}
              onGoToDrinks={() => setTab('drinks')}
              onGoToPlanner={() => setTab('planer')}
            />
          </div>
        ) : tab === 'drinks' ? (
          <div className="y-view-fade" key="tab-drinks">
            <DrinksView
              drinks={drinks}
              shoppingDrinkIds={shoppingDrinkIds}
              onAddDrinkToShopping={addDrinkToShopping}
              onRemoveDrinkFromShopping={removeDrinkFromShopping}
              onGoToShopping={() => setTab('einkauf')}
            />
          </div>
        ) : (
          <section className="y-view-fade" key="tab-gitti">
            <div className="y-page-head">
              <div>
                <p className="y-eyebrow">{gittiRecipes.length} Klassiker</p>
                <h1 className="y-page-title">Gittis Klassiker</h1>
                <p className="y-page-sub">
                  Direkt übernehmbar für Wochenplaner, Einkaufsliste und Kochmodus
                </p>
              </div>
            </div>

            {gittiRecipes.length === 0 ? (
              <div className="y-panel y-empty-panel">
                <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
                  Noch keine Rezepte in Gittis Bereich – sobald die ersten Zettel eingepflegt sind, erscheinen sie automatisch auch hier
                </p>
              </div>
            ) : (
              <>
                <div className="y-toolbar" style={{ marginBottom: 24 }}>
                  <div className="y-search-box">
                    <Search className="y-search-icon" size={16} strokeWidth={1.6} />
                    <input
                      type="search"
                      className="y-input"
                      value={gittiQuery}
                      onChange={(e) => setGittiQuery(e.target.value)}
                      placeholder="Suche in Gittis Klassikern"
                    />
                  </div>
                </div>
                {renderRecipeCards(filteredGitti, false)}
              </>
            )}
          </section>
        )}
      </main>

      <nav className="y-bottom-nav" aria-label="Mobile Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = !selectedRecipe && tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`y-bottom-btn ${active ? 'is-active' : ''}`}
              onClick={() => {
                closeRecipe();
                setTab(item.id);
              }}
            >
              <span className="y-bottom-icon">
                <Icon size={18} strokeWidth={1.6} />
              </span>
              <span>{item.mobileLabel}</span>
              {item.badge !== undefined && (
                <span className="y-bottom-dot">{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <TimerDock
        timers={timers}
        onToggle={(id) => {
          unlockTimerAudio();
          const now = Date.now();
          setTimers((prev) =>
            prev.map((t) => {
              if (t.id !== id) return t;
              if (t.running) {
                const rem = t.endsAt
                  ? Math.max(1, Math.ceil((t.endsAt - now) / 1000))
                  : t.remainingSeconds;
                return { ...t, running: false, remainingSeconds: rem, endsAt: undefined };
              }
              return {
                ...t,
                running: true,
                endsAt: now + t.remainingSeconds * 1000,
              };
            })
          );
        }}
        onMute={(id) => {
          stopTimerVibration();
          setTimers((prev) => prev.map((t) => (t.id === id ? { ...t, muted: true } : t)));
        }}
        onAddMinute={(id) => {
          unlockTimerAudio();
          const now = Date.now();
          setTimers((prev) =>
            prev.map((t) => {
              if (t.id !== id) return t;
              const nextRem = t.remainingSeconds + 60;
              return {
                ...t,
                totalSeconds: t.totalSeconds + 60,
                remainingSeconds: nextRem,
                endsAt: now + nextRem * 1000,
                done: false,
                muted: false,
                running: true,
              };
            })
          );
        }}
        onReset={(id) => {
          stopTimerVibration();
          setTimers((prev) =>
            prev.map((t) =>
              t.id === id
                ? {
                    ...t,
                    remainingSeconds: t.totalSeconds,
                    endsAt: undefined,
                    running: false,
                    done: false,
                    muted: false,
                  }
                : t
            )
          );
        }}
        onRemove={(id) => {
          stopTimerVibration();
          setTimers((prev) => prev.filter((t) => t.id !== id));
        }}
      />

      {pantryOpen && (
        <PantryFinder
          recipes={allRecipes}
          onSelectRecipe={openRecipe}
          onClose={() => setPantryOpen(false)}
        />
      )}

      {diceOpen && (
        <RandomDice
          yummyRecipes={yummyRecipes}
          gittiRecipes={gittiRecipes}
          ideas={ideas}
          initialIncludeIdeas={diceStartWithIdeas}
          shoppingRecipeIds={shoppingRecipeIds}
          onOpenRecipe={openRecipe}
          onQuickPlanRecipe={quickAddToNextFreeDay}
          onQuickPlanIdea={quickAddIdeaToNextFreeDay}
          onToggleRecipeShopping={toggleRecipeShopping}
          onClose={() => setDiceOpen(false)}
        />
      )}
    </>
  );
}
