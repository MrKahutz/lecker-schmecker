import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ListChecks, PanelRightClose, PanelRightOpen, Sun, X } from 'lucide-react';
import type { Ingredient, Recipe } from '../../shared/types';
import { findStepIngredientIndices } from '../../shared/stepIngredients';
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
  const [sideOpen, setSideOpen] = useState(true);
  const [showIngModal, setShowIngModal] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const wake = useWakeLock(true);
  const total = recipe.steps.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showIngModal) setShowIngModal(false);
        else onClose();
      }
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(total - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, showIngModal, total]);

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

  const stepIngIndices = useMemo(
    () => findStepIngredientIndices(recipe.steps[idx] ?? '', recipe.ingredients),
    [recipe.steps, idx, recipe.ingredients]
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

  const isScaled = Math.abs(factor - 1) > 0.005;
  const factorLabel = `× ${factor.toFixed(2).replace(/\.?0+$/, '').replace('.', ',')}`;
  const pct = ((idx + 1) / total) * 100;

  const renderIngRow = (ing: Ingredient, index: number, highlight = false, compact = false) => {
    const scaled = scaleAmount(ing.amount, factor);
    const amt = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
    const qtyText = [amt, ing.unit].filter(Boolean).join(' ');
    const isChecked = checkedIngredients.has(index);

    return (
      <li key={`${compact ? 'c' : 'f'}-${index}`} className="y-cook-ing-row">
        <button
          type="button"
          className={`y-cook-ing-btn ${isChecked ? 'is-checked' : ''} ${highlight ? 'is-relevant' : ''} ${compact ? 'is-compact' : ''}`}
          onClick={() => onToggleIngredient(index)}
          aria-pressed={isChecked}
        >
          <span className="y-check" aria-hidden="true">
            {isChecked && <Check size={11} strokeWidth={2.4} />}
          </span>
          <span className="y-cook-ing-label">
            {qtyText && <span className="y-cook-ing-amt">{qtyText}</span>}
            <span className="y-cook-ing-name">{ing.name}</span>
            {ing.note && <span className="y-ing-note"> ({ing.note})</span>}
          </span>
        </button>
      </li>
    );
  };

  const showStepSplit =
    stepIngIndices.length > 0 && stepIngIndices.length < recipe.ingredients.length;

  return (
    <div className="y-cook" role="dialog" aria-modal="true" aria-label="Kochmodus">
      <header className="y-cook-top">
        <div className="y-cook-title-wrap">
          <div className="y-cook-title">{recipe.title}</div>
          <div className="y-cook-sub">
            <span>{scaleSummary}</span>
            {isScaled && <span className="y-cook-scale-pill">{factorLabel}</span>}
          </div>
        </div>

        <div className="y-actions-row" style={{ alignItems: 'center', flexShrink: 0 }}>
          {wake.active && (
            <span className="y-status-chip y-cook-wake">
              <Sun size={14} strokeWidth={1.6} />
              <span className="y-cook-wake-label">Display an</span>
            </span>
          )}
          <button
            type="button"
            className={`y-btn y-btn-sm y-cook-aside-toggle ${sideOpen ? 'is-active' : ''}`}
            aria-pressed={sideOpen}
            onClick={() => setSideOpen((o) => !o)}
          >
            {sideOpen ? (
              <PanelRightClose size={16} strokeWidth={1.6} />
            ) : (
              <PanelRightOpen size={16} strokeWidth={1.6} />
            )}
            Zutaten
          </button>
          <button
            type="button"
            className="y-btn y-btn-sm y-cook-mobile-ing-btn"
            onClick={() => setShowIngModal(true)}
          >
            <ListChecks size={16} strokeWidth={1.6} />
            Zutaten
          </button>
          <button type="button" className="y-icon-btn" aria-label="Schließen" onClick={onClose}>
            <X size={16} strokeWidth={1.6} />
          </button>
        </div>
      </header>

      <div className="y-cook-progress">
        <div className="y-cook-progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className={`y-cook-body ${sideOpen ? 'has-aside' : ''}`}>
        <main className="y-cook-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="y-cook-stage-inner">
            <div className="y-mono" style={{ color: 'var(--accent-strong)', fontSize: '0.84rem' }}>
              Schritt {idx + 1} von {total}
            </div>
            <p className="y-cook-text">
              <StepText
                text={recipe.steps[idx]}
                recipeTitle={recipe.title}
                onStartTimer={onStartTimer}
              />
            </p>

            {stepIngIndices.length > 0 && (
              <section
                className={`y-cook-inline-ings ${sideOpen ? 'is-mobile-only' : ''}`}
                aria-label="Zutaten für diesen Schritt"
              >
                <div className="y-cook-inline-head">
                  <span className="y-cook-aside-eyebrow">In diesem Schritt</span>
                  <span className="y-cook-inline-meta">
                    {scaleSummary}
                    {isScaled ? ` · ${factorLabel}` : ''}
                  </span>
                </div>
                <ul className="y-cook-ing-list">
                  {stepIngIndices.map((i) => renderIngRow(recipe.ingredients[i], i, false, true))}
                </ul>
                {recipe.ingredients.length > stepIngIndices.length && (
                  <button
                    type="button"
                    className="y-cook-all-link y-cook-mobile-only-btn"
                    onClick={() => setShowIngModal(true)}
                  >
                    Alle {recipe.ingredients.length} Zutaten anzeigen
                  </button>
                )}
              </section>
            )}
          </div>
        </main>

        {sideOpen && (
          <aside className="y-cook-aside" aria-label="Zutaten">
            <div className="y-cook-aside-head">
              <div>
                <h3 className="y-cook-aside-title">Zutaten</h3>
                <div className="y-cook-aside-sub">
                  <span>{scaleSummary}</span>
                  {isScaled && <span className="y-cook-scale-pill">{factorLabel}</span>}
                </div>
              </div>
              <span className="y-mono y-tag-quiet">
                {checkedIngredients.size}/{recipe.ingredients.length}
              </span>
            </div>

            <div className="y-cook-aside-scroll">
              {showStepSplit && (
                <div className="y-cook-aside-section is-current">
                  <div className="y-cook-aside-eyebrow">In diesem Schritt</div>
                  <ul className="y-cook-ing-list">
                    {stepIngIndices.map((i) =>
                      renderIngRow(recipe.ingredients[i], i, true, true)
                    )}
                  </ul>
                </div>
              )}

              <div className="y-cook-aside-section">
                {showStepSplit && (
                  <div className="y-cook-aside-eyebrow is-muted">Alle Zutaten</div>
                )}
                {groupedIngredients.map((group, gIdx) => (
                  <div key={gIdx} className="y-cook-aside-group">
                    {group.title && <div className="y-cook-group-label">{group.title}</div>}
                    <ul className="y-cook-ing-list">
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

      <footer className="y-cook-bottom">
        <button
          type="button"
          className="y-btn"
          disabled={idx === 0}
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
        >
          <ChevronLeft size={16} strokeWidth={1.6} />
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
            <ChevronRight size={16} strokeWidth={1.6} />
          </button>
        ) : (
          <button type="button" className="y-btn y-btn-confirm" onClick={onClose}>
            <Check size={16} strokeWidth={2} />
            Fertig
          </button>
        )}
      </footer>

      {showIngModal && (
        <div
          className="y-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIngModal(false);
          }}
        >
          <div className="y-modal">
            <div className="y-modal-head">
              <div>
                <h3 className="y-modal-title">Zutaten ({scaleSummary})</h3>
                {isScaled && (
                  <span className="y-cook-scale-pill" style={{ marginTop: 4 }}>
                    Umgerechnet {factorLabel}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="y-icon-btn"
                aria-label="Schließen"
                onClick={() => setShowIngModal(false)}
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>
            {showStepSplit && (
              <div className="y-cook-aside-section is-current" style={{ marginBottom: 14 }}>
                <div className="y-cook-aside-eyebrow">In Schritt {idx + 1}</div>
                <ul className="y-cook-ing-list">
                  {stepIngIndices.map((i) => renderIngRow(recipe.ingredients[i], i, true, true))}
                </ul>
              </div>
            )}
            {groupedIngredients.map((group, gIdx) => (
              <div key={gIdx} className="y-cook-aside-group">
                {group.title && <div className="y-cook-group-label">{group.title}</div>}
                <ul className="y-cook-ing-list">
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
