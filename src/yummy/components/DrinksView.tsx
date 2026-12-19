import { useMemo, useState } from 'react';
import { Check, ExternalLink, Minus, Plus, Search, ShoppingBag, Star, Wine, X } from 'lucide-react';
import type { Drink, DrinkCategory } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';
import { formatAmount, parseDrinkIngredient, scaleAmount } from '../../shared/units';

interface DrinksViewProps {
  drinks: Drink[];
  shoppingDrinkIds: Set<string>;
  onAddDrinkToShopping: (
    drink: Drink,
    glasses: number,
    excludedIndices?: number[]
  ) => void;
  onRemoveDrinkFromShopping: (drinkId: string) => void;
  onGoToShopping: () => void;
}

const DRINK_CATS: ('Alle' | DrinkCategory)[] = [
  'Alle',
  'Cocktails',
  'Aperitifs',
  'Alkoholfrei',
  'Wein',
];

export function DrinksView({
  drinks,
  shoppingDrinkIds,
  onAddDrinkToShopping,
  onRemoveDrinkFromShopping,
  onGoToShopping,
}: DrinksViewProps) {
  const [cat, setCat] = useState<'Alle' | DrinkCategory>('Alle');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Drink | null>(null);
  const [glasses, setGlasses] = useState(1);
  const [checkedIngs, setCheckedIngs] = useState<Set<number>>(() => new Set());

  const isBatchDrink = (drink: Drink) =>
    drink.title.toLowerCase().includes('likör') ||
    (drink.tags ?? []).includes('Likör');

  const formatDrinkScale = (drink: Drink, count: number) => {
    if (isBatchDrink(drink)) {
      return count === 1 ? '1 Rezept' : `${count}× Rezept`;
    }
    return `${count} ${count === 1 ? 'Glas' : 'Gläser'}`;
  };

  const openDrink = (drink: Drink) => {
    setSelected(drink);
    setGlasses(1);
    setCheckedIngs(new Set());
  };

  const toggleDrinkIng = (idx: number) => {
    setCheckedIngs((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drinks.filter((d) => {
      if (cat !== 'Alle' && d.category !== cat) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q) ||
        d.tastingNotes.toLowerCase().includes(q) ||
        (d.winery ?? '').toLowerCase().includes(q) ||
        (d.wineType ?? '').toLowerCase().includes(q) ||
        (d.tasteProfile ?? []).some((t) => t.toLowerCase().includes(q)) ||
        (d.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [drinks, cat, query]);

  const mixedDrinks = useMemo(() => filtered.filter((d) => d.category !== 'Wein'), [filtered]);
  const wines = useMemo(() => filtered.filter((d) => d.category === 'Wein'), [filtered]);

  const winesByType = useMemo(() => {
    const white = wines.filter((w) => w.wineType !== 'Rotwein');
    const red = wines.filter((w) => w.wineType === 'Rotwein');
    return { white, red };
  }, [wines]);

  return (
    <section>
      <div className="y-page-head">
        <div>
          <p className="y-eyebrow">Hausbar & Weinkeller · {drinks.length} Einträge</p>
          <h1 className="y-page-title">Drinks & Wein</h1>
          <p className="y-page-sub">
            Cocktails, Aperitifs, Alkoholfreies und Lieblingsweine
          </p>
        </div>
      </div>

      <div className="y-toolbar">
        <div className="y-search-box">
          <Search className="y-search-icon" size={16} strokeWidth={1.6} />
          <input
            type="search"
            className="y-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suche nach Drink, Wein, Weingut oder Note"
          />
        </div>
      </div>

      <div className="y-chips is-scroll-rail">
        {DRINK_CATS.map((c) => (
          <button
            key={c}
            type="button"
            className={`y-chip ${cat === c ? 'is-active' : ''}`}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="y-panel y-empty-panel" style={{ color: 'var(--ink-secondary)' }}>
          Kein Eintrag für diese Suche
        </div>
      ) : (
        <>
          {mixedDrinks.length > 0 && (
            <div className="y-grid">
              {mixedDrinks.map((drink) => (
                <article key={drink.id} className="y-card">
                  <div className="y-card-media" onClick={() => openDrink(drink)}>
                    {drink.image ? (
                      <img src={resolveAsset(drink.image)} alt={drink.title} loading="lazy" />
                    ) : (
                      <div className="y-media-fallback">
                        <Wine size={22} strokeWidth={1.5} />
                        <span className="y-media-fallback-title">{drink.title}</span>
                      </div>
                    )}
                    {drink.image && drink.aiGeneratedImage && (
                      <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                        KI-Bild
                      </span>
                    )}
                  </div>
                  <div className="y-card-body">
                    <div className="y-card-meta">
                      <span>{drink.category}</span>
                      {drink.rating && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Star size={13} strokeWidth={1.6} fill="currentColor" />
                          <span className="y-mono">{drink.rating}/5</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      className="y-card-title-btn"
                      onClick={() => openDrink(drink)}
                    >
                      <h2 className="y-card-title">{drink.title}</h2>
                    </button>

                    <p className="y-card-sub">{drink.subtitle}</p>

                    <div className="y-card-foot">
                      <span className="y-tag-quiet">
                        {(drink.tasteProfile ?? []).slice(0, 2).join(' · ')}
                      </span>
                      <div className="y-card-actions">
                        <button
                          type="button"
                          className={`y-btn y-btn-sm ${shoppingDrinkIds.has(drink.id) ? 'y-btn-confirm' : ''}`}
                          onClick={() => {
                            if (shoppingDrinkIds.has(drink.id)) {
                              onRemoveDrinkFromShopping(drink.id);
                            } else {
                              onAddDrinkToShopping(drink, 1);
                            }
                          }}
                        >
                          {shoppingDrinkIds.has(drink.id) ? (
                            <Check size={14} strokeWidth={2} />
                          ) : (
                            <ShoppingBag size={14} strokeWidth={1.6} />
                          )}
                          {shoppingDrinkIds.has(drink.id) ? 'Auf Liste' : 'Liste'}
                        </button>
                        <button
                          type="button"
                          className="y-btn y-btn-sm y-btn-ghost"
                          onClick={() => openDrink(drink)}
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {wines.length > 0 && (
            <div className={mixedDrinks.length > 0 ? 'y-wine-section' : ''}>
              {winesByType.white.length > 0 && (
                <div className="y-wine-group">
                  <h2 className="y-wine-group-title">
                    Weißwein <span className="y-count-quiet">{winesByType.white.length}</span>
                  </h2>
                  <div className="y-wine-list">
                    {winesByType.white.map((w) => {
                      const inList = shoppingDrinkIds.has(w.id);
                      return (
                        <div key={w.id} className="y-wine-card">
                          <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
                            <span className="y-wine-dot is-white" aria-hidden="true" />
                            <div style={{ minWidth: 0 }}>
                              <div className="y-wine-name">{w.title}</div>
                              {w.tastingNotes && <div className="y-wine-note">{w.tastingNotes}</div>}
                            </div>
                          </div>
                          <div className="y-wine-right">
                            {w.winery && <span className="y-wine-winery">{w.winery}</span>}
                            <button
                              type="button"
                              className={`y-icon-btn ${inList ? 'y-btn-confirm' : ''}`}
                              style={{ width: 34, height: 34 }}
                              aria-label={
                                inList
                                  ? `${w.title} von Einkaufsliste entfernen`
                                  : `${w.title} auf Einkaufsliste`
                              }
                              title={inList ? 'Auf der Einkaufsliste' : 'Flasche auf Einkaufsliste'}
                              onClick={() => {
                                if (inList) onRemoveDrinkFromShopping(w.id);
                                else onAddDrinkToShopping(w, 1);
                              }}
                            >
                              {inList ? (
                                <Check size={15} strokeWidth={2} />
                              ) : (
                                <ShoppingBag size={15} strokeWidth={1.6} />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {winesByType.red.length > 0 && (
                <div className="y-wine-group">
                  <h2 className="y-wine-group-title">
                    Rotwein <span className="y-count-quiet">{winesByType.red.length}</span>
                  </h2>
                  <div className="y-wine-list">
                    {winesByType.red.map((w) => {
                      const inList = shoppingDrinkIds.has(w.id);
                      return (
                        <div key={w.id} className="y-wine-card">
                          <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
                            <span className="y-wine-dot is-red" aria-hidden="true" />
                            <div style={{ minWidth: 0 }}>
                              <div className="y-wine-name">{w.title}</div>
                              {w.tastingNotes && <div className="y-wine-note">{w.tastingNotes}</div>}
                            </div>
                          </div>
                          <div className="y-wine-right">
                            {w.winery && <span className="y-wine-winery">{w.winery}</span>}
                            <button
                              type="button"
                              className={`y-icon-btn ${inList ? 'y-btn-confirm' : ''}`}
                              style={{ width: 34, height: 34 }}
                              aria-label={
                                inList
                                  ? `${w.title} von Einkaufsliste entfernen`
                                  : `${w.title} auf Einkaufsliste`
                              }
                              title={inList ? 'Auf der Einkaufsliste' : 'Flasche auf Einkaufsliste'}
                              onClick={() => {
                                if (inList) onRemoveDrinkFromShopping(w.id);
                                else onAddDrinkToShopping(w, 1);
                              }}
                            >
                              {inList ? (
                                <Check size={15} strokeWidth={2} />
                              ) : (
                                <ShoppingBag size={15} strokeWidth={1.6} />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {selected && (
        <div
          className="y-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="y-modal">
            <div className="y-modal-head">
              <div>
                <div className="y-card-meta" style={{ marginBottom: 4 }}>
                  <Wine size={14} strokeWidth={1.6} />
                  <span>{selected.category}</span>
                  {selected.vintageOrOrigin && <span>· {selected.vintageOrOrigin}</span>}
                </div>
                <h2 className="y-modal-title">{selected.title}</h2>
              </div>
              <button
                type="button"
                className="y-icon-btn"
                aria-label="Schließen"
                onClick={() => setSelected(null)}
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>

            {selected.image && (
              <div className="y-detail-photo-wrap" style={{ marginBottom: 16 }}>
                <img
                  src={resolveAsset(selected.image)}
                  alt={selected.title}
                  style={{
                    display: 'block',
                    width: '100%',
                    aspectRatio: '16 / 10',
                    objectFit: 'cover',
                    borderRadius: 'var(--r-control)',
                  }}
                />
                {selected.aiGeneratedImage && (
                  <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                    KI-Bild
                  </span>
                )}
              </div>
            )}

            <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)' }}>
              {selected.tastingNotes}
            </p>

            {(selected.glass || selected.garnish || selected.occasion || selected.sourceUrl || selected.sourceNote) && (
              <div className="y-drink-meta-grid">
                {selected.glass && (
                  <div>
                    <div className="y-drink-meta-label">Glas</div>
                    <div className="y-drink-meta-val">{selected.glass}</div>
                  </div>
                )}
                {selected.garnish && (
                  <div>
                    <div className="y-drink-meta-label">Garnitur</div>
                    <div className="y-drink-meta-val">{selected.garnish}</div>
                  </div>
                )}
                {selected.occasion && (
                  <div>
                    <div className="y-drink-meta-label">Passt zu</div>
                    <div className="y-drink-meta-val">{selected.occasion}</div>
                  </div>
                )}
                {(selected.sourceUrl || selected.sourceNote) && (
                  <div>
                    <div className="y-drink-meta-label">Quelle</div>
                    <div className="y-drink-meta-val">
                      {selected.sourceUrl ? (
                        <a
                          className="y-source-link"
                          href={selected.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <ExternalLink size={13} strokeWidth={1.6} />
                          Link
                        </a>
                      ) : (
                        selected.sourceNote
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {selected.ingredients && selected.ingredients.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div className="y-panel-head" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '0.94rem' }}>Zutaten</h3>
                  <div className="y-stepper-btns">
                    <button
                      type="button"
                      className="y-icon-btn"
                      style={{ width: 32, height: 32 }}
                      aria-label="Weniger Gläser"
                      disabled={glasses <= 1}
                      onClick={() => setGlasses((g) => Math.max(1, g - 1))}
                    >
                      <Minus size={14} strokeWidth={1.6} />
                    </button>
                    <span className="y-mono" style={{ minWidth: 74, textAlign: 'center', fontSize: '0.84rem' }}>
                      {formatDrinkScale(selected, glasses)}
                    </span>
                    <button
                      type="button"
                      className="y-icon-btn"
                      style={{ width: 32, height: 32 }}
                      aria-label="Mehr Gläser"
                      disabled={glasses >= 24}
                      onClick={() => setGlasses((g) => Math.min(24, g + 1))}
                    >
                      <Plus size={14} strokeWidth={1.6} />
                    </button>
                  </div>
                </div>

                <div className="y-shop-cta" style={{ marginBottom: 12 }}>
                  {shoppingDrinkIds.has(selected.id) ? (
                    <div className="y-shop-cta-active">
                      <button
                        type="button"
                        className="y-btn y-btn-confirm"
                        style={{ flex: 1 }}
                        onClick={() => {
                          setSelected(null);
                          onGoToShopping();
                        }}
                      >
                        <Check size={16} strokeWidth={2} />
                        Auf der Einkaufsliste · Ansehen
                      </button>
                      <button
                        type="button"
                        className="y-icon-btn"
                        aria-label="Von Einkaufsliste entfernen"
                        title="Von Einkaufsliste entfernen"
                        onClick={() => onRemoveDrinkFromShopping(selected.id)}
                      >
                        <X size={16} strokeWidth={1.6} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="y-btn y-btn-primary y-shop-cta-btn"
                      onClick={() => {
                        const hasPartial =
                          checkedIngs.size > 0 && checkedIngs.size < selected.ingredients!.length;
                        onAddDrinkToShopping(
                          selected,
                          glasses,
                          hasPartial ? Array.from(checkedIngs) : undefined
                        );
                      }}
                    >
                      <ShoppingBag size={16} strokeWidth={1.6} />
                      {checkedIngs.size > 0 && checkedIngs.size < selected.ingredients.length
                        ? `Fehlende auf Einkaufsliste (${selected.ingredients.length - checkedIngs.size})`
                        : 'Zutaten auf Einkaufsliste'}
                    </button>
                  )}
                  {checkedIngs.size > 0 &&
                    checkedIngs.size < selected.ingredients.length &&
                    !shoppingDrinkIds.has(selected.id) && (
                      <p className="y-shop-cta-hint">
                        Abgehakte Zutaten werden übersprungen
                      </p>
                    )}
                </div>

                <ul className="y-ing-list">
                  {selected.ingredients.map((i, idx) => {
                    const isChecked = checkedIngs.has(idx);
                    const parsed = parseDrinkIngredient(i);
                    const scaled = scaleAmount(parsed.amount, glasses);
                    const displayAmt =
                      scaled !== undefined
                        ? [formatAmount(scaled, parsed.unit), parsed.unit]
                            .filter(Boolean)
                            .join(' ')
                        : i.amount ?? '';
                    return (
                      <li key={idx} className="y-ing-row">
                        <button
                          type="button"
                          className={`y-ing-btn ${isChecked ? 'is-checked' : ''}`}
                          onClick={() => toggleDrinkIng(idx)}
                        >
                          <span className="y-check">
                            {isChecked && <Check size={12} strokeWidth={2.4} />}
                          </span>
                          <span className="y-ing-label" style={{ flex: 1 }}>
                            {displayAmt && <span className="y-ing-amt">{displayAmt}</span>}
                            {i.name}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {selected.steps && selected.steps.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '0.94rem' }}>Zubereitung</h3>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {selected.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
