import { useEffect, useMemo, useState } from 'react';
import {
  BookHeart,
  CalendarDays,
  CalendarPlus,
  Clock,
  Dices,
  Moon,
  Refrigerator,
  Search,
  ShoppingBag,
  Sun,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { loadDrinks, loadGittiRecipes, loadYummyRecipes } from '../shared/data';
import { resolveAsset } from '../shared/pwa';
import { playTimerChime } from '../shared/timers';
import type { Recipe, YummyCategory } from '../shared/types';
import { aggregateIngredients } from '../shared/units';
import { DrinksView } from './components/DrinksView';
import { PantryFinder } from './components/PantryFinder';
import { PlannerView } from './components/PlannerView';
import { RandomDice } from './components/RandomDice';
import { YummyRecipeDetail } from './components/RecipeDetail';
import { ShoppingListView } from './components/ShoppingListView';
import { TimerDock } from './components/TimerDock';
import {
  WEEK_DAYS,
  type CustomShoppingItem,
  type LiveTimer,
  type PlannedMeal,
  type WeekDay,
  type YummyTab,
} from './types';

const THEME_KEY = 'yummy-theme-v1';
const PLAN_KEY = 'yummy-week-plan-v1';
const SHOP_CHECKED_KEY = 'yummy-shop-checked-v1';
const SHOP_CUSTOM_KEY = 'yummy-shop-custom-v1';

const YUMMY_FILTERS: ('Alle' | 'Schnell' | 'Veggie' | YummyCategory)[] = [
  'Alle',
  'Schnell',
  'Veggie',
  'Schnelle Küche',
  'Pasta & Bowls',
  'Ofen & Pfanne',
  'Salate & Leichtes',
  'Backen & Süßes',
];

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function loadInitialPlan(): PlannedMeal[] {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (raw) return JSON.parse(raw) as PlannedMeal[];
  } catch {
    // ignore
  }
  // Tasteful starter week so planner & aggregated shopping list work out of the box
  return [
    {
      entryId: 'starter-1',
      day: 'Dienstag',
      recipeId: 'miso-butter-pasta',
      servings: 2,
    },
    {
      entryId: 'starter-2',
      day: 'Donnerstag',
      recipeId: 'ofen-blumenkohl-tahini',
      servings: 2,
    },
  ];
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

export default function App() {
  const yummyRecipes = useMemo(() => loadYummyRecipes(), []);
  const gittiRecipes = useMemo(() => loadGittiRecipes(), []);
  const allRecipes = useMemo(
    () => [...yummyRecipes, ...gittiRecipes],
    [yummyRecipes, gittiRecipes]
  );
  const drinks = useMemo(() => loadDrinks(), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadInitialTheme());
  const [tab, setTab] = useState<YummyTab>('rezepte');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    return hash || null;
  });

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('Alle');
  const [gittiQuery, setGittiQuery] = useState('');

  const [pantryOpen, setPantryOpen] = useState(false);
  const [diceOpen, setDiceOpen] = useState(false);

  const [plan, setPlan] = useState<PlannedMeal[]>(() => loadInitialPlan());
  const [checkedShop, setCheckedShop] = useState<Set<string>>(() => loadInitialChecked());
  const [customShop, setCustomShop] = useState<CustomShoppingItem[]>(() => loadInitialCustom());
  const [timers, setTimers] = useState<LiveTimer[]>([]);
  const [quickPlannedId, setQuickPlannedId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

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
    const onHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      setSelectedRecipeId(hash || null);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Live timer countdown loop
  const hasRunningTimers = timers.some((t) => t.running && !t.done);
  useEffect(() => {
    if (!hasRunningTimers) return;
    const id = window.setInterval(() => {
      let chimeNeeded = false;
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.done) return t;
          const next = t.remainingSeconds - 1;
          if (next <= 0) {
            chimeNeeded = true;
            return { ...t, remainingSeconds: 0, running: false, done: true };
          }
          return { ...t, remainingSeconds: next };
        })
      );
      if (chimeNeeded) playTimerChime();
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasRunningTimers]);

  const startTimer = (seconds: number, label: string, recipeTitle: string) => {
    setTimers((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        recipeTitle,
        totalSeconds: seconds,
        remainingSeconds: seconds,
        running: true,
        done: false,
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
        recipeId,
        servings,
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

  const autoFillWeek = () => {
    const pool = [...yummyRecipes, ...gittiRecipes].filter(
      (r) => r.category !== 'Kuchen & Gebäck' && r.category !== 'Desserts & Süßes' && r.category !== 'Backen & Süßes'
    );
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

  const selectedRecipe = useMemo(
    () => allRecipes.find((r) => r.id === selectedRecipeId) ?? null,
    [allRecipes, selectedRecipeId]
  );

  const openShoppingCount = useMemo(() => {
    const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
    const raw: { ingredient: Recipe['ingredients'][number]; factor: number; recipeTitle: string }[] =
      [];
    for (const p of plan) {
      const r = recipeMap.get(p.recipeId);
      if (!r) continue;
      for (const ing of r.ingredients) {
        raw.push({ ingredient: ing, factor: p.servings / r.servings, recipeTitle: r.title });
      }
    }
    const agg = aggregateIngredients(raw);
    return (
      agg.filter((i) => !checkedShop.has(i.key)).length +
      customShop.filter((c) => !c.checked).length
    );
  }, [allRecipes, plan, checkedShop, customShop]);

  const filteredYummy = useMemo(() => {
    const q = query.trim().toLowerCase();
    return yummyRecipes.filter((r) => {
      const mins = r.prepMinutes + (r.cookMinutes ?? 0);
      if (activeFilter === 'Schnell' && mins > 25) return false;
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

  const navItems: { id: YummyTab; label: string; icon: typeof UtensilsCrossed; badge?: number }[] = [
    { id: 'rezepte', label: 'Rezepte', icon: UtensilsCrossed },
    { id: 'planer', label: 'Planer', icon: CalendarDays, badge: plan.length || undefined },
    { id: 'einkauf', label: 'Einkauf', icon: ShoppingBag, badge: openShoppingCount || undefined },
    { id: 'drinks', label: 'Drinks', icon: Wine },
    { id: 'gitti', label: 'Gittis Klassiker', icon: BookHeart },
  ];

  const renderRecipeCards = (list: Recipe[], featured = false) => (
    <div className={`y-grid ${featured && list.length >= 3 ? 'has-featured' : ''}`}>
      {list.map((recipe) => {
        const mins = recipe.prepMinutes + (recipe.cookMinutes ?? 0);
        const justAdded = quickPlannedId === recipe.id;
        return (
          <article key={recipe.id} className="y-card">
            <div className="y-card-media" onClick={() => openRecipe(recipe.id)}>
              <img src={resolveAsset(recipe.image)} alt={recipe.title} loading="lazy" />
            </div>
            <div className="y-card-body">
              <div className="y-card-meta">
                <span>{recipe.category}</span>
                <span>·</span>
                <span className="y-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={13} strokeWidth={1.75} />
                  {mins} Min.
                </span>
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

              <div className="y-card-foot">
                <span className="y-tag-quiet">
                  {recipe.servings} {recipe.servingsLabel ?? 'Port.'}
                  {recipe.bakingPan ? ' · Backform' : ''}
                </span>
                <button
                  type="button"
                  className={`y-btn y-btn-sm ${justAdded ? 'y-btn-olive' : ''}`}
                  onClick={() => quickAddToNextFreeDay(recipe)}
                >
                  <CalendarPlus size={14} strokeWidth={1.75} />
                  {justAdded ? 'Eingeplant' : 'Planen'}
                </button>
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
            <span className="y-brand-word">Yummy</span>
            <span className="y-brand-dot" aria-hidden="true" />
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
                  <Icon size={16} strokeWidth={1.65} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="y-badge-count">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="y-header-tools">
            <button
              type="button"
              className="y-icon-btn"
              title={theme === 'dark' ? 'Helles Design' : 'Dunkles Design'}
              aria-label={theme === 'dark' ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? (
                <Sun size={17} strokeWidth={1.75} />
              ) : (
                <Moon size={17} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="y-main">
        {selectedRecipe ? (
          <YummyRecipeDetail
            recipe={selectedRecipe}
            onBack={closeRecipe}
            onStartTimer={startTimer}
            onAddToPlan={addToPlan}
          />
        ) : tab === 'rezepte' ? (
          <section>
            <div className="y-page-head">
              <div>
                <h1 className="y-page-title">Heute auf dem Tisch</h1>
                <p className="y-page-sub">
                  Schnelle Feierabendküche, Ofengerichte und Lieblingsrezepte.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="y-btn"
                  onClick={() => setPantryOpen(true)}
                >
                  <Refrigerator size={16} strokeWidth={1.75} />
                  Was hab ich noch da
                </button>
                <button
                  type="button"
                  className="y-btn y-btn-primary"
                  onClick={() => setDiceOpen(true)}
                >
                  <Dices size={16} strokeWidth={1.75} />
                  Zufalls-Würfel
                </button>
              </div>
            </div>

            <div className="y-toolbar">
              <div className="y-search-box">
                <Search className="y-search-icon" size={16} strokeWidth={1.75} />
                <input
                  type="search"
                  className="y-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rezept, Zutat oder Tag suchen"
                />
              </div>
            </div>

            <div className="y-chips">
              {YUMMY_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`y-chip ${activeFilter === f ? 'is-active' : ''}`}
                  onClick={() => setActiveFilter(f)}
                >
                  {f === 'Schnell' ? 'Schnell (≤ 25 Min.)' : f}
                </button>
              ))}
            </div>

            {filteredYummy.length === 0 ? (
              <div className="y-panel" style={{ textAlign: 'center', padding: 36 }}>
                <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)' }}>
                  Keine Treffer für diese Auswahl.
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
          </section>
        ) : tab === 'planer' ? (
          <PlannerView
            plan={plan}
            allRecipes={allRecipes}
            onAdd={addToPlan}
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
        ) : tab === 'einkauf' ? (
          <ShoppingListView
            plan={plan}
            allRecipes={allRecipes}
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
            onClearChecked={() => {
              setCheckedShop(new Set());
              setCustomShop((prev) => prev.map((c) => ({ ...c, checked: false })));
            }}
            onGoToPlanner={() => setTab('planer')}
          />
        ) : tab === 'drinks' ? (
          <DrinksView drinks={drinks} />
        ) : (
          <section>
            <div className="y-page-head">
              <div>
                <h1 className="y-page-title">Gittis Klassiker</h1>
                <p className="y-page-sub">
                  Alle Familienrezepte aus Gittis Kochbuch – direkt einplanbar für Wochenplaner & Einkaufsliste.
                </p>
              </div>
            </div>

            <div className="y-toolbar" style={{ marginBottom: 22 }}>
              <div className="y-search-box">
                <Search className="y-search-icon" size={16} strokeWidth={1.75} />
                <input
                  type="search"
                  className="y-input"
                  value={gittiQuery}
                  onChange={(e) => setGittiQuery(e.target.value)}
                  placeholder="In Gittis Klassikern suchen"
                />
              </div>
            </div>

            {renderRecipeCards(filteredGitti, false)}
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
              <Icon size={20} strokeWidth={1.75} />
              <span>{item.id === 'gitti' ? 'Gitti' : item.label}</span>
              {item.badge !== undefined && (
                <span className="y-bottom-dot">{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <TimerDock
        timers={timers}
        onToggle={(id) =>
          setTimers((prev) =>
            prev.map((t) => (t.id === id ? { ...t, running: !t.running } : t))
          )
        }
        onAddMinute={(id) =>
          setTimers((prev) =>
            prev.map((t) =>
              t.id === id
                ? {
                    ...t,
                    totalSeconds: t.totalSeconds + 60,
                    remainingSeconds: t.remainingSeconds + 60,
                    done: false,
                    running: true,
                  }
                : t
            )
          )
        }
        onReset={(id) =>
          setTimers((prev) =>
            prev.map((t) =>
              t.id === id
                ? { ...t, remainingSeconds: t.totalSeconds, running: false, done: false }
                : t
            )
          )
        }
        onRemove={(id) => setTimers((prev) => prev.filter((t) => t.id !== id))}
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
          onOpenRecipe={openRecipe}
          onAddToPlan={addToPlan}
          onClose={() => setDiceOpen(false)}
        />
      )}
    </>
  );
}
