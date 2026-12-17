import { useMemo, useState } from 'react';
import { CalendarPlus, Clock, Dices, ExternalLink, X } from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import type { WeekDay } from '../types';

interface RandomDiceProps {
  yummyRecipes: Recipe[];
  gittiRecipes: Recipe[];
  onOpenRecipe: (id: string) => void;
  onAddToPlan: (day: WeekDay, recipeId: string, servings: number) => void;
  onClose: () => void;
}

export function RandomDice({
  yummyRecipes,
  gittiRecipes,
  onOpenRecipe,
  onAddToPlan,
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
            <Dices size={20} strokeWidth={1.75} />
            <h2 className="y-modal-title">Was kochen wir heute</h2>
          </div>
          <button type="button" className="y-icon-btn" aria-label="Schließen" onClick={onClose}>
            <X size={18} strokeWidth={1.75} />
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
            Bis 25 Min.
          </button>
          <button
            type="button"
            className={`y-chip ${maxMinutes === 40 ? 'is-active' : ''}`}
            onClick={() => setMaxMinutes(40)}
          >
            Bis 40 Min.
          </button>
          <button
            type="button"
            className={`y-chip ${onlyVeggie ? 'is-active' : ''}`}
            onClick={() => setOnlyVeggie((v) => !v)}
          >
            Nur Veggie
          </button>
          <button
            type="button"
            className={`y-chip ${includeGitti ? 'is-active' : ''}`}
            onClick={() => setIncludeGitti((g) => !g)}
          >
            Inkl. Gittis Klassiker
          </button>
        </div>

        {!current ? (
          <div style={{ padding: '24px 0', color: 'var(--text-muted)' }}>
            Keine Treffer für diese Filterkombination. Lockere einen Filter und würfle neu.
          </div>
        ) : (
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              background: 'var(--surface-raised)',
            }}
          >
            <img
              src={resolveAsset(current.image)}
              alt={current.title}
              style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
            />
            <div style={{ padding: 18 }}>
              <div className="y-card-meta">
                <span>{current.category}</span>
                <span>·</span>
                <span className="y-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={13} strokeWidth={1.75} />
                  {current.prepMinutes + (current.cookMinutes ?? 0)} Min.
                </span>
                {current.world === 'gitti' && <span>· Gittis Klassiker</span>}
              </div>
              <h3 className="y-card-title" style={{ marginTop: 6, fontSize: '1.45rem' }}>
                {current.title}
              </h3>
              {current.subtitle && (
                <p style={{ margin: '6px 0 16px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {current.subtitle}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="y-btn y-btn-primary" onClick={roll}>
                  <Dices size={16} strokeWidth={1.75} />
                  Nochmal würfeln ({pool.length})
                </button>
                <button
                  type="button"
                  className="y-btn"
                  onClick={() => {
                    onAddToPlan('Montag', current.id, current.servings);
                    setPlanned(true);
                  }}
                >
                  <CalendarPlus size={16} strokeWidth={1.75} />
                  {planned ? 'Für Montag geplant' : 'Für Montag planen'}
                </button>
                <button
                  type="button"
                  className="y-btn"
                  onClick={() => {
                    onOpenRecipe(current.id);
                    onClose();
                  }}
                >
                  <ExternalLink size={15} strokeWidth={1.75} />
                  Rezept öffnen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
