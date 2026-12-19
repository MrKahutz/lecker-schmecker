import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CookingPot,
  FileText,
  Heart,
  Minus,
  Plus,
  Printer,
  ShoppingBag,
  Timer,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import type { Ingredient, Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import { formatAmount, scaleAmount } from '../../shared/units';
import { GittiCookMode } from './CookMode';
import { GittiStepText } from './StepText';

interface RecipeDetailProps {
  recipe: Recipe;
  isFavorite: boolean;
  inShoppingList: boolean;
  onToggleFavorite: (id: string) => void;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
  onAddToShopping: (servings: number, excludedIndices?: number[]) => void;
  onRemoveFromShopping: () => void;
  onGoToShopping: () => void;
  onBack: () => void;
}

export function GittiRecipeDetail({
  recipe,
  isFavorite,
  inShoppingList,
  onToggleFavorite,
  onStartTimer,
  onAddToShopping,
  onRemoveFromShopping,
  onGoToShopping,
  onBack,
}: RecipeDetailProps) {
  const [servings, setServings] = useState(recipe.servings);
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [cookModeOpen, setCookModeOpen] = useState(false);
  const [originalOpen, setOriginalOpen] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  const factor = servings / recipe.servings;
  const totalMinutes = recipe.prepMinutes + (recipe.cookMinutes ?? 0);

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

  const toggleIngredient = (idx: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const hasOriginals = Boolean(recipe.originalImages?.length || recipe.originalNote);

  return (
    <article>
      <div className="gitti-topbar no-print">
        <button type="button" className="gitti-btn" onClick={onBack}>
          <ArrowLeft size={18} strokeWidth={1.6} />
          Übersicht
        </button>

        <div className="gitti-detail-actions">
          <button
            type="button"
            className={`gitti-btn ${isFavorite ? 'gitti-btn-fav' : ''}`}
            onClick={() => onToggleFavorite(recipe.id)}
            aria-pressed={isFavorite}
          >
            <Heart
              size={18}
              strokeWidth={1.6}
              fill={isFavorite ? 'currentColor' : 'none'}
            />
            {isFavorite ? 'Liebling' : 'Merken'}
          </button>

          <button
            type="button"
            className="gitti-btn gitti-btn-primary"
            onClick={() => setCookModeOpen(true)}
          >
            <CookingPot size={18} strokeWidth={1.6} />
            Kochmodus
          </button>

          <button
            type="button"
            className="gitti-btn"
            aria-label="Rezept drucken"
            onClick={() => window.print()}
          >
            <Printer size={18} strokeWidth={1.6} />
            <span className="gitti-print-btn-label">Drucken</span>
          </button>
        </div>
      </div>

      <header className={`gitti-detail-hero ${recipe.image ? '' : 'no-photo'}`}>
        {recipe.image && (
          <div className="gitti-detail-photo-wrap">
            <img
              className="gitti-detail-photo"
              src={resolveAsset(recipe.image)}
              alt={recipe.title}
            />
            {recipe.aiGeneratedImage && (
              <span className="gitti-ai-badge no-print" title="KI-generiertes Symbolbild">
                KI-Bild
              </span>
            )}
          </div>
        )}

        <div>
          <p className="gitti-eyebrow">{recipe.category}</p>
          <h1 className="gitti-detail-title">{recipe.title}</h1>
          {recipe.subtitle && <p className="gitti-detail-sub">{recipe.subtitle}</p>}

          <div className="gitti-meta-strip">
            <span className="gitti-meta-item">
              <Clock size={18} strokeWidth={1.6} />
              Gesamt {totalMinutes} Min
            </span>
            {recipe.cookMinutes ? (
              <>
                <span className="gitti-meta-item">Vorbereitung {recipe.prepMinutes} Min</span>
                <span className="gitti-meta-item">
                  {recipe.category === 'Kuchen & Gebäck' || recipe.category === 'Feste & Weihnachten'
                    ? 'Backen'
                    : 'Kochen'}{' '}
                  {recipe.cookMinutes} Min
                </span>
              </>
            ) : null}
            <span className="gitti-meta-item">
              <Users size={18} strokeWidth={1.6} />
              {servings} {recipe.servingsLabel ?? 'Portionen'}
            </span>
          </div>
        </div>
      </header>

      <div className="gitti-recipe-layout">
        <section className="gitti-panel" aria-label="Zutaten">
          <div className="gitti-section-head">
            <h2 className="gitti-section-title">Zutaten</h2>
            {checked.size > 0 && (
              <button
                type="button"
                className="gitti-reset-link no-print"
                onClick={() => setChecked(new Set())}
              >
                Häkchen leeren
              </button>
            )}
          </div>

          <div className="gitti-scaler">
            <div>
              <strong>{recipe.servingsLabel ?? 'Portionen'}</strong>
              {servings !== recipe.servings && (
                <div>
                  <button
                    type="button"
                    className="gitti-reset-link"
                    onClick={() => setServings(recipe.servings)}
                  >
                    Original ({recipe.servings})
                  </button>
                </div>
              )}
            </div>

            <div className="gitti-scaler-controls">
              <button
                type="button"
                className="gitti-scaler-btn"
                aria-label="Weniger Portionen"
                disabled={servings <= 1}
                onClick={() => setServings((s) => Math.max(1, s - 1))}
              >
                <Minus size={18} strokeWidth={1.8} />
              </button>
              <span className="gitti-scaler-value">{servings}</span>
              <button
                type="button"
                className="gitti-scaler-btn"
                aria-label="Mehr Portionen"
                disabled={servings >= 60}
                onClick={() => setServings((s) => Math.min(60, s + 1))}
              >
                <Plus size={18} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          <div className="gitti-shop-cta no-print">
            {inShoppingList ? (
              <div className="gitti-shop-cta-active">
                <button
                  type="button"
                  className="gitti-btn gitti-btn-sage"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={onGoToShopping}
                >
                  <Check size={18} strokeWidth={2} />
                  Auf der Einkaufsliste · Ansehen
                </button>
                <button
                  type="button"
                  className="gitti-btn"
                  aria-label="Von Einkaufsliste entfernen"
                  title="Von Einkaufsliste entfernen"
                  onClick={onRemoveFromShopping}
                >
                  <X size={18} strokeWidth={1.7} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="gitti-btn gitti-btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => {
                  const hasPartial =
                    checked.size > 0 && checked.size < recipe.ingredients.length;
                  onAddToShopping(servings, hasPartial ? Array.from(checked) : undefined);
                }}
              >
                <ShoppingBag size={18} strokeWidth={1.6} />
                {checked.size > 0 && checked.size < recipe.ingredients.length
                  ? `Fehlende auf Einkaufsliste (${recipe.ingredients.length - checked.size})`
                  : 'Zutaten auf Einkaufsliste'}
              </button>
            )}
            {checked.size > 0 &&
              checked.size < recipe.ingredients.length &&
              !inShoppingList && (
                <p className="gitti-shop-cta-hint">
                  Abgehakte Zutaten werden übersprungen
                </p>
              )}
          </div>

          {groupedIngredients.map((group, gIdx) => (
            <div key={gIdx}>
              {group.title && <h3 className="gitti-ing-group-title">{group.title}</h3>}
              <ul className="gitti-ing-list">
                {group.items.map(({ ing, index }) => {
                  const scaled = scaleAmount(ing.amount, factor);
                  const amountText = scaled !== undefined ? formatAmount(scaled, ing.unit) : '';
                  const isChecked = checked.has(index);
                  return (
                    <li key={index} className="gitti-ing-row">
                      <button
                        type="button"
                        className={`gitti-ing-btn ${isChecked ? 'is-checked' : ''}`}
                        onClick={() => toggleIngredient(index)}
                        aria-pressed={isChecked}
                      >
                        <span className="gitti-ing-check" aria-hidden="true">
                          {isChecked && <Check size={14} strokeWidth={2.4} />}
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
          ))}
        </section>

        <section aria-label="Zubereitung">
          <div className="gitti-section-head">
            <h2 className="gitti-section-title">Zubereitung</h2>
            <span className="gitti-timer-hint no-print">
              <Timer size={15} strokeWidth={1.7} />
              Zeiten antippen für Timer
            </span>
          </div>

          <ol className="gitti-steps">
            {recipe.steps.map((step, idx) => (
              <li
                key={idx}
                className={`gitti-step-item ${activeStep === idx ? 'is-active' : ''}`}
                onClick={() => setActiveStep((curr) => (curr === idx ? null : idx))}
              >
                <span className="gitti-step-num" aria-hidden="true">
                  {idx + 1}
                </span>
                <p className="gitti-step-text">
                  <GittiStepText
                    text={step}
                    recipeTitle={recipe.title}
                    onStartTimer={onStartTimer}
                  />
                </p>
              </li>
            ))}
          </ol>

          {recipe.tips && (
            <aside className="gitti-tip">
              <div className="gitti-tip-label">Kleiner Tipp</div>
              <p>{recipe.tips}</p>
            </aside>
          )}

          {hasOriginals && (
            <section className="gitti-original no-print">
              <button
                type="button"
                className="gitti-original-toggle"
                aria-expanded={originalOpen}
                onClick={() => setOriginalOpen((open) => !open)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <FileText size={18} strokeWidth={1.6} color="var(--muted)" />
                  Original-Rezept ansehen
                </span>
                {originalOpen ? (
                  <ChevronUp size={20} strokeWidth={1.6} color="var(--muted)" />
                ) : (
                  <ChevronDown size={20} strokeWidth={1.6} color="var(--muted)" />
                )}
              </button>

              {originalOpen && (
                <div className="gitti-original-body">
                  {recipe.originalNote && (
                    <p className="gitti-original-note">{recipe.originalNote}</p>
                  )}
                  {recipe.originalImages && recipe.originalImages.length > 0 && (
                    <div className="gitti-original-gallery">
                      {recipe.originalImages.map((imgPath, i) => {
                        const resolved = resolveAsset(imgPath);
                        return (
                          <button
                            key={i}
                            type="button"
                            className="gitti-original-img-btn"
                            onClick={() => setLightboxImg(resolved)}
                          >
                            <img src={resolved} alt={`Original-Zettel ${i + 1}`} />
                            <span className="gitti-original-zoom-hint">
                              <ZoomIn size={16} strokeWidth={1.6} />
                              Zum Vergrößern antippen
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </section>
      </div>

      {cookModeOpen && (
        <GittiCookMode
          recipe={recipe}
          servings={servings}
          checkedIngredients={checked}
          onToggleIngredient={toggleIngredient}
          onStartTimer={onStartTimer}
          onClose={() => setCookModeOpen(false)}
        />
      )}

      {lightboxImg && (
        <div
          className="gitti-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Original-Rezept vergrößert"
          onClick={() => setLightboxImg(null)}
        >
          <div className="gitti-lightbox-top">
            <button
              type="button"
              className="gitti-btn"
              onClick={() => setLightboxImg(null)}
            >
              <X size={18} strokeWidth={1.6} />
              Schließen
            </button>
          </div>
          <div className="gitti-lightbox-stage">
            <img src={lightboxImg} alt="Original-Rezept vergrößert" />
          </div>
        </div>
      )}
    </article>
  );
}
