import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ListChecks, Sun, X } from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { formatAmount, scaleAmount } from '../../shared/units';
import { useWakeLock } from '../../shared/wakeLock';
import { StepText } from './StepText';

interface CookModeProps {
  recipe: Recipe;
  factor: number;
  scaleSummary: string;
  checkedIngredients: Set<number>;
  onToggleIngredient: (idx: number) => void;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
  onClose: () => void;
}

export function YummyCookMode({
  recipe,
  factor,
  scaleSummary,
  checkedIngredients,
  onToggleIngredient,
  onStartTimer,
  onClose,
}: CookModeProps) {
  const [idx, setIdx] = useState(0);
  const [showIng, setShowIng] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const wake = useWakeLock(true);
  const total = recipe.steps.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(total - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, total]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) setIdx((i) => Math.min(total - 1, i + 1));
    else setIdx((i) => Math.max(0, i - 1));
  };

  const pct = ((idx + 1) / total) * 100;

  return (
    <div className="y-cook" role="dialog" aria-modal="true" aria-label="Step-by-Step-Kochmodus">
      <header className="y-cook-top">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{recipe.title}</div>
          <div className="y-tag-quiet">Wischen oder Pfeiltasten zum Wechseln</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {wake.active && (
            <span className="y-match-pill">
              <Sun size={14} strokeWidth={1.75} />
              Display an
            </span>
          )}
          <button type="button" className="y-btn y-btn-sm" onClick={() => setShowIng(true)}>
            <ListChecks size={16} strokeWidth={1.75} />
            Zutaten
          </button>
          <button type="button" className="y-icon-btn" aria-label="Kochmodus schließen" onClick={onClose}>
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      <div className="y-cook-progress">
        <div className="y-cook-progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <main className="y-cook-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="y-mono" style={{ color: 'var(--accent)', fontSize: '0.9rem' }}>
          Schritt {idx + 1} / {total}
        </div>
        <p className="y-cook-text">
          <StepText
            text={recipe.steps[idx]}
            recipeTitle={recipe.title}
            onStartTimer={onStartTimer}
          />
        </p>
      </main>

      <footer className="y-cook-bottom">
        <button
          type="button"
          className="y-btn"
          disabled={idx === 0}
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
        >
          <ChevronLeft size={18} strokeWidth={1.75} />
          Zurück
        </button>

        <span className="y-mono y-tag-quiet">
          {idx + 1} / {total}
        </span>

        {idx < total - 1 ? (
          <button
            type="button"
            className="y-btn y-btn-primary"
            onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
          >
            Weiter
            <ChevronRight size={18} strokeWidth={1.75} />
          </button>
        ) : (
          <button type="button" className="y-btn y-btn-olive" onClick={onClose}>
            <Check size={18} strokeWidth={2} />
            Fertig
          </button>
        )}
      </footer>

      {showIng && (
        <div
          className="y-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIng(false);
          }}
        >
          <div className="y-modal">
            <div className="y-modal-head">
              <h3 className="y-modal-title">Zutaten ({scaleSummary})</h3>
              <button
                type="button"
                className="y-icon-btn"
                aria-label="Schließen"
                onClick={() => setShowIng(false)}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <ul className="y-ing-list">
              {recipe.ingredients.map((ing, i) => {
                const scaled = scaleAmount(ing.amount, factor);
                const amt = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
                const isChecked = checkedIngredients.has(i);
                return (
                  <li key={i} className="y-ing-row">
                    <button
                      type="button"
                      className={`y-ing-btn ${isChecked ? 'is-checked' : ''}`}
                      onClick={() => onToggleIngredient(i)}
                    >
                      <span className="y-check">
                        {isChecked && <Check size={13} strokeWidth={2.5} />}
                      </span>
                      <span className="y-ing-label">
                        {(amt || ing.unit) && (
                          <span className="y-ing-amt">
                            {[amt, ing.unit].filter(Boolean).join(' ')}
                          </span>
                        )}
                        {ing.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
