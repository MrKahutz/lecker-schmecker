import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  CookingPot,
  Minus,
  Plus,
  Scale,
  Timer,
  Users,
} from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import {
  PAN_OPTIONS,
  formatAmount,
  panFactor,
  panSpecId,
  scaleAmount,
} from '../../shared/units';
import { WEEK_DAYS, type WeekDay } from '../types';
import { StepText } from './StepText';
import { YummyCookMode } from './CookMode';

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
  onAddToPlan: (day: WeekDay, recipeId: string, servings: number) => void;
}

export function YummyRecipeDetail({
  recipe,
  onBack,
  onStartTimer,
  onAddToPlan,
}: RecipeDetailProps) {
  const [mode, setMode] = useState<'portions' | 'pan'>('portions');
  const [servings, setServings] = useState(recipe.servings);
  const [selectedPanId, setSelectedPanId] = useState(() =>
    recipe.bakingPan ? panSpecId(recipe.bakingPan) : PAN_OPTIONS[3].id
  );
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const [cookOpen, setCookOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [addedDay, setAddedDay] = useState<WeekDay | null>(null);

  const selectedPan = useMemo(
    () => PAN_OPTIONS.find((p) => p.id === selectedPanId) ?? PAN_OPTIONS[3],
    [selectedPanId]
  );

  const factor = useMemo(() => {
    if (mode === 'pan' && recipe.bakingPan) {
      return panFactor(recipe.bakingPan, selectedPan.spec);
    }
    return servings / recipe.servings;
  }, [mode, recipe.bakingPan, recipe.servings, selectedPan, servings]);

  const scaleSummary = useMemo(() => {
    if (mode === 'pan' && recipe.bakingPan) {
      return selectedPan.label;
    }
    return `${servings} ${recipe.servingsLabel ?? 'Portionen'}`;
  }, [mode, recipe.bakingPan, recipe.servingsLabel, selectedPan.label, servings]);

  const toggleIng = (idx: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const totalMinutes = recipe.prepMinutes + (recipe.cookMinutes ?? 0);

  return (
    <article>
      <div className="y-detail-bar">
        <button type="button" className="y-btn y-btn-ghost" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={1.6} />
          Zurück
        </button>

        <div className="y-actions-row">
          <div className="y-popover-wrap">
            <button
              type="button"
              className={`y-btn ${addedDay ? 'y-btn-confirm' : ''}`}
              onClick={() => setPlanOpen((o) => !o)}
            >
              {addedDay ? (
                <Check size={16} strokeWidth={2} />
              ) : (
                <CalendarPlus size={16} strokeWidth={1.6} />
              )}
              {addedDay ? `Geplant: ${addedDay}` : 'Wochenplaner'}
            </button>

            {planOpen && (
              <div className="y-popover" role="menu">
                {WEEK_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    role="menuitem"
                    className="y-popover-item"
                    onClick={() => {
                      onAddToPlan(day, recipe.id, Math.max(1, Math.round(recipe.servings * factor)));
                      setAddedDay(day);
                      setPlanOpen(false);
                    }}
                  >
                    {day}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="y-btn y-btn-primary"
            onClick={() => setCookOpen(true)}
          >
            <CookingPot size={16} strokeWidth={1.6} />
            Kochmodus
          </button>
        </div>
      </div>

      <header className="y-detail-hero">
        <img
          className="y-detail-photo"
          src={resolveAsset(recipe.image)}
          alt={recipe.title}
        />

        <div>
          <p className="y-eyebrow">
            {recipe.category}
            {recipe.world === 'gitti' ? ' · Gittis Klassiker' : ''}
            {recipe.veggie ? ' · Veggie' : ''}
          </p>
          <h1 className="y-detail-title">{recipe.title}</h1>
          {recipe.subtitle && <p className="y-detail-sub">{recipe.subtitle}</p>}

          <div className="y-detail-facts">
            <span className="y-fact-item">
              <Clock size={16} strokeWidth={1.6} />
              <span className="y-mono">{totalMinutes} Min</span>
            </span>
            <span className="y-fact-item">
              <Users size={16} strokeWidth={1.6} />
              <span>{scaleSummary}</span>
            </span>
            <span className="y-fact-item">
              <Timer size={16} strokeWidth={1.6} />
              <span>Zeitangaben antippen für Timer</span>
            </span>
          </div>
        </div>
      </header>

      <div className="y-detail-body">
        <section className="y-panel" aria-label="Zutaten">
          <div className="y-panel-head">
            <h2 className="y-section-h2">Zutaten</h2>
            {factor !== 1 && (
              <span className="y-mono" style={{ fontSize: '0.8rem', color: 'var(--accent-strong)' }}>
                × {factor.toFixed(2).replace('.', ',')}
              </span>
            )}
          </div>

          <div className="y-converter">
            {recipe.bakingPan && (
              <div className="y-converter-tabs">
                <button
                  type="button"
                  className={`y-converter-tab ${mode === 'portions' ? 'is-active' : ''}`}
                  onClick={() => setMode('portions')}
                >
                  Portionen
                </button>
                <button
                  type="button"
                  className={`y-converter-tab ${mode === 'pan' ? 'is-active' : ''}`}
                  onClick={() => setMode('pan')}
                >
                  Backform
                </button>
              </div>
            )}

            {mode === 'pan' && recipe.bakingPan ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="y-tag-quiet" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Scale size={14} strokeWidth={1.6} />
                  Original: {recipe.bakingPan.label ?? `${recipe.bakingPan.sizeA} cm`}
                </div>
                <select
                  className="y-select"
                  aria-label="Ziel-Backform wählen"
                  value={selectedPanId}
                  onChange={(e) => setSelectedPanId(e.target.value)}
                >
                  {PAN_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div className="y-stepper">
                  <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                    {recipe.servingsLabel ?? 'Portionen'}
                  </span>
                  <div className="y-stepper-btns">
                    <button
                      type="button"
                      className="y-icon-btn"
                      aria-label="Weniger Portionen"
                      disabled={servings <= 1}
                      onClick={() => setServings((s) => Math.max(1, s - 1))}
                    >
                      <Minus size={16} strokeWidth={1.6} />
                    </button>
                    <span className="y-stepper-val">{servings}</span>
                    <button
                      type="button"
                      className="y-icon-btn"
                      aria-label="Mehr Portionen"
                      disabled={servings >= 24}
                      onClick={() => setServings((s) => Math.min(24, s + 1))}
                    >
                      <Plus size={16} strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[2, 4, 6].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`y-chip ${servings === preset ? 'is-active' : ''}`}
                      onClick={() => setServings(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <ul className="y-ing-list">
            {recipe.ingredients.map((ing, i) => {
              const scaled = scaleAmount(ing.amount, factor);
              const amt = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
              const isChecked = checked.has(i);
              return (
                <li key={i} className="y-ing-row">
                  <button
                    type="button"
                    className={`y-ing-btn ${isChecked ? 'is-checked' : ''}`}
                    onClick={() => toggleIng(i)}
                  >
                    <span className="y-check">
                      {isChecked && <Check size={12} strokeWidth={2.4} />}
                    </span>
                    <span className="y-ing-label">
                      {(amt || ing.unit) && (
                        <span className="y-ing-amt">
                          {[amt, ing.unit].filter(Boolean).join(' ')}
                        </span>
                      )}
                      {ing.name}
                      {ing.note && <span className="y-ing-note"> ({ing.note})</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Zubereitung">
          <div className="y-panel-head">
            <h2 className="y-section-h2">Zubereitung</h2>
          </div>

          <ol className="y-steps">
            {recipe.steps.map((step, i) => (
              <li key={i} className="y-step-card">
                <span className="y-step-idx">{String(i + 1).padStart(2, '0')}</span>
                <p className="y-step-body">
                  <StepText
                    text={step}
                    recipeTitle={recipe.title}
                    onStartTimer={onStartTimer}
                  />
                </p>
              </li>
            ))}
          </ol>

          {recipe.tips && (
            <aside className="y-tip-box">
              <div className="y-tip-title">Notiz aus der Küche</div>
              <p className="y-tip-text">{recipe.tips}</p>
            </aside>
          )}
        </section>
      </div>

      {cookOpen && (
        <YummyCookMode
          recipe={recipe}
          factor={factor}
          scaleSummary={scaleSummary}
          checkedIngredients={checked}
          onToggleIngredient={toggleIng}
          onStartTimer={onStartTimer}
          onClose={() => setCookOpen(false)}
        />
      )}
    </article>
  );
}
