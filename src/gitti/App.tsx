import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Heart, Search } from 'lucide-react';
import { loadGittiRecipes } from '../shared/data';
import { resolveAsset } from '../shared/pwa';
import type { GittiCategory, Recipe } from '../shared/types';
import { GittiRecipeDetail } from './components/RecipeDetail';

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

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(Array.from(favorites)));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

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

  if (selectedRecipe) {
    return (
      <div className="gitti-shell gitti-fade" key={`gitti-${selectedRecipe.id}`}>
        <GittiRecipeDetail
          recipe={selectedRecipe}
          isFavorite={favorites.has(selectedRecipe.id)}
          onToggleFavorite={toggleFavorite}
          onBack={closeRecipe}
        />
      </div>
    );
  }

  return (
    <div className="gitti-shell gitti-fade" key="gitti-home">
      <header className="gitti-header">
        <div className="gitti-masthead">
          <svg
            className="gitti-masthead-mark"
            width="44"
            height="26"
            viewBox="0 0 44 26"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M22 22.5C17.5 19.8 10.5 19.6 4.5 21V6.5C10.5 5.2 17.5 5.5 22 8.8C26.5 5.5 33.5 5.2 39.5 6.5V21C33.5 19.6 26.5 19.8 22 22.5Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M22 8.8V22.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M19.4 4.1C19.4 2.7 20.6 2 22 3.3C23.4 2 24.6 2.7 24.6 4.1C24.6 5.5 22 7 22 7C22 7 19.4 5.5 19.4 4.1Z"
              fill="currentColor"
            />
          </svg>
          <h1 className="gitti-brand">Gittis Rezepte</h1>
          <div className="gitti-count">
            <span className="gitti-count-rule" aria-hidden="true" />
            <span>
              {recipes.length} {recipes.length === 1 ? 'Rezept' : 'Rezepte'}
            </span>
            <span className="gitti-count-rule" aria-hidden="true" />
          </div>
        </div>
      </header>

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
  );
}
