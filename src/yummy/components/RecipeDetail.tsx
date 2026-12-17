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
          <ArrowLeft size={17} strokeWidth={1.75} />
          Zurück
        </button>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="y-btn"
              onClick={() => setPlanOpen((o) => !o)}
            >
              <CalendarPlus size={16} strokeWidth={1.75} />
              {addedDay ? `Geplant: ${addedDay}` : 'In den Wochenplaner'}
            </button>

            {planOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 6px)',
                  zIndex: 35,
                  width: 210,
                  background: 'var(--surface)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-float)',
                  padding: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                {WEEK_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    className="y-btn y-btn-ghost y-btn-sm"
                    style={{ justifyContent: 'flex-start' }}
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
            <CookingPot size={16} strokeWidth={1.75} />
            Step-by-Step kochen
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
          <div className="y-card-meta">
            <span>{recipe.category}</span>
            {recipe.world === 'gitti' && <span>· Aus Gittis Kochbuch</span>}
            {recipe.veggie && <span>· Veggie</span>}
          </div>
          <h1 className="y-detail-title">{recipe.title}</h1>
          {recipe.subtitle && <p className="y-detail-sub">{recipe.subtitle}</p>}

          <div className="y-detail-facts">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={15} strokeWidth={1.75} />
              <span className="y-mono">{totalMinutes} Min.</span> gesamt
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Users size={15} strokeWidth={1.75} />
              <span>{scaleSummary}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Timer size={15} strokeWidth={1.75} />
              Zeitangaben im Text sind klickbare Timer
            </span>
          </div>
        </div>
      </header>

      <div className="y-detail-body">
        <section className="y-panel" aria-label="Zutaten">
          <div className="y-panel-head">
            <h2 className="y-section-h2">Zutaten</h2>
            {factor !== 1 && (
              <span className="y-mono" style={{ fontSize: '0.8rem', color: 'var(--accent)' }}>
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
                <div className="y-tag-quiet" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Scale size={14} strokeWidth={1.75} />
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
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {recipe.servingsLabel ?? 'Portionen'}
                  </span>
                  <div className="y-stepper-btns">
                    <button
                      type="button"
                      className="y-step-btn"
                      aria-label="Weniger Portionen"
                      disabled={servings <= 1}
                      onClick={() => setServings((s) => Math.max(1, s - 1))}
                    >
                      <Minus size={15} strokeWidth={1.75} />
                    </button>
                    <span className="y-mono" style={{ minWidth: 28, textAlign: 'center', fontWeight: 500 }}>
                      {servings}
                    </span>
                    <button
                      type="button"
                      className="y-step-btn"
                      aria-label="Mehr Portionen"
                      disabled={servings >= 24}
                      onClick={() => setServings((s) => Math.min(24, s + 1))}
                    >
                      <Plus size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[2, 4, 6].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`y-chip ${servings === preset ? 'is-active' : ''}`}
                      style={{ height: 28, fontSize: '0.78rem' }}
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
                      {isChecked && <Check size={13} strokeWidth={2.5} />}
                    </span>
                    <span className="y-ing-label">
                      {(amt || ing.unit) && (
                        <span className="y-ing-amt">
                          {[amt, ing.unit].filter(Boolean).join(' ')}
                        </span>
                      )}
                      {ing.name}
                      {ing.note && (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                          {' '}
                          ({ing.note})
                        </span>
                      )}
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
            <aside
              style={{
                marginTop: 20,
                padding: '16px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-raised)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 4 }}>
                Notiz aus der Küche
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                {recipe.tips}
              </p>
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
