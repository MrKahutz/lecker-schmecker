import { useMemo, useState } from 'react';
import { Calendar, Check, Copy, Plus, Send, Trash2 } from 'lucide-react';
import type { Recipe, SupermarketAisle } from '../../shared/types';
import {
  AISLE_ORDER,
  aggregateIngredients,
  formatAggregatedAmount,
} from '../../shared/units';
import type { CustomShoppingItem, PlannedMeal } from '../types';

interface ShoppingListViewProps {
  plan: PlannedMeal[];
  allRecipes: Recipe[];
  checkedKeys: Set<string>;
  customItems: CustomShoppingItem[];
  onToggleKey: (key: string) => void;
  onAddCustom: (name: string) => void;
  onToggleCustom: (id: string) => void;
  onRemoveCustom: (id: string) => void;
  onClearChecked: () => void;
  onGoToPlanner: () => void;
}

export function ShoppingListView({
  plan,
  allRecipes,
  checkedKeys,
  customItems,
  onToggleKey,
  onAddCustom,
  onToggleCustom,
  onRemoveCustom,
  onClearChecked,
  onGoToPlanner,
}: ShoppingListViewProps) {
  const [extraInput, setExtraInput] = useState('');
  const [copied, setCopied] = useState(false);

  const recipeMap = useMemo(
    () => new Map(allRecipes.map((r) => [r.id, r])),
    [allRecipes]
  );

  const aggregated = useMemo(() => {
    const raw: { ingredient: Recipe['ingredients'][number]; factor: number; recipeTitle: string }[] =
      [];
    for (const entry of plan) {
      const recipe = recipeMap.get(entry.recipeId);
      if (!recipe) continue;
      const factor = entry.servings / recipe.servings;
      for (const ing of recipe.ingredients) {
        raw.push({ ingredient: ing, factor, recipeTitle: recipe.title });
      }
    }
    return aggregateIngredients(raw);
  }, [plan, recipeMap]);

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

  return (
    <section>
      <div className="y-page-head">
        <div>
          <h1 className="y-page-title">Einkaufsliste</h1>
          <p className="y-page-sub">
            {openCount} offene {openCount === 1 ? 'Position' : 'Positionen'} aus {plan.length} geplanten{' '}
            {plan.length === 1 ? 'Gericht' : 'Gerichten'}, nach Supermarkt-Abteilung sortiert.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="y-btn y-btn-olive"
            disabled={openCount === 0}
            onClick={handleWhatsApp}
          >
            <Send size={15} strokeWidth={1.75} />
            Per WhatsApp senden
          </button>
          <button
            type="button"
            className="y-btn"
            disabled={openCount === 0}
            onClick={() => void handleCopy()}
          >
            <Copy size={15} strokeWidth={1.75} />
            {copied ? 'Kopiert' : 'Kopieren'}
          </button>
          {checkedKeys.size > 0 && (
            <button type="button" className="y-btn y-btn-ghost" onClick={onClearChecked}>
              Häkchen zurücksetzen
            </button>
          )}
        </div>
      </div>

      <div className="y-shop-layout">
        <div>
          {groupedByAisle.length === 0 && customItems.length === 0 ? (
            <div className="y-panel" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)' }}>
                Deine Einkaufsliste ist noch leer. Plane zuerst ein paar Gerichte im Wochenplaner.
              </p>
              <button type="button" className="y-btn y-btn-primary" onClick={onGoToPlanner}>
                <Calendar size={16} strokeWidth={1.75} />
                Zum Wochenplaner
              </button>
            </div>
          ) : (
            <>
              {groupedByAisle.map(({ aisle, items }) => (
                <div key={aisle} className="y-aisle-card">
                  <h2 className="y-aisle-title">
                    <span>{aisle}</span>
                    <span className="y-mono" style={{ fontSize: '0.8rem' }}>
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
                              {isChecked && <Check size={13} strokeWidth={2.5} />}
                            </span>
                            <span className="y-ing-label" style={{ flex: 1 }}>
                              {amt && <span className="y-ing-amt">{amt}</span>}
                              {item.name}
                              <span
                                style={{
                                  display: 'block',
                                  fontSize: '0.78rem',
                                  color: 'var(--text-muted)',
                                }}
                              >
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
                    <span className="y-mono" style={{ fontSize: '0.8rem' }}>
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
                            {c.checked && <Check size={13} strokeWidth={2.5} />}
                          </span>
                          <span className="y-ing-label">{c.name}</span>
                        </button>
                        <button
                          type="button"
                          className="y-icon-btn"
                          style={{ width: 28, height: 28, border: 0 }}
                          aria-label="Eintrag entfernen"
                          onClick={() => onRemoveCustom(c.id)}
                        >
                          <Trash2 size={14} strokeWidth={1.75} />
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
          <h2 className="y-section-h2" style={{ marginBottom: 10 }}>
            Extra hinzufügen
          </h2>
          <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Was unabhängig vom Wochenplan noch in den Korb soll (z. B. Hafermilch, Espressobohnen).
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
            <button type="submit" className="y-btn y-btn-primary">
              <Plus size={16} strokeWidth={1.75} />
            </button>
          </form>

          {plan.length > 0 && (
            <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}>
                Berücksichtigte Gerichte
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  color: 'var(--text-secondary)',
                  fontSize: '0.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                {plan.map((p) => {
                  const r = recipeMap.get(p.recipeId);
                  if (!r) return null;
                  return (
                    <li key={p.entryId}>
                      {p.day}: {r.title} ({p.servings} P.)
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
