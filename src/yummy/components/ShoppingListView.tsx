import { useMemo, useState } from 'react';
import { Calendar, Check, Copy, Plus, Send, Trash2, UtensilsCrossed, Wine, X } from 'lucide-react';
import type { Drink, MealIdea, Recipe, SupermarketAisle } from '../../shared/types';
import {
  AISLE_ORDER,
  aggregateIngredients,
  drinkToShoppingIngredients,
  formatAggregatedAmount,
} from '../../shared/units';
import type { CustomShoppingItem, DirectShoppingSource, PlannedMeal } from '../types';

interface ShoppingListViewProps {
  plan: PlannedMeal[];
  directSources: DirectShoppingSource[];
  allRecipes: Recipe[];
  allDrinks: Drink[];
  allIdeas: MealIdea[];
  checkedKeys: Set<string>;
  customItems: CustomShoppingItem[];
  onToggleKey: (key: string) => void;
  onAddCustom: (name: string) => void;
  onToggleCustom: (id: string) => void;
  onRemoveCustom: (id: string) => void;
  onRemoveDirectSource: (entryId: string) => void;
  onClearDirectSources: () => void;
  onClearChecked: () => void;
  onGoToRecipes: () => void;
  onGoToDrinks: () => void;
  onGoToPlanner: () => void;
}

export function ShoppingListView({
  plan,
  directSources,
  allRecipes,
  allDrinks,
  allIdeas,
  checkedKeys,
  customItems,
  onToggleKey,
  onAddCustom,
  onToggleCustom,
  onRemoveCustom,
  onRemoveDirectSource,
  onClearDirectSources,
  onClearChecked,
  onGoToRecipes,
  onGoToDrinks,
  onGoToPlanner,
}: ShoppingListViewProps) {
  const [extraInput, setExtraInput] = useState('');
  const [copied, setCopied] = useState(false);

  const recipeMap = useMemo(
    () => new Map(allRecipes.map((r) => [r.id, r])),
    [allRecipes]
  );

  const drinkMap = useMemo(
    () => new Map(allDrinks.map((d) => [d.id, d])),
    [allDrinks]
  );

  const ideaMap = useMemo(
    () => new Map(allIdeas.map((i) => [i.id, i])),
    [allIdeas]
  );

  const aggregated = useMemo(() => {
    const raw: { ingredient: Recipe['ingredients'][number]; factor: number; recipeTitle: string }[] =
      [];
    for (const entry of plan) {
      if (entry.kind === 'idea') continue;
      const recipe = recipeMap.get(entry.recipeId);
      if (!recipe) continue;
      const factor = entry.servings / recipe.servings;
      for (const ing of recipe.ingredients) {
        raw.push({ ingredient: ing, factor, recipeTitle: recipe.title });
      }
    }
    for (const src of directSources) {
      if (src.kind === 'recipe') {
        const recipe = recipeMap.get(src.itemId);
        if (!recipe) continue;
        const excluded = src.excludedIndices ? new Set(src.excludedIndices) : null;
        recipe.ingredients.forEach((ing, idx) => {
          if (excluded?.has(idx)) return;
          raw.push({ ingredient: ing, factor: src.factor, recipeTitle: recipe.title });
        });
      } else {
        const drink = drinkMap.get(src.itemId);
        if (!drink) continue;
        const ings = drinkToShoppingIngredients(drink, src.excludedIndices);
        const factor = drink.category === 'Wein' ? 1 : src.factor;
        for (const ing of ings) {
          raw.push({ ingredient: ing, factor, recipeTitle: drink.title });
        }
      }
    }
    return aggregateIngredients(raw);
  }, [plan, directSources, recipeMap, drinkMap]);

  const groupedByAisle = useMemo(() => {
    const map = new Map<SupermarketAisle, typeof aggregated>();
    for (const item of aggregated) {
      const list = map.get(item.aisle) ?? [];
      list.push(item);
      map.set(item.aisle, list);
    }
    return AISLE_ORDER.filter((a) => map.has(a)).map((aisle) => ({
      aisle,
      items: map.get(aisle)!,
    }));
  }, [aggregated]);

  const buildShareText = () => {
    const lines: string[] = ['Einkaufsliste (Yummy)', ''];
    for (const group of groupedByAisle) {
      const openItems = group.items.filter((i) => !checkedKeys.has(i.key));
      if (openItems.length === 0) continue;
      lines.push(`*${group.aisle}*`);
      for (const item of openItems) {
        const amt = formatAggregatedAmount(item.entries);
        lines.push(`- ${amt ? `${amt} ` : ''}${item.name}`);
      }
      lines.push('');
    }

    const openCustom = customItems.filter((c) => !c.checked);
    if (openCustom.length > 0) {
      lines.push('*Außerdem*');
      for (const c of openCustom) {
        lines.push(`- ${c.name}`);
      }
    }

    return lines.join('\n').trim();
  };

  const handleWhatsApp = () => {
    const text = buildShareText();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openCount =
    aggregated.filter((i) => !checkedKeys.has(i.key)).length +
    customItems.filter((c) => !c.checked).length;

  const sourceCount = plan.length + directSources.length;

  return (
    <section>
      <div className="y-page-head">
        <div>
          <p className="y-eyebrow">
            {openCount} offen · {sourceCount} {sourceCount === 1 ? 'Eintrag' : 'Einträge'}
          </p>
          <h1 className="y-page-title">Einkaufsliste</h1>
          <p className="y-page-sub">
            Addierte Mengen aus Rezepten, Drinks und Wochenplan – nach Abteilung sortiert
          </p>
        </div>

        <div className="y-actions-row">
          <button
            type="button"
            className="y-btn y-btn-primary"
            disabled={openCount === 0}
            onClick={handleWhatsApp}
          >
            <Send size={16} strokeWidth={1.6} />
            WhatsApp
          </button>
          <button
            type="button"
            className={`y-btn ${copied ? 'y-btn-confirm' : ''}`}
            disabled={openCount === 0}
            onClick={() => void handleCopy()}
          >
            {copied ? <Check size={16} strokeWidth={2} /> : <Copy size={16} strokeWidth={1.6} />}
            {copied ? 'Kopiert' : 'Kopieren'}
          </button>
          {checkedKeys.size > 0 && (
            <button type="button" className="y-btn y-btn-ghost" onClick={onClearChecked}>
              Häkchen leeren
            </button>
          )}
        </div>
      </div>

      <div className="y-shop-layout">
        <div>
          {groupedByAisle.length === 0 && customItems.length === 0 ? (
            <div className="y-panel y-empty-panel">
              <p style={{ margin: '0 0 16px', color: 'var(--ink-secondary)' }}>
                Noch keine Positionen – tippe bei Rezepten oder Drinks auf „Liste“ oder plane im Wochenplaner
              </p>
              <div className="y-actions-row" style={{ justifyContent: 'center' }}>
                <button type="button" className="y-btn y-btn-primary" onClick={onGoToRecipes}>
                  <UtensilsCrossed size={16} strokeWidth={1.6} />
                  Rezepte
                </button>
                <button type="button" className="y-btn" onClick={onGoToDrinks}>
                  <Wine size={16} strokeWidth={1.6} />
                  Drinks
                </button>
                <button type="button" className="y-btn y-btn-ghost" onClick={onGoToPlanner}>
                  <Calendar size={16} strokeWidth={1.6} />
                  Planer
                </button>
              </div>
            </div>
          ) : (
            <>
              {groupedByAisle.map(({ aisle, items }) => (
                <div key={aisle} className="y-aisle-card">
                  <h2 className="y-aisle-title">
                    <span>{aisle}</span>
                    <span className="y-mono" style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      {items.filter((i) => !checkedKeys.has(i.key)).length}/{items.length}
                    </span>
                  </h2>

                  <ul className="y-ing-list">
                    {items.map((item) => {
                      const isChecked = checkedKeys.has(item.key);
                      const amt = formatAggregatedAmount(item.entries);
                      return (
                        <li key={item.key} className="y-ing-row">
                          <button
                            type="button"
                            className={`y-ing-btn ${isChecked ? 'is-checked' : ''}`}
                            onClick={() => onToggleKey(item.key)}
                          >
                            <span className="y-check">
                              {isChecked && <Check size={12} strokeWidth={2.4} />}
                            </span>
                            <span className="y-ing-label" style={{ flex: 1 }}>
                              {amt && <span className="y-ing-amt">{amt}</span>}
                              {item.name}
                              <span className="y-shop-recipes-sub">
                                {item.recipes.join(' · ')}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}

              {customItems.length > 0 && (
                <div className="y-aisle-card">
                  <h2 className="y-aisle-title">
                    <span>Außerdem</span>
                    <span className="y-mono" style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      {customItems.filter((c) => !c.checked).length}/{customItems.length}
                    </span>
                  </h2>
                  <ul className="y-ing-list">
                    {customItems.map((c) => (
                      <li
                        key={c.id}
                        className="y-ing-row"
                        style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                      >
                        <button
                          type="button"
                          className={`y-ing-btn ${c.checked ? 'is-checked' : ''}`}
                          onClick={() => onToggleCustom(c.id)}
                        >
                          <span className="y-check">
                            {c.checked && <Check size={12} strokeWidth={2.4} />}
                          </span>
                          <span className="y-ing-label">{c.name}</span>
                        </button>
                        <button
                          type="button"
                          className="y-icon-btn y-icon-btn-ghost"
                          style={{ width: 28, height: 28 }}
                          aria-label="Eintrag entfernen"
                          onClick={() => onRemoveCustom(c.id)}
                        >
                          <Trash2 size={14} strokeWidth={1.6} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        <aside className="y-panel">
          <h2 className="y-section-h2" style={{ marginBottom: 8 }}>
            Extra hinzufügen
          </h2>
          <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Zusätzliche Dinge außerhalb des Wochenplans
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!extraInput.trim()) return;
              onAddCustom(extraInput.trim());
              setExtraInput('');
            }}
            style={{ display: 'flex', gap: 8 }}
          >
            <input
              type="text"
              className="y-input y-input-plain"
              value={extraInput}
              onChange={(e) => setExtraInput(e.target.value)}
              placeholder="z. B. Hafermilch"
            />
            <button type="submit" className="y-btn y-btn-primary" aria-label="Hinzufügen">
              <Plus size={16} strokeWidth={1.6} />
            </button>
          </form>

          {directSources.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                  Direkt hinzugefügt ({directSources.length})
                </div>
                <button
                  type="button"
                  className="y-btn y-btn-sm y-btn-ghost"
                  style={{ height: 26, padding: '0 8px', fontSize: '0.76rem' }}
                  onClick={onClearDirectSources}
                >
                  Alle entfernen
                </button>
              </div>
              <ul className="y-direct-list">
                {directSources.map((src) => {
                  const title =
                    src.kind === 'recipe'
                      ? recipeMap.get(src.itemId)?.title
                      : drinkMap.get(src.itemId)?.title;
                  if (!title) return null;
                  return (
                    <li key={src.entryId} className="y-direct-row">
                      <span className="y-direct-label">
                        {src.kind === 'drink' ? (
                          <Wine size={13} strokeWidth={1.6} style={{ flexShrink: 0, color: 'var(--muted)' }} />
                        ) : (
                          <UtensilsCrossed
                            size={13}
                            strokeWidth={1.6}
                            style={{ flexShrink: 0, color: 'var(--muted)' }}
                          />
                        )}
                        <span>
                          {title}
                          {src.scaleLabel && (
                            <span style={{ color: 'var(--muted)' }}> ({src.scaleLabel})</span>
                          )}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="y-icon-btn y-icon-btn-ghost"
                        style={{ width: 26, height: 26, flexShrink: 0 }}
                        aria-label={`${title} von Einkaufsliste entfernen`}
                        onClick={() => onRemoveDirectSource(src.entryId)}
                      >
                        <X size={13} strokeWidth={1.6} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {plan.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 8, color: 'var(--ink-secondary)' }}>
                Geplante Gerichte
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  color: 'var(--ink-secondary)',
                  fontSize: '0.84rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                {plan.map((p) => {
                  if (p.kind === 'idea') {
                    const idea = ideaMap.get(p.recipeId);
                    if (!idea) return null;
                    return (
                      <li key={p.entryId}>
                        {p.day}: {idea.title} (Idee)
                      </li>
                    );
                  }
                  const r = recipeMap.get(p.recipeId);
                  if (!r) return null;
                  return (
                    <li key={p.entryId}>
                      {p.day}: {r.title} ({p.servings} P)
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
