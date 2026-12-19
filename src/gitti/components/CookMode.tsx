import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ListChecks, Sun, X } from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { formatAmount, scaleAmount } from '../../shared/units';
import { useWakeLock } from '../../shared/wakeLock';
import { GittiStepText } from './StepText';

interface CookModeProps {
  recipe: Recipe;
  servings: number;
  checkedIngredients: Set<number>;
  onToggleIngredient: (idx: number) => void;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
  onClose: () => void;
}

export function GittiCookMode({
  recipe,
  servings,
  checkedIngredients,
  onToggleIngredient,
  onStartTimer,
  onClose,
}: CookModeProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  const wake = useWakeLock(true);
  const factor = servings / recipe.servings;
  const total = recipe.steps.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStepIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === 'ArrowLeft') setStepIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, total]);

  return (
    <div className="gitti-cook-overlay" role="dialog" aria-modal="true" aria-label="Kochmodus">
      <header className="gitti-cook-header">
        <div>
          <h2 className="gitti-cook-title">{recipe.title}</h2>
        </div>

        <div className="gitti-detail-actions">
          {wake.active && (
            <span className="gitti-wake-badge">
              <Sun size={18} strokeWidth={1.6} />
              Display bleibt an
            </span>
          )}
          <button
            type="button"
            className="gitti-btn"
            onClick={() => setShowIngredients(true)}
          >
            <ListChecks size={18} strokeWidth={1.6} />
            Zutaten
          </button>
          <button type="button" className="gitti-btn" onClick={onClose}>
            <X size={18} strokeWidth={1.6} />
            Beenden
          </button>
        </div>
      </header>

      <main className="gitti-cook-main">
        <div className="gitti-cook-step-meta">
          Schritt {stepIndex + 1} von {total}
        </div>
        <p className="gitti-cook-step-text">
          <GittiStepText
            text={recipe.steps[stepIndex]}
            recipeTitle={recipe.title}
            onStartTimer={onStartTimer}
          />
        </p>
      </main>

      <footer className="gitti-cook-footer">
        <button
          type="button"
          className="gitti-btn gitti-cook-nav-btn"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        >
          <ChevronLeft size={20} strokeWidth={1.6} />
          Zurück
        </button>

        {stepIndex < total - 1 ? (
          <button
            type="button"
            className="gitti-btn gitti-btn-primary gitti-cook-nav-btn"
            onClick={() => setStepIndex((i) => Math.min(total - 1, i + 1))}
          >
            Nächster Schritt
            <ChevronRight size={20} strokeWidth={1.6} />
          </button>
        ) : (
          <button
            type="button"
            className="gitti-btn gitti-btn-sage gitti-cook-nav-btn"
            onClick={onClose}
          >
            <Check size={20} strokeWidth={2} />
            Fertig gekocht
          </button>
        )}
      </footer>

      {showIngredients && (
        <div
          className="gitti-cook-drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIngredients(false);
          }}
        >
          <div className="gitti-cook-drawer-panel">
            <div className="gitti-section-head">
              <h3 className="gitti-section-title">
                Zutaten ({servings} {recipe.servingsLabel ?? 'Portionen'})
              </h3>
              <button
                type="button"
                className="gitti-btn"
                onClick={() => setShowIngredients(false)}
              >
                <X size={18} strokeWidth={1.6} />
                Schließen
              </button>
            </div>
            <ul className="gitti-ing-list">
              {recipe.ingredients.map((ing, idx) => {
                const scaled = scaleAmount(ing.amount, factor);
                const amountText = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
                const checked = checkedIngredients.has(idx);
                return (
                  <li key={idx} className="gitti-ing-row">
                    <button
                      type="button"
                      className={`gitti-ing-btn ${checked ? 'is-checked' : ''}`}
                      onClick={() => onToggleIngredient(idx)}
                    >
                      <span className="gitti-ing-check" aria-hidden="true">
                        {checked && <Check size={14} strokeWidth={2.4} />}
                      </span>
                      <span className="gitti-ing-text">
                        {(amountText || ing.unit) && (
                          <span className="gitti-ing-amount">
                            {[amountText, ing.unit].filter(Boolean).join(' ')}
                          </span>
                        )}
                        {ing.name}
                        {ing.note && <span className="gitti-ing-note"> ({ing.note})</span>}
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
