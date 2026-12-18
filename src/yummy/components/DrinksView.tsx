import { useMemo, useState } from 'react';
import { ExternalLink, Search, Star, Wine, X } from 'lucide-react';
import type { Drink, DrinkCategory } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';

interface DrinksViewProps {
  drinks: Drink[];
}

const DRINK_CATS: ('Alle' | DrinkCategory)[] = [
  'Alle',
  'Cocktails',
  'Aperitifs',
  'Alkoholfrei',
  'Wein',
];

export function DrinksView({ drinks }: DrinksViewProps) {
  const [cat, setCat] = useState<'Alle' | DrinkCategory>('Alle');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Drink | null>(null);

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
                  <div className="y-card-media" onClick={() => setSelected(drink)}>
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
                      onClick={() => setSelected(drink)}
                    >
                      <h2 className="y-card-title">{drink.title}</h2>
                    </button>

                    <p className="y-card-sub">{drink.subtitle}</p>

                    <div className="y-card-foot">
                      <span className="y-tag-quiet">
                        {(drink.tasteProfile ?? []).slice(0, 3).join(' · ')}
                      </span>
                      <button
                        type="button"
                        className="y-btn y-btn-sm"
                        onClick={() => setSelected(drink)}
                      >
                        Details
                      </button>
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
                    {winesByType.white.map((w) => (
                      <div key={w.id} className="y-wine-card">
                        <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
                          <span className="y-wine-dot is-white" aria-hidden="true" />
                          <div style={{ minWidth: 0 }}>
                            <div className="y-wine-name">{w.title}</div>
                            {w.tastingNotes && <div className="y-wine-note">{w.tastingNotes}</div>}
                          </div>
                        </div>
                        {w.winery && <span className="y-wine-winery">{w.winery}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {winesByType.red.length > 0 && (
                <div className="y-wine-group">
                  <h2 className="y-wine-group-title">
                    Rotwein <span className="y-count-quiet">{winesByType.red.length}</span>
                  </h2>
                  <div className="y-wine-list">
                    {winesByType.red.map((w) => (
                      <div key={w.id} className="y-wine-card">
                        <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
                          <span className="y-wine-dot is-red" aria-hidden="true" />
                          <div style={{ minWidth: 0 }}>
                            <div className="y-wine-name">{w.title}</div>
                            {w.tastingNotes && <div className="y-wine-note">{w.tastingNotes}</div>}
                          </div>
                        </div>
                        {w.winery && <span className="y-wine-winery">{w.winery}</span>}
                      </div>
                    ))}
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
              <div style={{ marginBottom: 16 }}>
                <div className="y-detail-photo-wrap">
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
                {selected.aiGeneratedImage && (
                  <p className="y-ai-caption">Symbolbild · KI-generiert</p>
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
                <h3 style={{ margin: '0 0 8px', fontSize: '0.94rem' }}>Zutaten</h3>
                <ul className="y-ing-list">
                  {selected.ingredients.map((i, idx) => (
                    <li
                      key={idx}
                      className="y-ing-row"
                      style={{
                        padding: '8px 0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <span>{i.name}</span>
                      {i.amount && <span className="y-mono">{i.amount}</span>}
                    </li>
                  ))}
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
