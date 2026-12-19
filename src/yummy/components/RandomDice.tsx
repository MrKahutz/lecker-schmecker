import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  Dices,
  ExternalLink,
  Lightbulb,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { MealIdea, Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';

type DiceCandidate =
  | { kind: 'recipe'; key: string; recipe: Recipe }
  | { kind: 'idea'; key: string; idea: MealIdea };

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
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [plannedKey, setPlannedKey] = useState<string | null>(null);

  const pool = useMemo<DiceCandidate[]>(() => {
    const out: DiceCandidate[] = [];
    const baseRecipes = includeGitti ? [...yummyRecipes, ...gittiRecipes] : yummyRecipes;

    for (const r of baseRecipes) {
      if (onlyVeggie && !r.veggie) continue;
      if (maxMinutes !== null && r.prepMinutes + (r.cookMinutes ?? 0) > maxMinutes) continue;
      out.push({ kind: 'recipe', key: `r:${r.id}`, recipe: r });
    }

    if (includeIdeas) {
      for (const idea of ideas) {
        if (onlyVeggie && !idea.veggie) continue;
        out.push({ kind: 'idea', key: `i:${idea.id}`, idea });
      }
    }

    return out;
  }, [yummyRecipes, gittiRecipes, ideas, includeGitti, includeIdeas, onlyVeggie, maxMinutes]);

  const current = useMemo(() => {
    if (pool.length === 0) return null;
    const found = pool.find((c) => c.key === pickedKey);
    return found ?? pool[0];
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

        <div className="y-chips" style={{ marginBottom: 18 }}>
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
            className={`y-chip ${includeGitti ? 'is-active' : ''}`}
            onClick={() => setIncludeGitti((g) => !g)}
          >
            Inkl. Gitti
          </button>
          <button
            type="button"
            className={`y-chip ${includeIdeas ? 'is-active' : ''}`}
            onClick={() => setIncludeIdeas((i) => !i)}
          >
            Inkl. Ideen ({ideas.length})
          </button>
        </div>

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
