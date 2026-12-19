import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Dices,
  ExternalLink,
  Lightbulb,
  ShoppingBag,
  SlidersHorizontal,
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
    if (selectedCats.size === availableCategories.length) return 'Alle';
    if (selectedCats.size === 1) return Array.from(selectedCats)[0];
    return `${selectedCats.size} gewählt`;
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
      <div className="y-modal">
        <div className="y-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Dices size={18} strokeWidth={1.6} color="var(--muted)" />
            <h2 className="y-modal-title">Was kochen wir heute</h2>
          </div>
          <button type="button" className="y-icon-btn" aria-label="Schließen" onClick={onClose}>
            <X size={16} strokeWidth={1.6} />
          </button>
        </div>

        <div className="y-chips" style={{ marginBottom: catsOpen ? 10 : 18 }}>
          <button
            type="button"
            className={`y-chip ${maxMinutes === 30 ? 'is-active' : ''}`}
            onClick={() => setMaxMinutes((m) => (m === 30 ? null : 30))}
          >
            Unter 30 Min
          </button>
          <button
            type="button"
            className={`y-chip ${onlyVeggie ? 'is-active' : ''}`}
            onClick={() => setOnlyVeggie((v) => !v)}
          >
            Veggie
          </button>
          <button
            type="button"
            className={`y-chip ${includeIdeas ? 'is-active' : ''}`}
            onClick={() => setIncludeIdeas((i) => !i)}
          >
            Inkl. Ideen
          </button>
          <button
            type="button"
            className={`y-chip ${includeGitti ? 'is-active' : ''}`}
            onClick={() => setIncludeGitti((g) => !g)}
          >
            Inkl. Gitti
          </button>
          <button
            type="button"
            className={`y-chip y-chip-expand ${catsOpen || !isDefaultCats ? 'is-active' : ''}`}
            aria-expanded={catsOpen}
            onClick={() => setCatsOpen((o) => !o)}
          >
            <SlidersHorizontal size={13} strokeWidth={1.7} />
            Rubriken: {categorySummary}
            <ChevronDown
              size={14}
              strokeWidth={1.7}
              style={{
                transform: catsOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 160ms ease',
              }}
            />
          </button>
        </div>

        {catsOpen && (
          <div className="y-dice-cat-drawer">
            <div className="y-dice-cat-head">
              <span className="y-tag-quiet">Rubriken im Würfel-Pool</span>
              <div style={{ display: 'inline-flex', gap: 10 }}>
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
                    Alle wählen
                  </button>
                )}
              </div>
            </div>
            <div className="y-chips" style={{ marginBottom: 0 }}>
              {availableCategories.map((cat) => {
                const active = selectedCats.has(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`y-chip ${active ? 'is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleCategory(cat)}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!current ? (
          <div style={{ padding: '20px 0', color: 'var(--muted)' }}>
            Kein Gericht passt zu diesen Filtern
          </div>
        ) : current.kind === 'recipe' ? (
          <div className="y-card">
            {current.recipe.image && (
              <div className="y-detail-photo-wrap">
                <img
                  src={resolveAsset(current.recipe.image)}
                  alt={current.recipe.title}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
                />
                {current.recipe.aiGeneratedImage && (
                  <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                    KI-Bild
                  </span>
                )}
              </div>
            )}
            <div className="y-card-body">
              <div className="y-card-meta">
                <span>{current.recipe.category}</span>
                <span>·</span>
                <span className="y-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={14} strokeWidth={1.6} />
                  {current.recipe.prepMinutes + (current.recipe.cookMinutes ?? 0)} Min
                </span>
                {current.recipe.world === 'gitti' && <span>· Gittis Klassiker</span>}
              </div>
              <h3 className="y-card-title" style={{ fontSize: '1.45rem' }}>
                {current.recipe.title}
              </h3>
              {current.recipe.subtitle && <p className="y-card-sub">{current.recipe.subtitle}</p>}

              <div className="y-actions-row" style={{ marginTop: 8 }}>
                <button type="button" className="y-btn y-btn-primary" onClick={roll}>
                  <Dices size={16} strokeWidth={1.6} />
                  Neu würfeln ({pool.length})
                </button>
                <button
                  type="button"
                  className={`y-btn ${shoppingRecipeIds.has(current.recipe.id) ? 'y-btn-confirm' : ''}`}
                  onClick={() => onToggleRecipeShopping(current.recipe)}
                >
                  {shoppingRecipeIds.has(current.recipe.id) ? (
                    <Check size={16} strokeWidth={2} />
                  ) : (
                    <ShoppingBag size={16} strokeWidth={1.6} />
                  )}
                  {shoppingRecipeIds.has(current.recipe.id) ? 'Auf Liste' : 'Einkaufsliste'}
                </button>
                <button
                  type="button"
                  className={`y-btn ${isPlanned ? 'y-btn-confirm' : ''}`}
                  onClick={() => {
                    onQuickPlanRecipe(current.recipe);
                    setPlannedKey(current.key);
                  }}
                >
                  {isPlanned ? (
                    <Check size={16} strokeWidth={2} />
                  ) : (
                    <CalendarPlus size={16} strokeWidth={1.6} />
                  )}
                  {isPlanned ? 'Eingeplant' : 'Einplanen'}
                </button>
                <button
                  type="button"
                  className="y-btn"
                  onClick={() => {
                    onOpenRecipe(current.recipe.id);
                    onClose();
                  }}
                >
                  <ExternalLink size={16} strokeWidth={1.6} />
                  Öffnen
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="y-card">
            <div className="y-card-body">
              <div className="y-card-meta">
                <Lightbulb size={14} strokeWidth={1.6} color="var(--accent)" />
                <span>Idee</span>
                <span>·</span>
                <span>{current.idea.category}</span>
                {current.idea.veggie && <span>· Veggie</span>}
                {current.idea.sourceNote && <span>· {current.idea.sourceNote}</span>}
              </div>
              <h3 className="y-card-title" style={{ fontSize: '1.45rem' }}>
                {current.idea.title}
              </h3>
              <p className="y-card-sub">
                Inspirations-Idee ohne festes Rezept – direkt für die Essenswoche einplanbar
              </p>

              {current.idea.tags && current.idea.tags.length > 0 && (
                <div className="y-idea-tags" style={{ marginTop: 2 }}>
                  {current.idea.tags.map((tag) => (
                    <span key={tag} className="y-featured-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="y-actions-row" style={{ marginTop: 12 }}>
                <button type="button" className="y-btn y-btn-primary" onClick={roll}>
                  <Dices size={16} strokeWidth={1.6} />
                  Neu würfeln ({pool.length})
                </button>
                <button
                  type="button"
                  className={`y-btn ${isPlanned ? 'y-btn-confirm' : ''}`}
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
                  {isPlanned ? 'Eingeplant' : 'Für Woche einplanen'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
