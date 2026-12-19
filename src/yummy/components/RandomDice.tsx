import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Dices,
  Lightbulb,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { GittiCategory, MealIdea, Recipe, YummyCategory } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';

type DiceCandidate =
  | { kind: 'recipe'; key: string; recipe: Recipe }
  | { kind: 'idea'; key: string; idea: MealIdea };

const DICE_CATEGORIES: YummyCategory[] = [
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

function normalizeDiceCategory(cat: GittiCategory | YummyCategory): YummyCategory {
  switch (cat) {
    case 'Hauptgerichte':
      return 'Hauptgericht';
    case 'Suppen & Eintöpfe':
      return 'Suppe';
    case 'Salate & Beilagen':
      return 'Salat';
    case 'Kuchen & Gebäck':
      return 'Backen';
    case 'Desserts & Süßes':
      return 'Dessert';
    case 'Feste & Weihnachten':
      return 'Sonstiges';
    default:
      return cat;
  }
}

interface RandomDiceProps {
  yummyRecipes: Recipe[];
  gittiRecipes: Recipe[];
  ideas: MealIdea[];
  initialIncludeIdeas?: boolean;
  shoppingRecipeIds: Set<string>;
  onOpenRecipe: (id: string) => void;
  onQuickPlanRecipe: (recipe: Recipe) => void;
  onQuickPlanIdea: (idea: MealIdea) => void;
  onToggleRecipeShopping: (recipe: Recipe) => void;
  onClose: () => void;
}

export function RandomDice({
  yummyRecipes,
  gittiRecipes,
  ideas,
  initialIncludeIdeas = false,
  shoppingRecipeIds,
  onOpenRecipe,
  onQuickPlanRecipe,
  onQuickPlanIdea,
  onToggleRecipeShopping,
  onClose,
}: RandomDiceProps) {
  const [maxMinutes, setMaxMinutes] = useState<number | null>(null);
  const [onlyVeggie, setOnlyVeggie] = useState(false);
  const [includeGitti, setIncludeGitti] = useState(true);
  const [includeIdeas, setIncludeIdeas] = useState(initialIncludeIdeas);
  const [selectedCats, setSelectedCats] = useState<Set<YummyCategory>>(
    () => new Set<YummyCategory>(['Hauptgericht'])
  );
  const [catsOpen, setCatsOpen] = useState(false);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [plannedKey, setPlannedKey] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    const present = new Set<YummyCategory>();
    for (const r of yummyRecipes) present.add(normalizeDiceCategory(r.category));
    for (const r of gittiRecipes) present.add(normalizeDiceCategory(r.category));
    for (const i of ideas) present.add(i.category);
    return DICE_CATEGORIES.filter((c) => present.has(c));
  }, [yummyRecipes, gittiRecipes, ideas]);

  const toggleCategory = (cat: YummyCategory) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const pool = useMemo<DiceCandidate[]>(() => {
    const out: DiceCandidate[] = [];
    const baseRecipes = includeGitti ? [...yummyRecipes, ...gittiRecipes] : yummyRecipes;

    for (const r of baseRecipes) {
      if (!selectedCats.has(normalizeDiceCategory(r.category))) continue;
      if (onlyVeggie && !r.veggie) continue;
      if (maxMinutes !== null && r.prepMinutes + (r.cookMinutes ?? 0) > maxMinutes) continue;
      out.push({ kind: 'recipe', key: `r:${r.id}`, recipe: r });
    }

    if (includeIdeas) {
      for (const idea of ideas) {
        if (!selectedCats.has(idea.category)) continue;
        if (onlyVeggie && !idea.veggie) continue;
        out.push({ kind: 'idea', key: `i:${idea.id}`, idea });
      }
    }

    return out;
  }, [
    yummyRecipes,
    gittiRecipes,
    ideas,
    selectedCats,
    includeGitti,
    includeIdeas,
    onlyVeggie,
    maxMinutes,
  ]);

  const current = useMemo(() => {
    if (pool.length === 0) return null;
    const found = pool.find((c) => c.key === pickedKey);
    if (found) return found;
    return pool[Math.floor(Math.random() * pool.length)];
  }, [pool, pickedKey]);

  const roll = () => {
    if (pool.length === 0) return;
    setPlannedKey(null);
    if (pool.length === 1) {
      setPickedKey(pool[0].key);
      return;
    }
    const candidates = pool.filter((c) => c.key !== current?.key);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setPickedKey(pick.key);
  };

  const isPlanned = current !== null && plannedKey === current.key;

  const categorySummary = useMemo(() => {
    if (selectedCats.size === availableCategories.length) return 'Alle Rubriken';
    if (selectedCats.size <= 2) return Array.from(selectedCats).join(', ');
    return `${selectedCats.size} Rubriken`;
  }, [selectedCats, availableCategories.length]);

  const isDefaultCats = selectedCats.size === 1 && selectedCats.has('Hauptgericht');

  return (
    <div
      className="y-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Zufalls-Würfel"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="y-modal y-dice-modal">
        <div className="y-modal-head" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Dices size={18} strokeWidth={1.6} color="var(--accent)" />
            <h2 className="y-modal-title">Was kochen wir heute?</h2>
          </div>
          <button type="button" className="y-icon-btn" aria-label="Schließen" onClick={onClose}>
            <X size={16} strokeWidth={1.6} />
          </button>
        </div>

        {/* Always-visible quick toggles on one tidy row */}
        <div className="y-dice-toggles" role="group" aria-label="Filter">
          <button
            type="button"
            className={`y-dice-pill ${maxMinutes === 30 ? 'is-active' : ''}`}
            aria-pressed={maxMinutes === 30}
            onClick={() => setMaxMinutes((m) => (m === 30 ? null : 30))}
          >
            ≤ 30 Min
          </button>
          <button
            type="button"
            className={`y-dice-pill ${onlyVeggie ? 'is-active' : ''}`}
            aria-pressed={onlyVeggie}
            onClick={() => setOnlyVeggie((v) => !v)}
          >
            Veggie
          </button>
          <button
            type="button"
            className={`y-dice-pill ${includeIdeas ? 'is-active' : ''}`}
            aria-pressed={includeIdeas}
            onClick={() => setIncludeIdeas((i) => !i)}
          >
            Ideen
          </button>
          <button
            type="button"
            className={`y-dice-pill ${includeGitti ? 'is-active' : ''}`}
            aria-pressed={includeGitti}
            onClick={() => setIncludeGitti((g) => !g)}
          >
            Gitti
          </button>
        </div>

        {/* Quiet collapsible Rubriken row */}
        <div className="y-dice-cat-section">
          <button
            type="button"
            className="y-dice-cat-trigger"
            aria-expanded={catsOpen}
            onClick={() => setCatsOpen((o) => !o)}
          >
            <span className="y-dice-cat-summary">
              <span className="y-dice-cat-label">Rubriken</span>
              <span className="y-dice-cat-value">{categorySummary}</span>
            </span>
            <ChevronDown
              size={15}
              strokeWidth={1.7}
              className={`y-dice-cat-chev ${catsOpen ? 'is-open' : ''}`}
            />
          </button>

          {catsOpen && (
            <div className="y-dice-cat-panel">
              <div className="y-dice-cat-grid">
                {availableCategories.map((cat) => {
                  const active = selectedCats.has(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`y-dice-pill ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => toggleCategory(cat)}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="y-dice-cat-links">
                {!isDefaultCats && (
                  <button
                    type="button"
                    className="y-text-link"
                    onClick={() => setSelectedCats(new Set<YummyCategory>(['Hauptgericht']))}
                  >
                    Nur Hauptgericht
                  </button>
                )}
                {selectedCats.size < availableCategories.length && (
                  <button
                    type="button"
                    className="y-text-link"
                    onClick={() => setSelectedCats(new Set(availableCategories))}
                  >
                    Alle auswählen
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Clean borderless editorial preview */}
        {!current ? (
          <div className="y-dice-empty">
            Kein Gericht passt zu dieser Auswahl
          </div>
        ) : current.kind === 'recipe' ? (
          <div className="y-dice-result">
            {current.recipe.image && (
              <div
                className="y-dice-photo-wrap"
                onClick={() => {
                  onOpenRecipe(current.recipe.id);
                  onClose();
                }}
              >
                <img
                  className="y-dice-photo"
                  src={resolveAsset(current.recipe.image)}
                  alt={current.recipe.title}
                />
                {current.recipe.aiGeneratedImage && (
                  <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                    KI-Bild
                  </span>
                )}
              </div>
            )}

            <div className="y-dice-meta">
              <span>{current.recipe.category}</span>
              <span>·</span>
              <span className="y-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} strokeWidth={1.6} />
                {current.recipe.prepMinutes + (current.recipe.cookMinutes ?? 0)} Min
              </span>
              {current.recipe.veggie && <span>· Veggie</span>}
              {current.recipe.world === 'gitti' && <span>· Gitti</span>}
            </div>

            <button
              type="button"
              className="y-card-title-btn"
              onClick={() => {
                onOpenRecipe(current.recipe.id);
                onClose();
              }}
            >
              <h3 className="y-dice-title">{current.recipe.title}</h3>
            </button>

            {current.recipe.subtitle && (
              <p className="y-dice-sub">{current.recipe.subtitle}</p>
            )}

            <div className="y-dice-actions">
              <button
                type="button"
                className="y-btn y-btn-primary y-dice-roll-btn"
                onClick={roll}
              >
                <Dices size={16} strokeWidth={1.6} />
                Neu würfeln
                <span className="y-dice-pool-count">{pool.length}</span>
              </button>

              <div className="y-dice-sub-actions">
                <button
                  type="button"
                  className={`y-btn y-btn-sm ${shoppingRecipeIds.has(current.recipe.id) ? 'y-btn-confirm' : ''}`}
                  onClick={() => onToggleRecipeShopping(current.recipe)}
                >
                  {shoppingRecipeIds.has(current.recipe.id) ? (
                    <Check size={14} strokeWidth={2} />
                  ) : (
                    <ShoppingBag size={14} strokeWidth={1.6} />
                  )}
                  {shoppingRecipeIds.has(current.recipe.id) ? 'Auf Liste' : 'Liste'}
                </button>
                <button
                  type="button"
                  className={`y-btn y-btn-sm ${isPlanned ? 'y-btn-confirm' : ''}`}
                  onClick={() => {
                    onQuickPlanRecipe(current.recipe);
                    setPlannedKey(current.key);
                  }}
                >
                  {isPlanned ? (
                    <Check size={14} strokeWidth={2} />
                  ) : (
                    <CalendarPlus size={14} strokeWidth={1.6} />
                  )}
                  {isPlanned ? 'Geplant' : 'Planen'}
                </button>
                <button
                  type="button"
                  className="y-btn y-btn-sm"
                  onClick={() => {
                    onOpenRecipe(current.recipe.id);
                    onClose();
                  }}
                >
                  <ArrowUpRight size={14} strokeWidth={1.6} />
                  Öffnen
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="y-dice-result">
            <div className="y-dice-idea-box">
              <div className="y-dice-meta" style={{ marginTop: 0 }}>
                <Lightbulb size={13} strokeWidth={1.7} color="var(--accent)" />
                <span>Idee</span>
                <span>·</span>
                <span>{current.idea.category}</span>
                {current.idea.veggie && <span>· Veggie</span>}
                {current.idea.sourceNote && <span>· {current.idea.sourceNote}</span>}
              </div>

              <h3 className="y-dice-title">{current.idea.title}</h3>
              <p className="y-dice-sub">
                Inspirations-Idee ohne festes Rezept – direkt für die Woche einplanbar
              </p>

              {current.idea.tags && current.idea.tags.length > 0 && (
                <div className="y-idea-tags" style={{ marginTop: 10 }}>
                  {current.idea.tags
                    .filter((t) => t !== 'Veggie')
                    .map((tag) => (
                      <span key={tag} className="y-featured-tag">
                        {tag}
                      </span>
                    ))}
                </div>
              )}
            </div>

            <div className="y-dice-actions">
              <button
                type="button"
                className="y-btn y-btn-primary y-dice-roll-btn"
                onClick={roll}
              >
                <Dices size={16} strokeWidth={1.6} />
                Neu würfeln
                <span className="y-dice-pool-count">{pool.length}</span>
              </button>

              <button
                type="button"
                className={`y-btn ${isPlanned ? 'y-btn-confirm' : ''}`}
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => {
                  onQuickPlanIdea(current.idea);
                  setPlannedKey(current.key);
                }}
              >
                {isPlanned ? (
                  <Check size={16} strokeWidth={2} />
                ) : (
                  <CalendarPlus size={16} strokeWidth={1.6} />
                )}
                {isPlanned ? 'Für die Woche eingeplant' : 'Für die Woche einplanen'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
