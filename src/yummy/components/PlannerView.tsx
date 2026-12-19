import { useMemo, useState } from 'react';
import { Lightbulb, Minus, Plus, Search, ShoppingBag, Shuffle, Trash2, X } from 'lucide-react';
import type { MealIdea, Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import { WEEK_DAYS, type PlannedMeal, type WeekDay } from '../types';

interface PlannerViewProps {
  plan: PlannedMeal[];
  allRecipes: Recipe[];
  ideas: MealIdea[];
  onAdd: (day: WeekDay, recipeId: string, servings: number) => void;
  onAddIdea: (day: WeekDay, ideaId: string) => void;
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
  ideas,
  onAdd,
  onAddIdea,
  onRemove,
  onUpdateServings,
  onClearAll,
  onAutoFillWeek,
  onOpenRecipe,
  onGoToShopping,
}: PlannerViewProps) {
  const [pickerDay, setPickerDay] = useState<WeekDay | null>(null);
  const [pickerTab, setPickerTab] = useState<'rezepte' | 'ideen'>('rezepte');
  const [pickerQuery, setPickerQuery] = useState('');

  const recipeMap = useMemo(
    () => new Map(allRecipes.map((r) => [r.id, r])),
    [allRecipes]
  );

  const ideaMap = useMemo(
    () => new Map(ideas.map((i) => [i.id, i])),
    [ideas]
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

  const pickerIdeaResults = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return ideas;
    return ideas.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.tags ?? []).some((t) => t.toLowerCase().includes(q))
    );
  }, [ideas, pickerQuery]);

  return (
    <section>
      <div className="y-page-head">
        <div>
          <p className="y-eyebrow">Montag bis Sonntag · {plan.length} geplant</p>
          <h1 className="y-page-title">Wochenplaner</h1>
          <p className="y-page-sub">
            Alle geplanten Gerichte landen automatisch addiert auf der Einkaufsliste
          </p>
        </div>

        <div className="y-actions-row">
          <button type="button" className="y-btn" onClick={onAutoFillWeek}>
            <Shuffle size={16} strokeWidth={1.6} />
            Woche vorschlagen
          </button>
          {plan.length > 0 && (
            <>
              <button type="button" className="y-btn y-btn-primary" onClick={onGoToShopping}>
                <ShoppingBag size={16} strokeWidth={1.6} />
                Einkaufsliste
              </button>
              <button type="button" className="y-btn y-btn-ghost" onClick={onClearAll}>
                <Trash2 size={16} strokeWidth={1.6} />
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
                  className="y-icon-btn y-icon-btn-ghost"
                  style={{ width: 28, height: 28 }}
                  aria-label={`Rezept für ${day} hinzufügen`}
                  onClick={() => {
                    setPickerQuery('');
                    setPickerDay(day);
                  }}
                >
                  <Plus size={16} strokeWidth={1.6} />
                </button>
              </div>

              {entries.length === 0 ? (
                <button
                  type="button"
                  className="y-btn y-btn-sm y-day-empty-btn"
                  onClick={() => {
                    setPickerQuery('');
                    setPickerDay(day);
                  }}
                >
                  <Plus size={14} strokeWidth={1.6} />
                  Einplanen
                </button>
              ) : (
                entries.map((entry) => {
                  if (entry.kind === 'idea') {
                    const idea = ideaMap.get(entry.recipeId);
                    if (!idea) return null;
                    return (
                      <div key={entry.entryId} className="y-plan-entry">
                        <div className="y-plan-entry-top">
                          <Lightbulb
                            size={15}
                            strokeWidth={1.6}
                            style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }}
                          />
                          <div className="y-plan-title" style={{ cursor: 'default' }}>
                            {idea.title}
                          </div>
                        </div>

                        <div className="y-plan-controls">
                          <span className="y-plan-idea-badge">Idee · {idea.category}</span>
                          <button
                            type="button"
                            className="y-icon-btn y-icon-btn-ghost"
                            style={{ width: 26, height: 26 }}
                            aria-label="Aus Plan entfernen"
                            onClick={() => onRemove(entry.entryId)}
                          >
                            <Trash2 size={14} strokeWidth={1.6} />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const recipe = recipeMap.get(entry.recipeId);
                  if (!recipe) return null;
                  return (
                    <div key={entry.entryId} className="y-plan-entry">
                      <div className="y-plan-entry-top">
                        {recipe.image && (
                          <img
                            className="y-plan-thumb"
                            src={resolveAsset(recipe.image)}
                            alt=""
                          />
                        )}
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
                            style={{ width: 26, height: 26 }}
                            aria-label="Weniger Portionen"
                            onClick={() =>
                              onUpdateServings(entry.entryId, Math.max(1, entry.servings - 1))
                            }
                          >
                            <Minus size={12} strokeWidth={1.8} />
                          </button>
                          <span className="y-mono">{entry.servings} P</span>
                          <button
                            type="button"
                            className="y-icon-btn"
                            style={{ width: 26, height: 26 }}
                            aria-label="Mehr Portionen"
                            onClick={() =>
                              onUpdateServings(entry.entryId, Math.min(16, entry.servings + 1))
                            }
                          >
                            <Plus size={12} strokeWidth={1.8} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="y-icon-btn y-icon-btn-ghost"
                          style={{ width: 26, height: 26 }}
                          aria-label="Aus Plan entfernen"
                          onClick={() => onRemove(entry.entryId)}
                        >
                          <Trash2 size={14} strokeWidth={1.6} />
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
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>

            <div className="y-sub-tabs" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`y-sub-tab ${pickerTab === 'rezepte' ? 'is-active' : ''}`}
                onClick={() => setPickerTab('rezepte')}
              >
                Rezepte <span className="y-count-quiet">{allRecipes.length}</span>
              </button>
              <button
                type="button"
                className={`y-sub-tab ${pickerTab === 'ideen' ? 'is-active' : ''}`}
                onClick={() => setPickerTab('ideen')}
              >
                Ideen <span className="y-count-quiet">{ideas.length}</span>
              </button>
            </div>

            <div className="y-search-box" style={{ marginBottom: 16 }}>
              <Search className="y-search-icon" size={16} strokeWidth={1.6} />
              <input
                type="search"
                className="y-input"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder={
                  pickerTab === 'rezepte'
                    ? 'Rezept suchen (Yummy & Gitti)'
                    : 'Essens-Idee suchen'
                }
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pickerTab === 'rezepte'
                ? pickerResults.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className="y-list-row-btn"
                      onClick={() => {
                        onAdd(pickerDay, r.id, r.servings);
                        setPickerDay(null);
                      }}
                    >
                      {r.image && <img className="y-list-thumb" src={resolveAsset(r.image)} alt="" />}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, fontSize: '0.92rem' }}>{r.title}</div>
                        <div className="y-tag-quiet">
                          {r.category}
                          {r.world === 'gitti' ? ' · Gittis Klassiker' : ''} · {r.servings}{' '}
                          {r.servingsLabel ?? 'Port'}
                        </div>
                      </div>
                      <Plus size={16} strokeWidth={1.6} color="var(--muted)" />
                    </button>
                  ))
                : pickerIdeaResults.map((idea) => (
                    <button
                      key={idea.id}
                      type="button"
                      className="y-list-row-btn"
                      onClick={() => {
                        onAddIdea(pickerDay, idea.id);
                        setPickerDay(null);
                      }}
                    >
                      <Lightbulb
                        size={16}
                        strokeWidth={1.6}
                        style={{ flexShrink: 0, color: 'var(--accent)' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, fontSize: '0.92rem' }}>{idea.title}</div>
                        <div className="y-tag-quiet">
                          {idea.category}
                          {idea.veggie ? ' · Veggie' : ''}
                          {idea.sourceNote ? ` · ${idea.sourceNote}` : ''}
                        </div>
                      </div>
                      <Plus size={16} strokeWidth={1.6} color="var(--muted)" />
                    </button>
                  ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
