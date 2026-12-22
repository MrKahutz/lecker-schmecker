import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  PanelRightClose,
  PanelRightOpen,
  Sun,
  X,
} from 'lucide-react';
import type { Ingredient, Recipe } from '../../shared/types';
import { findStepIngredientIndices } from '../../shared/stepIngredients';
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
  const [sideOpen, setSideOpen] = useState(true);
  const [showIngredients, setShowIngredients] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const wake = useWakeLock(true);
  const factor = servings / recipe.servings;
  const total = recipe.steps.length;
  const isScaled = Math.abs(factor - 1) > 0.005;
  const scaleLabel = `${servings} ${recipe.servingsLabel ?? 'Portionen'}`;
  const factorLabel = `× ${factor.toFixed(2).replace(/\.?0+$/, '').replace('.', ',')}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showIngredients) setShowIngredients(false);
        else onClose();
      }
      if (e.key === 'ArrowRight') setStepIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === 'ArrowLeft') setStepIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, showIngredients, total]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) setStepIndex((i) => Math.min(total - 1, i + 1));
    else setStepIndex((i) => Math.max(0, i - 1));
  };

  const stepIngIndices = useMemo(
    () => findStepIngredientIndices(recipe.steps[stepIndex] ?? '', recipe.ingredients),
    [recipe.steps, stepIndex, recipe.ingredients]
  );

  const stepIngSet = useMemo(() => new Set(stepIngIndices), [stepIngIndices]);

  const groupedIngredients = useMemo(() => {
    const groups: { title: string | null; items: { ing: Ingredient; index: number }[] }[] = [];
    recipe.ingredients.forEach((ing, index) => {
      const groupName = ing.group ?? null;
      const last = groups[groups.length - 1];
      if (!last || last.title !== groupName) {
        groups.push({ title: groupName, items: [{ ing, index }] });
      } else {
        last.items.push({ ing, index });
      }
    });
    return groups;
  }, [recipe.ingredients]);

  const showStepSplit =
    stepIngIndices.length > 0 && stepIngIndices.length < recipe.ingredients.length;

  const renderIngRow = (ing: Ingredient, idx: number, highlight = false, compact = false) => {
    const scaled = scaleAmount(ing.amount, factor);
    const amountText = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
    const qtyText = [amountText, ing.unit].filter(Boolean).join(' ');
    const checked = checkedIngredients.has(idx);
    return (
      <li key={`${compact ? 'c' : 'f'}-${idx}`} className="gitti-cook-ing-row">
        <button
          type="button"
          className={`gitti-cook-ing-btn ${checked ? 'is-checked' : ''} ${highlight ? 'is-relevant' : ''} ${compact ? 'is-compact' : ''}`}
          onClick={() => onToggleIngredient(idx)}
          aria-pressed={checked}
        >
          <span className="gitti-ing-check" aria-hidden="true">
            {checked && <Check size={14} strokeWidth={2.4} />}
          </span>
          <span className="gitti-cook-ing-text">
            {qtyText && <span className="gitti-cook-ing-amt">{qtyText}</span>}
            <span>{ing.name}</span>
            {ing.note && <span className="gitti-ing-note"> ({ing.note})</span>}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="gitti-cook-overlay" role="dialog" aria-modal="true" aria-label="Kochmodus">
      <header className="gitti-cook-header">
        <div className="gitti-cook-title-wrap">
          <h2 className="gitti-cook-title">{recipe.title}</h2>
          <div className="gitti-cook-scale-sub">
            <span>{scaleLabel}</span>
            {isScaled && (
              <span className="gitti-cook-scale-pill">umgerechnet {factorLabel}</span>
            )}
          </div>
        </div>

        <div className="gitti-detail-actions">
          {wake.active && (
            <span className="gitti-wake-badge">
              <Sun size={18} strokeWidth={1.6} />
              <span className="gitti-wake-label">Display bleibt an</span>
            </span>
          )}
          <button
            type="button"
            className={`gitti-btn gitti-cook-aside-toggle ${sideOpen ? 'is-active' : ''}`}
            aria-pressed={sideOpen}
            onClick={() => setSideOpen((o) => !o)}
          >
            {sideOpen ? (
              <PanelRightClose size={18} strokeWidth={1.6} />
            ) : (
              <PanelRightOpen size={18} strokeWidth={1.6} />
            )}
            Zutaten
          </button>
          <button
            type="button"
            className="gitti-btn gitti-cook-mobile-ing-btn"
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

      <div className={`gitti-cook-body ${sideOpen ? 'has-aside' : ''}`}>
        <main className="gitti-cook-main" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="gitti-cook-main-inner">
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

            {stepIngIndices.length > 0 && (
              <section
                className={`gitti-cook-inline-ings ${sideOpen ? 'is-mobile-only' : ''}`}
                aria-label="Zutaten für diesen Schritt"
              >
                <div className="gitti-cook-inline-head">
                  <span className="gitti-cook-aside-eyebrow">Für diesen Schritt</span>
                  <span className="gitti-cook-inline-meta">
                    {scaleLabel}
                    {isScaled ? ` · ${factorLabel}` : ''}
                  </span>
                </div>
                <ul className="gitti-cook-ing-list">
                  {stepIngIndices.map((i) => renderIngRow(recipe.ingredients[i], i, false, true))}
                </ul>
                {recipe.ingredients.length > stepIngIndices.length && (
                  <button
                    type="button"
                    className="gitti-reset-link gitti-cook-mobile-only-btn"
                    style={{ marginTop: 10, display: 'inline-block' }}
                    onClick={() => setShowIngredients(true)}
                  >
                    Alle {recipe.ingredients.length} Zutaten ansehen
                  </button>
                )}
              </section>
            )}
          </div>
        </main>

        {sideOpen && (
          <aside className="gitti-cook-aside" aria-label="Zutaten">
            <div className="gitti-cook-aside-head">
              <div>
                <h3 className="gitti-cook-aside-title">Zutaten</h3>
                <div className="gitti-cook-scale-sub">
                  <span>{scaleLabel}</span>
                  {isScaled && <span className="gitti-cook-scale-pill">{factorLabel}</span>}
                </div>
              </div>
              <span className="gitti-cook-aside-count">
                {checkedIngredients.size}/{recipe.ingredients.length}
              </span>
            </div>

            <div className="gitti-cook-aside-scroll">
              {showStepSplit && (
                <div className="gitti-cook-aside-section is-current">
                  <div className="gitti-cook-aside-eyebrow">Für diesen Schritt</div>
                  <ul className="gitti-cook-ing-list">
                    {stepIngIndices.map((i) =>
                      renderIngRow(recipe.ingredients[i], i, true, true)
                    )}
                  </ul>
                </div>
              )}

              <div className="gitti-cook-aside-section">
                {showStepSplit && (
                  <div className="gitti-cook-aside-eyebrow is-muted">Alle Zutaten</div>
                )}
                {groupedIngredients.map((group, gIdx) => (
                  <div key={gIdx} className="gitti-cook-aside-group">
                    {group.title && <div className="gitti-cook-group-label">{group.title}</div>}
                    <ul className="gitti-cook-ing-list">
                      {group.items.map(({ ing, index }) =>
                        renderIngRow(ing, index, stepIngSet.has(index), false)
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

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
              <div>
                <h3 className="gitti-section-title">Zutaten ({scaleLabel})</h3>
                {isScaled && (
                  <span className="gitti-cook-scale-pill" style={{ marginTop: 4 }}>
                    umgerechnet {factorLabel}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="gitti-btn"
                onClick={() => setShowIngredients(false)}
              >
                <X size={18} strokeWidth={1.6} />
                Schließen
              </button>
            </div>

            {showStepSplit && (
              <div className="gitti-cook-aside-section is-current" style={{ marginBottom: 16 }}>
                <div className="gitti-cook-aside-eyebrow">Für Schritt {stepIndex + 1}</div>
                <ul className="gitti-cook-ing-list">
                  {stepIngIndices.map((i) => renderIngRow(recipe.ingredients[i], i, true, true))}
                </ul>
              </div>
            )}

            {groupedIngredients.map((group, gIdx) => (
              <div key={gIdx} className="gitti-cook-aside-group">
                {group.title && <div className="gitti-cook-group-label">{group.title}</div>}
                <ul className="gitti-cook-ing-list">
                  {group.items.map(({ ing, index }) =>
                    renderIngRow(ing, index, stepIngSet.has(index), false)
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
