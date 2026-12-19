import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Heart, Search, ShoppingBag } from 'lucide-react';
import { loadGittiRecipes } from '../shared/data';
import { resolveAsset } from '../shared/pwa';
import { playTimerChime, stopTimerVibration, unlockTimerAudio } from '../shared/timers';
import type { GittiCategory, Recipe } from '../shared/types';
import { aggregateIngredients } from '../shared/units';
import { GittiRecipeDetail } from './components/RecipeDetail';
import { GittiShoppingListView } from './components/ShoppingListView';
import { GittiTimerDock } from './components/TimerDock';
import type { GittiCustomItem, GittiLiveTimer, GittiShoppingSource } from './types';

type FilterTab = 'Alle' | 'Lieblinge' | GittiCategory | 'Register A–Z';

const CATEGORIES: FilterTab[] = [
  'Alle',
  'Lieblinge',
  'Hauptgerichte',
  'Suppen & Eintöpfe',
  'Salate & Beilagen',
  'Kuchen & Gebäck',
  'Desserts & Süßes',
  'Feste & Weihnachten',
  'Register A–Z',
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const FAV_STORAGE_KEY = 'gitti-favorites-v1';
const SHOP_SOURCES_KEY = 'gitti-shop-sources-v1';
const SHOP_CHECKED_KEY = 'gitti-shop-checked-v1';
const SHOP_CUSTOM_KEY = 'gitti-shop-custom-v1';

function loadFavorites(validIds: Set<string>): Set<string> {
  try {
    const raw = localStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed.filter((id) => validIds.has(id)));
  } catch {
    return new Set();
  }
}

function loadShopSources(validIds: Set<string>): GittiShoppingSource[] {
  try {
    const raw = localStorage.getItem(SHOP_SOURCES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GittiShoppingSource[];
    return parsed.filter((s) => validIds.has(s.recipeId));
  } catch {
    return [];
  }
}

function loadShopChecked(): Set<string> {
  try {
    const raw = localStorage.getItem(SHOP_CHECKED_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function loadShopCustom(): GittiCustomItem[] {
  try {
    const raw = localStorage.getItem(SHOP_CUSTOM_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as GittiCustomItem[];
  } catch {
    return [];
  }
}

function normalizeLetter(title: string): string {
  const ch = title.trim().charAt(0).toUpperCase();
  if (ch === 'Ä') return 'A';
  if (ch === 'Ö') return 'O';
  if (ch === 'Ü') return 'U';
  return /[A-Z]/.test(ch) ? ch : '#';
}

export default function App() {
  const recipes = useMemo(() => loadGittiRecipes(), []);
  const validIds = useMemo(() => new Set(recipes.map((r) => r.id)), [recipes]);
  const [activeTab, setActiveTab] = useState<FilterTab>('Alle');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    return hash || null;
  });
  const [favorites, setFavorites] = useState<Set<string>>(() => loadFavorites(validIds));
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const [shopSources, setShopSources] = useState<GittiShoppingSource[]>(() =>
    loadShopSources(validIds)
  );
  const [checkedShop, setCheckedShop] = useState<Set<string>>(() => loadShopChecked());
  const [customShop, setCustomShop] = useState<GittiCustomItem[]>(() => loadShopCustom());
  const [timers, setTimers] = useState<GittiLiveTimer[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(Array.from(favorites)));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOP_SOURCES_KEY, JSON.stringify(shopSources));
    } catch {
      // Ignore storage errors
    }
  }, [shopSources]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOP_CHECKED_KEY, JSON.stringify(Array.from(checkedShop)));
    } catch {
      // Ignore storage errors
    }
  }, [checkedShop]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOP_CUSTOM_KEY, JSON.stringify(customShop));
    } catch {
      // Ignore storage errors
    }
  }, [customShop]);

  const hasRunningTimers = timers.some((t) => t.running && !t.done);
  const hasRingingTimers = timers.some((t) => t.done && !t.muted);

  useEffect(() => {
    if (!hasRunningTimers) return;
    const syncTimers = () => {
      const now = Date.now();
      let chime = false;
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.done) return t;
          const next = t.endsAt
            ? Math.max(0, Math.ceil((t.endsAt - now) / 1000))
            : Math.max(0, t.remainingSeconds - 1);
          if (next <= 0) {
            chime = true;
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
      if (chime) playTimerChime();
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

  const addRecipeToShopping = (
    recipeId: string,
    servings: number,
    excludedIndices?: number[]
  ) => {
    setShopSources((prev) => {
      const rest = prev.filter((s) => s.recipeId !== recipeId);
      return [
        ...rest,
        {
          entryId: `gs-${recipeId}-${Date.now()}`,
          recipeId,
          servings,
          excludedIndices:
            excludedIndices && excludedIndices.length > 0 ? excludedIndices : undefined,
        },
      ];
    });
  };

  const removeRecipeFromShopping = (recipeId: string) => {
    setShopSources((prev) => prev.filter((s) => s.recipeId !== recipeId));
  };

  const shoppingRecipeIds = useMemo(
    () => new Set(shopSources.map((s) => s.recipeId)),
    [shopSources]
  );

  const openShoppingCount = useMemo(() => {
    const map = new Map(recipes.map((r) => [r.id, r]));
    const raw: { ingredient: Recipe['ingredients'][number]; factor: number; recipeTitle: string }[] =
      [];
    for (const src of shopSources) {
      const r = map.get(src.recipeId);
      if (!r) continue;
      const factor = src.servings / r.servings;
      const excluded = src.excludedIndices ? new Set(src.excludedIndices) : null;
      r.ingredients.forEach((ing, idx) => {
        if (excluded?.has(idx)) return;
        raw.push({ ingredient: ing, factor, recipeTitle: r.title });
      });
    }
    const agg = aggregateIngredients(raw);
    return (
      agg.filter((i) => !checkedShop.has(i.key)).length +
      customShop.filter((c) => !c.checked).length
    );
  }, [recipes, shopSources, checkedShop, customShop]);

  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      setSelectedId(hash || null);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openRecipe = (id: string) => {
    window.location.hash = `#${id}`;
    setSelectedId(id);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const closeRecipe = () => {
    window.history.pushState(null, '', window.location.pathname);
    setSelectedId(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedId) ?? null,
    [recipes, selectedId]
  );

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (activeTab === 'Lieblinge' && !favorites.has(r.id)) return false;
      if (
        activeTab !== 'Alle' &&
        activeTab !== 'Lieblinge' &&
        activeTab !== 'Register A–Z' &&
        r.category !== activeTab
      ) {
        return false;
      }
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inSub = (r.subtitle ?? '').toLowerCase().includes(q);
      const inCat = r.category.toLowerCase().includes(q);
      const inIng = r.ingredients.some((i) => i.name.toLowerCase().includes(q));
      return inTitle || inSub || inCat || inIng;
    });
  }, [recipes, activeTab, query, favorites]);

  const azGroups = useMemo(() => {
    const map = new Map<string, Recipe[]>();
    for (const r of filteredRecipes) {
      const letter = normalizeLetter(r.title);
      const list = map.get(letter) ?? [];
      list.push(r);
      map.set(letter, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'de'));
  }, [filteredRecipes]);

  const availableLetters = useMemo(() => new Set(azGroups.map(([l]) => l)), [azGroups]);

  const appBar = (
    <header className="gitti-appbar no-print">
      <div className="gitti-appbar-inner">
        <button
          type="button"
          className="gitti-brand-btn"
          onClick={() => {
            setShoppingOpen(false);
            if (selectedRecipe) {
              closeRecipe();
            } else {
              setQuery('');
              setActiveTab('Alle');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <img
            className="gitti-brand-icon"
            src={resolveAsset('gitti/icons/icon.svg')}
            alt=""
            aria-hidden="true"
          />
          <span className="gitti-brand-word">Gittis Rezepte</span>
        </button>

        <button
          type="button"
          className={`gitti-appbar-shop-btn ${shoppingOpen ? 'is-active' : ''}`}
          onClick={() => {
            if (selectedRecipe) closeRecipe();
            setShoppingOpen((open) => !open);
          }}
        >
          <ShoppingBag size={17} strokeWidth={1.6} />
          <span className="gitti-shop-label-full">Einkaufsliste</span>
          <span className="gitti-shop-label-short">Einkauf</span>
          {openShoppingCount > 0 && (
            <span className="gitti-appbar-badge">{openShoppingCount}</span>
          )}
        </button>
      </div>
    </header>
  );

  const timerDock = (
    <GittiTimerDock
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
            return { ...t, running: true, endsAt: now + t.remainingSeconds * 1000 };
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
  );

  if (shoppingOpen) {
    return (
      <>
        {appBar}
        <div className="gitti-shell gitti-fade" key="gitti-shopping">
          <GittiShoppingListView
            sources={shopSources}
            recipes={recipes}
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
                { id: `gc-${Date.now()}`, name, checked: false },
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
            onRemoveSource={(entryId) =>
              setShopSources((prev) => prev.filter((s) => s.entryId !== entryId))
            }
            onClearSources={() => setShopSources([])}
            onClearChecked={() => {
              setCheckedShop(new Set());
              setCustomShop((prev) => prev.map((c) => ({ ...c, checked: false })));
            }}
            onBack={() => setShoppingOpen(false)}
          />
        </div>
        {timerDock}
      </>
    );
  }

  if (selectedRecipe) {
    return (
      <>
        {appBar}
        <div className="gitti-shell gitti-fade" key={`gitti-${selectedRecipe.id}`}>
          <GittiRecipeDetail
            recipe={selectedRecipe}
            isFavorite={favorites.has(selectedRecipe.id)}
            inShoppingList={shoppingRecipeIds.has(selectedRecipe.id)}
            onToggleFavorite={toggleFavorite}
            onStartTimer={startTimer}
            onAddToShopping={(servings, excluded) =>
              addRecipeToShopping(selectedRecipe.id, servings, excluded)
            }
            onRemoveFromShopping={() => removeRecipeFromShopping(selectedRecipe.id)}
            onGoToShopping={() => {
              closeRecipe();
              setShoppingOpen(true);
            }}
            onBack={closeRecipe}
          />
        </div>
        {timerDock}
      </>
    );
  }

  return (
    <>
      {appBar}
      <div className="gitti-shell gitti-fade" key="gitti-home">

      <div className="gitti-search-wrap">
        <Search className="gitti-search-icon" size={20} strokeWidth={1.6} aria-hidden="true" />
        <input
          type="search"
          className="gitti-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rezept oder Zutat suchen"
          aria-label="Rezept oder Zutat suchen"
        />
        {query && (
          <button
            type="button"
            className="gitti-search-clear"
            onClick={() => setQuery('')}
          >
            Leeren
          </button>
        )}
      </div>

      <nav className="gitti-categories" aria-label="Kategorien">
        {CATEGORIES.map((cat) => {
          const isActive = activeTab === cat;
          const isFavTab = cat === 'Lieblinge';
          const isAzTab = cat === 'Register A–Z';
          return (
            <button
              key={cat}
              type="button"
              className={`gitti-cat-btn ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => setActiveTab(cat)}
            >
              {isFavTab && (
                <Heart
                  size={18}
                  strokeWidth={1.6}
                  fill={isActive ? 'currentColor' : 'none'}
                />
              )}
              {isAzTab && <BookOpen size={18} strokeWidth={1.6} />}
              <span>{cat}</span>
              {isFavTab && favorites.size > 0 && (
                <span className="gitti-cat-count">{favorites.size}</span>
              )}
            </button>
          );
        })}
      </nav>

      {filteredRecipes.length === 0 ? (
        <div className="gitti-empty">
          <h2>{recipes.length === 0 ? 'Noch keine Rezepte hinterlegt' : 'Kein Rezept gefunden'}</h2>
          <p>
            {recipes.length === 0
              ? 'Sobald die ersten Rezeptzettel eingepflegt sind, erscheinen sie hier'
              : activeTab === 'Lieblinge'
                ? 'Tippe auf das Herz bei einem Rezept, um es als Liebling zu merken'
                : 'Für diese Suche gibt es gerade keinen Treffer'}
          </p>
          {recipes.length > 0 && (
            <button
              type="button"
              className="gitti-btn gitti-btn-primary"
              onClick={() => {
                setQuery('');
                setActiveTab('Alle');
              }}
            >
              Alle Rezepte zeigen
            </button>
          )}
        </div>
      ) : activeTab === 'Register A–Z' ? (
        <section aria-label="Alphabetisches Register">
          <div className="gitti-az-bar">
            {ALPHABET.map((letter) => (
              <button
                key={letter}
                type="button"
                className="gitti-az-letter"
                disabled={!availableLetters.has(letter)}
                onClick={() => {
                  const el = document.getElementById(`az-${letter}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                {letter}
              </button>
            ))}
          </div>

          {azGroups.map(([letter, list]) => (
            <div key={letter} id={`az-${letter}`} className="gitti-az-group">
              <h2 className="gitti-az-heading">{letter}</h2>
              <div className="gitti-az-list">
                {list.map((recipe) => {
                  const mins = recipe.prepMinutes + (recipe.cookMinutes ?? 0);
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      className="gitti-az-row"
                      onClick={() => openRecipe(recipe.id)}
                    >
                      {recipe.image && (
                        <img
                          className="gitti-az-thumb"
                          src={resolveAsset(recipe.image)}
                          alt=""
                          loading="lazy"
                        />
                      )}
                      <div>
                        <div className="gitti-az-title">{recipe.title}</div>
                        <div className="gitti-az-meta">
                          {recipe.category} · {mins} Min
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <main className="gitti-grid">
          {filteredRecipes.map((recipe) => {
            const isFav = favorites.has(recipe.id);
            const mins = recipe.prepMinutes + (recipe.cookMinutes ?? 0);
            return (
              <article key={recipe.id} className="gitti-card">
                <button
                  type="button"
                  className="gitti-card-open"
                  onClick={() => openRecipe(recipe.id)}
                >
                  <div className="gitti-card-media">
                    {recipe.image ? (
                      <>
                        <img
                          src={resolveAsset(recipe.image)}
                          alt={recipe.title}
                          loading="lazy"
                        />
                        {recipe.aiGeneratedImage && (
                          <span className="gitti-ai-badge" title="KI-generiertes Symbolbild">
                            KI-Bild
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="gitti-media-fallback">
                        <BookOpen size={28} strokeWidth={1.4} />
                        <span>{recipe.title}</span>
                      </div>
                    )}
                  </div>
                  <div className="gitti-card-body">
                    <div className="gitti-card-meta">
                      <span>{recipe.category}</span>
                      <span>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={16} strokeWidth={1.6} />
                        {mins} Min
                      </span>
                    </div>
                    <h2 className="gitti-card-title">{recipe.title}</h2>
                    {recipe.subtitle && <p className="gitti-card-sub">{recipe.subtitle}</p>}
                  </div>
                </button>

                <button
                  type="button"
                  className={`gitti-fav-pill ${isFav ? 'is-fav' : ''}`}
                  aria-label={isFav ? 'Aus Lieblingen entfernen' : 'Als Liebling merken'}
                  aria-pressed={isFav}
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  <Heart
                    size={20}
                    strokeWidth={1.6}
                    fill={isFav ? 'currentColor' : 'none'}
                  />
                </button>
              </article>
            );
          })}
        </main>
      )}
      </div>
      {timerDock}
    </>
  );
}
