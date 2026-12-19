import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Plus, Printer, Send, Trash2, X } from 'lucide-react';
import type { Recipe, SupermarketAisle } from '../../shared/types';
import {
  AISLE_ORDER,
  aggregateIngredients,
  formatAggregatedAmount,
} from '../../shared/units';
import type { GittiCustomItem, GittiShoppingSource } from '../types';

interface GittiShoppingListProps {
  sources: GittiShoppingSource[];
  recipes: Recipe[];
  checkedKeys: Set<string>;
  customItems: GittiCustomItem[];
  onToggleKey: (key: string) => void;
  onAddCustom: (name: string) => void;
  onToggleCustom: (id: string) => void;
  onRemoveCustom: (id: string) => void;
  onRemoveSource: (entryId: string) => void;
  onClearSources: () => void;
  onClearChecked: () => void;
  onBack: () => void;
}

export function GittiShoppingListView({
  sources,
  recipes,
  checkedKeys,
  customItems,
  onToggleKey,
  onAddCustom,
  onToggleCustom,
  onRemoveCustom,
  onRemoveSource,
  onClearSources,
  onClearChecked,
  onBack,
}: GittiShoppingListProps) {
  const [extraInput, setExtraInput] = useState('');
  const [copied, setCopied] = useState(false);

  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  const aggregated = useMemo(() => {
    const raw: { ingredient: Recipe['ingredients'][number]; factor: number; recipeTitle: string }[] =
      [];
    for (const src of sources) {
      const r = recipeMap.get(src.recipeId);
      if (!r) continue;
      const factor = src.servings / r.servings;
      const excluded = src.excludedIndices ? new Set(src.excludedIndices) : null;
      r.ingredients.forEach((ing, idx) => {
        if (excluded?.has(idx)) return;
        raw.push({ ingredient: ing, factor, recipeTitle: r.title });
      });
    }
    return aggregateIngredients(raw);
  }, [sources, recipeMap]);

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
    const lines: string[] = ['Einkaufsliste (Gittis Rezepte)', ''];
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
    const url = `https://wa.me/?text=${encodeURIComponent(buildShareText())}`;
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
      <div className="gitti-topbar no-print">
        <button type="button" className="gitti-btn" onClick={onBack}>
          <ArrowLeft size={18} strokeWidth={1.6} />
          Übersicht
        </button>

        <div className="gitti-detail-actions">
          <button
            type="button"
            className="gitti-btn gitti-btn-primary"
            disabled={openCount === 0}
            onClick={handleWhatsApp}
          >
            <Send size={17} strokeWidth={1.6} />
            WhatsApp
          </button>
          <button
            type="button"
            className={`gitti-btn ${copied ? 'gitti-btn-sage' : ''}`}
            disabled={openCount === 0}
            onClick={() => void handleCopy()}
          >
            {copied ? <Check size={17} strokeWidth={2} /> : <Copy size={17} strokeWidth={1.6} />}
            {copied ? 'Kopiert' : 'Kopieren'}
          </button>
          <button
            type="button"
            className="gitti-btn"
            disabled={openCount === 0}
            onClick={() => window.print()}
            aria-label="Einkaufsliste drucken"
          >
            <Printer size={18} strokeWidth={1.6} />
            <span className="gitti-print-btn-label">Drucken</span>
          </button>
        </div>
      </div>

      <header className="gitti-shop-head">
        <div>
          <p className="gitti-eyebrow">
            {openCount} offen · {sources.length}{' '}
            {sources.length === 1 ? 'Rezept' : 'Rezepte'}
          </p>
          <h1 className="gitti-detail-title" style={{ marginBottom: 4 }}>
            Einkaufsliste
          </h1>
          <p className="gitti-detail-sub" style={{ margin: 0 }}>
            Addierte Mengen, nach Supermarkt-Abteilung sortiert
          </p>
        </div>
        {checkedKeys.size > 0 && (
          <button
            type="button"
            className="gitti-reset-link no-print"
            onClick={onClearChecked}
          >
            Häkchen leeren
          </button>
        )}
      </header>

      <div className="gitti-shop-layout">
        <div>
          {groupedByAisle.length === 0 && customItems.length === 0 ? (
            <div className="gitti-empty">
              <h2>Die Einkaufsliste ist noch leer</h2>
              <p>
                Öffne ein Rezept und tippe auf „Zutaten auf die Einkaufsliste“, oder füge rechts eigene Dinge hinzu.
              </p>
              <button type="button" className="gitti-btn gitti-btn-primary" onClick={onBack}>
                Zu den Rezepten
              </button>
            </div>
          ) : (
            <div className="gitti-shop-aisles">
              {groupedByAisle.map(({ aisle, items }) => (
                <section key={aisle} className="gitti-panel">
                  <div className="gitti-section-head">
                    <h2 className="gitti-section-title" style={{ fontSize: '1.22rem' }}>
                      {aisle}
                    </h2>
                    <span className="gitti-shop-aisle-count">
                      {items.filter((i) => !checkedKeys.has(i.key)).length}/{items.length}
                    </span>
                  </div>

                  <ul className="gitti-ing-list">
                    {items.map((item) => {
                      const isChecked = checkedKeys.has(item.key);
                      const amt = formatAggregatedAmount(item.entries);
                      return (
                        <li key={item.key} className="gitti-ing-row">
                          <button
                            type="button"
                            className={`gitti-ing-btn ${isChecked ? 'is-checked' : ''}`}
                            aria-pressed={isChecked}
                            onClick={() => onToggleKey(item.key)}
                          >
                            <span className="gitti-ing-check" aria-hidden="true">
                              {isChecked && <Check size={14} strokeWidth={2.4} />}
                            </span>
                            <span className="gitti-ing-text">
                              {amt && <span className="gitti-ing-amount">{amt}</span>}
                              {item.name}
                              <span className="gitti-shop-item-recipes">
                                {item.recipes.join(' · ')}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}

              {customItems.length > 0 && (
                <section className="gitti-panel">
                  <div className="gitti-section-head">
                    <h2 className="gitti-section-title" style={{ fontSize: '1.22rem' }}>
                      Außerdem
                    </h2>
                    <span className="gitti-shop-aisle-count">
                      {customItems.filter((c) => !c.checked).length}/{customItems.length}
                    </span>
                  </div>

                  <ul className="gitti-ing-list">
                    {customItems.map((c) => (
                      <li key={c.id} className="gitti-ing-row gitti-shop-custom-row">
                        <button
                          type="button"
                          className={`gitti-ing-btn ${c.checked ? 'is-checked' : ''}`}
                          aria-pressed={c.checked}
                          onClick={() => onToggleCustom(c.id)}
                        >
                          <span className="gitti-ing-check" aria-hidden="true">
                            {c.checked && <Check size={14} strokeWidth={2.4} />}
                          </span>
                          <span className="gitti-ing-text">{c.name}</span>
                        </button>
                        <button
                          type="button"
                          className="gitti-shop-del-btn no-print"
                          aria-label={`${c.name} entfernen`}
                          onClick={() => onRemoveCustom(c.id)}
                        >
                          <Trash2 size={17} strokeWidth={1.6} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>

        <aside className="gitti-panel no-print">
          <h2 className="gitti-section-title" style={{ fontSize: '1.2rem', marginBottom: 8 }}>
            Extra hinzufügen
          </h2>
          <p className="gitti-shop-side-sub">
            Zusätzliche Dinge wie Backpapier oder Kaffee
          </p>
          <form
            className="gitti-shop-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!extraInput.trim()) return;
              onAddCustom(extraInput.trim());
              setExtraInput('');
            }}
          >
            <input
              type="text"
              className="gitti-shop-input"
              value={extraInput}
              onChange={(e) => setExtraInput(e.target.value)}
              placeholder="z. B. Backpapier"
            />
            <button
              type="submit"
              className="gitti-btn gitti-btn-primary"
              aria-label="Hinzufügen"
            >
              <Plus size={18} strokeWidth={1.8} />
            </button>
          </form>

          {sources.length > 0 && (
            <div className="gitti-shop-sources">
              <div className="gitti-shop-sources-head">
                <strong>Auf der Liste ({sources.length})</strong>
                <button
                  type="button"
                  className="gitti-reset-link"
                  onClick={onClearSources}
                >
                  Alle entfernen
                </button>
              </div>
              <ul className="gitti-shop-sources-list">
                {sources.map((src) => {
                  const r = recipeMap.get(src.recipeId);
                  if (!r) return null;
                  return (
                    <li key={src.entryId} className="gitti-shop-source-row">
                      <span>
                        {r.title}{' '}
                        <span style={{ color: 'var(--muted)' }}>
                          ({src.servings} {r.servingsLabel ?? 'Port.'})
                        </span>
                      </span>
                      <button
                        type="button"
                        className="gitti-shop-del-btn"
                        aria-label={`${r.title} entfernen`}
                        onClick={() => onRemoveSource(src.entryId)}
                      >
                        <X size={16} strokeWidth={1.7} />
                      </button>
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
