import { useMemo, useState } from 'react';
import { Search, Star, Wine, X } from 'lucide-react';
import type { Drink, DrinkCategory } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';

interface DrinksViewProps {
  drinks: Drink[];
}

const DRINK_CATS: ('Alle' | DrinkCategory)[] = [
  'Alle',
  'Cocktails',
  'Aperitifs',
  'Wein',
  'Alkoholfrei',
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
        (d.tasteProfile ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [drinks, cat, query]);

  return (
    <section>
      <div className="y-page-head">
        <div>
          <h1 className="y-page-title">Drinks & Wein</h1>
          <p className="y-page-sub">
            Hausbar, Aperitifs und Lieblingsweine – bald direkt ergänzt aus Notion.
          </p>
        </div>
      </div>

      <div className="y-toolbar">
        <div className="y-search-box">
          <Search className="y-search-icon" size={16} strokeWidth={1.75} />
          <input
            type="search"
            className="y-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Drink, Wein oder Geschmacksnote suchen"
          />
        </div>
      </div>

      <div className="y-chips">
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
        <div className="y-panel" style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}>
          Kein Eintrag in dieser Kategorie.
        </div>
      ) : (
        <div className="y-grid">
          {filtered.map((drink) => (
            <article key={drink.id} className="y-card">
              <div className="y-card-media" onClick={() => setSelected(drink)}>
                <img src={resolveAsset(drink.image)} alt={drink.title} loading="lazy" />
              </div>
              <div className="y-card-body">
                <div className="y-card-meta">
                  <span>{drink.category}</span>
                  {drink.rating && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Star size={13} strokeWidth={1.75} fill="currentColor" />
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
                  <Wine size={14} strokeWidth={1.75} />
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
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            <img
              src={resolveAsset(selected.image)}
              alt={selected.title}
              style={{
                width: '100%',
                aspectRatio: '16 / 10',
                objectFit: 'cover',
                borderRadius: 'var(--radius-md)',
                marginBottom: 14,
              }}
            />

            <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>
              {selected.tastingNotes}
            </p>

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
            </div>

            {selected.ingredients && selected.ingredients.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem' }}>Zutaten</h3>
                <ul className="y-ing-list">
                  {selected.ingredients.map((i, idx) => (
                    <li
                      key={idx}
                      className="y-ing-row"
                      style={{ padding: '8px 0', display: 'flex', justifyContent: 'space-between', gap: 12 }}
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
                <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem' }}>Zubereitung</h3>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    color: 'var(--text-secondary)',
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
