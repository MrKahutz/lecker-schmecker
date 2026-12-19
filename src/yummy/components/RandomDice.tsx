import { useMemo, useState } from 'react';
import { CalendarPlus, Check, Clock, Dices, ExternalLink, ShoppingBag, X } from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import type { WeekDay } from '../types';

interface RandomDiceProps {
  yummyRecipes: Recipe[];
  gittiRecipes: Recipe[];
  shoppingRecipeIds: Set<string>;
  onOpenRecipe: (id: string) => void;
  onAddToPlan: (day: WeekDay, recipeId: string, servings: number) => void;
  onToggleRecipeShopping: (recipe: Recipe) => void;
  onClose: () => void;
}

export function RandomDice({
  yummyRecipes,
  gittiRecipes,
  shoppingRecipeIds,
  onOpenRecipe,
  onAddToPlan,
  onToggleRecipeShopping,
  onClose,
}: RandomDiceProps) {
  const [maxMinutes, setMaxMinutes] = useState<number | null>(null);
  const [onlyVeggie, setOnlyVeggie] = useState(false);
  const [includeGitti, setIncludeGitti] = useState(true);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [planned, setPlanned] = useState(false);

  const pool = useMemo(() => {
    const base = includeGitti ? [...yummyRecipes, ...gittiRecipes] : yummyRecipes;
    return base.filter((r) => {
      if (onlyVeggie && !r.veggie) return false;
      if (maxMinutes !== null && r.prepMinutes + (r.cookMinutes ?? 0) > maxMinutes) {
        return false;
      }
      return true;
    });
  }, [yummyRecipes, gittiRecipes, includeGitti, onlyVeggie, maxMinutes]);

  const current = useMemo(() => {
    if (pool.length === 0) return null;
    const found = pool.find((r) => r.id === pickedId);
    return found ?? pool[0];
  }, [pool, pickedId]);

  const roll = () => {
    if (pool.length === 0) return;
    setPlanned(false);
    if (pool.length === 1) {
      setPickedId(pool[0].id);
      return;
    }
    const candidates = pool.filter((r) => r.id !== current?.id);
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    setPickedId(next.id);
  };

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

        <div className="y-chips" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`y-chip ${maxMinutes === null ? 'is-active' : ''}`}
            onClick={() => setMaxMinutes(null)}
          >
            Zeit egal
          </button>
          <button
            type="button"
            className={`y-chip ${maxMinutes === 25 ? 'is-active' : ''}`}
            onClick={() => setMaxMinutes(25)}
          >
            Bis 25 Min
          </button>
          <button
            type="button"
            className={`y-chip ${maxMinutes === 40 ? 'is-active' : ''}`}
            onClick={() => setMaxMinutes(40)}
          >
            Bis 40 Min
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
        </div>

        {!current ? (
          <div style={{ padding: '20px 0', color: 'var(--muted)' }}>
            Kein Gericht passt zu diesen Filtern
          </div>
        ) : (
          <div className="y-card">
            {current.image && (
              <div className="y-detail-photo-wrap">
                <img
                  src={resolveAsset(current.image)}
                  alt={current.title}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
                />
                {current.aiGeneratedImage && (
                  <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                    KI-Bild
                  </span>
                )}
              </div>
            )}
            <div className="y-card-body">
              <div className="y-card-meta">
                <span>{current.category}</span>
                <span>·</span>
                <span className="y-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={14} strokeWidth={1.6} />
                  {current.prepMinutes + (current.cookMinutes ?? 0)} Min
                </span>
                {current.world === 'gitti' && <span>· Gittis Klassiker</span>}
              </div>
              <h3 className="y-card-title" style={{ fontSize: '1.45rem' }}>
                {current.title}
              </h3>
              {current.subtitle && <p className="y-card-sub">{current.subtitle}</p>}

              <div className="y-actions-row" style={{ marginTop: 8 }}>
                <button type="button" className="y-btn y-btn-primary" onClick={roll}>
                  <Dices size={16} strokeWidth={1.6} />
                  Neu würfeln ({pool.length})
                </button>
                <button
                  type="button"
                  className={`y-btn ${shoppingRecipeIds.has(current.id) ? 'y-btn-confirm' : ''}`}
                  onClick={() => onToggleRecipeShopping(current)}
                >
                  {shoppingRecipeIds.has(current.id) ? (
                    <Check size={16} strokeWidth={2} />
                  ) : (
                    <ShoppingBag size={16} strokeWidth={1.6} />
                  )}
                  {shoppingRecipeIds.has(current.id) ? 'Auf Liste' : 'Einkaufsliste'}
                </button>
                <button
                  type="button"
                  className={`y-btn ${planned ? 'y-btn-confirm' : ''}`}
                  onClick={() => {
                    onAddToPlan('Montag', current.id, current.servings);
                    setPlanned(true);
                  }}
                >
                  {planned ? (
                    <Check size={16} strokeWidth={2} />
                  ) : (
                    <CalendarPlus size={16} strokeWidth={1.6} />
                  )}
                  {planned ? 'Für Montag geplant' : 'Einplanen'}
                </button>
                <button
                  type="button"
                  className="y-btn"
                  onClick={() => {
                    onOpenRecipe(current.id);
                    onClose();
                  }}
                >
                  <ExternalLink size={15} strokeWidth={1.6} />
                  Öffnen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
