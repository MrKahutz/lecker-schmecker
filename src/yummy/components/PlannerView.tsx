import { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingBag, Shuffle, Trash2, X } from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import { WEEK_DAYS, type PlannedMeal, type WeekDay } from '../types';

interface PlannerViewProps {
  plan: PlannedMeal[];
  allRecipes: Recipe[];
  onAdd: (day: WeekDay, recipeId: string, servings: number) => void;
  onRemove: (entryId: string) => void;
  onUpdateServings: (entryId: string, servings: number) => void;
  onClearAll: () => void;
  onAutoFillWeek: () => void;
  onOpenRecipe: (id: string) => void;
  onGoToShopping: () => void;
}

export function PlannerView({
  plan,
  allRecipes,
  onAdd,
  onRemove,
  onUpdateServings,
  onClearAll,
  onAutoFillWeek,
  onOpenRecipe,
  onGoToShopping,
}: PlannerViewProps) {
  const [pickerDay, setPickerDay] = useState<WeekDay | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  const recipeMap = useMemo(
    () => new Map(allRecipes.map((r) => [r.id, r])),
    [allRecipes]
  );

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return allRecipes;
    return allRecipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
    );
  }, [allRecipes, pickerQuery]);

  return (
    <section>
      <div className="y-page-head">
        <div>
          <h1 className="y-page-title">Wochenplaner</h1>
          <p className="y-page-sub">
            Gerichte für Montag bis Sonntag planen – alle Zutaten landen direkt addiert auf der Einkaufsliste.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="y-btn" onClick={onAutoFillWeek}>
            <Shuffle size={15} strokeWidth={1.75} />
            Woche vorschlagen
          </button>
          {plan.length > 0 && (
            <>
              <button type="button" className="y-btn y-btn-primary" onClick={onGoToShopping}>
                <ShoppingBag size={15} strokeWidth={1.75} />
                Zur Einkaufsliste
              </button>
              <button type="button" className="y-btn y-btn-ghost" onClick={onClearAll}>
                <Trash2 size={15} strokeWidth={1.75} />
                Leeren
              </button>
            </>
          )}
        </div>
      </div>

      <div className="y-week-grid">
        {WEEK_DAYS.map((day) => {
          const entries = plan.filter((p) => p.day === day);
          return (
            <div key={day} className="y-day-col">
              <div className="y-day-head">
                <span className="y-day-name">{day}</span>
                <button
                  type="button"
                  className="y-icon-btn"
                  style={{ width: 28, height: 28 }}
                  aria-label={`Rezept für ${day} hinzufügen`}
                  onClick={() => {
                    setPickerQuery('');
                    setPickerDay(day);
                  }}
                >
                  <Plus size={15} strokeWidth={1.75} />
                </button>
              </div>

              {entries.length === 0 ? (
                <button
                  type="button"
                  className="y-btn y-btn-ghost y-btn-sm"
                  style={{
                    marginTop: 'auto',
                    marginBottom: 'auto',
                    border: '1px dashed var(--border-strong)',
                    color: 'var(--text-muted)',
                  }}
                  onClick={() => {
                    setPickerQuery('');
                    setPickerDay(day);
                  }}
                >
                  <Plus size={14} strokeWidth={1.75} />
                  Einplanen
                </button>
              ) : (
                entries.map((entry) => {
                  const recipe = recipeMap.get(entry.recipeId);
                  if (!recipe) return null;
                  return (
                    <div key={entry.entryId} className="y-plan-entry">
                      <div className="y-plan-entry-top">
                        <img
                          className="y-plan-thumb"
                          src={resolveAsset(recipe.image)}
                          alt=""
                        />
                        <button
                          type="button"
                          className="y-plan-title"
                          onClick={() => onOpenRecipe(recipe.id)}
                        >
                          {recipe.title}
                        </button>
                      </div>

                      <div className="y-plan-controls">
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className="y-icon-btn"
                            style={{ width: 24, height: 24 }}
                            aria-label="Weniger Portionen"
                            onClick={() =>
                              onUpdateServings(entry.entryId, Math.max(1, entry.servings - 1))
                            }
                          >
                            <Minus size={12} strokeWidth={2} />
                          </button>
                          <span className="y-mono">{entry.servings} P.</span>
                          <button
                            type="button"
                            className="y-icon-btn"
                            style={{ width: 24, height: 24 }}
                            aria-label="Mehr Portionen"
                            onClick={() =>
                              onUpdateServings(entry.entryId, Math.min(16, entry.servings + 1))
                            }
                          >
                            <Plus size={12} strokeWidth={2} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="y-icon-btn"
                          style={{ width: 24, height: 24, border: 0 }}
                          aria-label="Aus Plan entfernen"
                          onClick={() => onRemove(entry.entryId)}
                        >
                          <Trash2 size={13} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      {pickerDay && (
        <div
          className="y-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Rezept für ${pickerDay} wählen`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerDay(null);
          }}
        >
          <div className="y-modal">
            <div className="y-modal-head">
              <h2 className="y-modal-title">Für {pickerDay} einplanen</h2>
              <button
                type="button"
                className="y-icon-btn"
                aria-label="Schließen"
                onClick={() => setPickerDay(null)}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            <div className="y-search-box" style={{ marginBottom: 14 }}>
              <Search className="y-search-icon" size={16} strokeWidth={1.75} />
              <input
                type="search"
                className="y-input"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Rezept suchen (Yummy & Gitti)"
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pickerResults.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onAdd(pickerDay, r.id, r.servings);
                    setPickerDay(null);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 10,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-raised)',
                    textAlign: 'left',
                  }}
                >
                  <img
                    src={resolveAsset(r.image)}
                    alt=""
                    style={{ width: 52, height: 40, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: '0.94rem' }}>{r.title}</div>
                    <div className="y-tag-quiet">
                      {r.category}
                      {r.world === 'gitti' ? ' · Gittis Klassiker' : ''} · {r.servings}{' '}
                      {r.servingsLabel ?? 'Port.'}
                    </div>
                  </div>
                  <Plus size={16} strokeWidth={1.75} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
