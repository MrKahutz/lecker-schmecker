import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  CookingPot,
  ExternalLink,
  Minus,
  Plus,
  Scale,
  ShoppingBag,
  Timer,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { Ingredient, Recipe } from '../../shared/types';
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
  inShoppingList: boolean;
  onBack: () => void;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
  onAddToPlan: (day: WeekDay, recipeId: string, servings: number) => void;
  onAddToShopping: (factor: number, scaleLabel: string, excludedIndices?: number[]) => void;
  onRemoveFromShopping: () => void;
  onGoToShopping: () => void;
}

export function YummyRecipeDetail({
  recipe,
  inShoppingList,
  onBack,
  onStartTimer,
  onAddToPlan,
  onAddToShopping,
  onRemoveFromShopping,
  onGoToShopping,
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
              {addedDay ? `Geplant: ${addedDay}` : 'Planen'}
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
        <div className="y-detail-photo-wrap">
          {recipe.image ? (
            <>
              <img
                className="y-detail-photo"
                src={resolveAsset(recipe.image)}
                alt={recipe.title}
              />
              {recipe.aiGeneratedImage && (
                <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                  KI-Bild
                </span>
              )}
            </>
          ) : (
            <div className="y-detail-photo y-media-fallback">
              <UtensilsCrossed size={28} strokeWidth={1.5} />
              <span className="y-media-fallback-title">{recipe.title}</span>
            </div>
          )}
        </div>

        <div>
          <p className="y-eyebrow">
            {recipe.category}
            {recipe.world === 'gitti' ? ' · Gittis Klassiker' : ''}
            {recipe.veggie ? ' · Veggie' : ''}
          </p>
          <h1 className="y-detail-title">{recipe.title}</h1>
          {recipe.subtitle && <p className="y-detail-sub">{recipe.subtitle}</p>}

          <div className="y-detail-facts">
            {totalMinutes > 0 && (
              <span className="y-fact-item">
                <Clock size={16} strokeWidth={1.6} />
                <span className="y-mono">{totalMinutes} Min</span>
              </span>
            )}
            <span className="y-fact-item">
              <Users size={16} strokeWidth={1.6} />
              <span>{scaleSummary}</span>
            </span>
            <span className="y-fact-item">
              <Timer size={16} strokeWidth={1.6} />
              <span>Zeitangaben antippen für Timer</span>
            </span>
            {(recipe.sourceUrl || recipe.sourceNote) && (
              <span className="y-fact-item">
                <ExternalLink size={15} strokeWidth={1.6} />
                {recipe.sourceUrl ? (
                  <a
                    className="y-source-link"
                    href={recipe.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {recipe.sourceNote || new URL(recipe.sourceUrl).hostname.replace(/^www\./, '')}
                  </a>
                ) : (
                  <span>Quelle: {recipe.sourceNote}</span>
                )}
              </span>
            )}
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
                      disabled={servings >= 48}
                      onClick={() => setServings((s) => Math.min(48, s + 1))}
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

          <div className="y-shop-cta">
            {inShoppingList ? (
              <div className="y-shop-cta-active">
                <button
                  type="button"
                  className="y-btn y-btn-confirm"
                  style={{ flex: 1 }}
                  onClick={onGoToShopping}
                >
                  <Check size={16} strokeWidth={2} />
                  Auf der Einkaufsliste · Ansehen
                </button>
                <button
                  type="button"
                  className="y-icon-btn"
                  aria-label="Von Einkaufsliste entfernen"
                  title="Von Einkaufsliste entfernen"
                  onClick={onRemoveFromShopping}
                >
                  <X size={16} strokeWidth={1.6} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="y-btn y-btn-primary y-shop-cta-btn"
                onClick={() => {
                  const hasPartialChecks =
                    checked.size > 0 && checked.size < recipe.ingredients.length;
                  onAddToShopping(
                    factor,
                    scaleSummary,
                    hasPartialChecks ? Array.from(checked) : undefined
                  );
                }}
              >
                <ShoppingBag size={16} strokeWidth={1.6} />
                {checked.size > 0 && checked.size < recipe.ingredients.length
                  ? `Fehlende auf Einkaufsliste (${recipe.ingredients.length - checked.size})`
                  : 'Zutaten auf Einkaufsliste'}
              </button>
            )}
            {checked.size > 0 && checked.size < recipe.ingredients.length && !inShoppingList && (
              <p className="y-shop-cta-hint">
                Abgehakte Zutaten werden übersprungen
              </p>
            )}
          </div>

          {groupedIngredients.map((group, gIdx) => (
            <div key={gIdx}>
              {group.title && <h3 className="y-ing-group-title">{group.title}</h3>}
              <ul className="y-ing-list">
                {group.items.map(({ ing, index }) => {
                  const scaled = scaleAmount(ing.amount, factor);
                  const amt = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
                  const isChecked = checked.has(index);
                  return (
                    <li key={index} className="y-ing-row">
                      <button
                        type="button"
                        className={`y-ing-btn ${isChecked ? 'is-checked' : ''}`}
                        onClick={() => toggleIng(index)}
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
            </div>
          ))}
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
              <div className="y-tip-title">Tipps &amp; Hinweise</div>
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
