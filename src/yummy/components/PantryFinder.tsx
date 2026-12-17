import { useMemo, useState } from 'react';
import { Clock, Plus, Refrigerator, X } from 'lucide-react';
import type { Recipe } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';

interface PantryFinderProps {
  recipes: Recipe[];
  onSelectRecipe: (id: string) => void;
  onClose: () => void;
}

const QUICK_STAPLES = [
  'Zitrone',
  'Knoblauch',
  'Eier',
  'Butter',
  'Parmesan',
  'Feta',
  'Tomaten',
  'Lachs',
  'Avocado',
  'Blumenkohl',
  'Kichererbsen',
  'Burrata',
  'Ricotta',
  'Kartoffeln',
  'Äpfel',
];

export function PantryFinder({ recipes, onSelectRecipe, onClose }: PantryFinderProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [input, setInput] = useState('');

  const addItem = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    if (!selected.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSelected((prev) => [...prev, clean]);
    }
    setInput('');
  };

  const toggleItem = (term: string) => {
    setSelected((prev) =>
      prev.some((s) => s.toLowerCase() === term.toLowerCase())
        ? prev.filter((s) => s.toLowerCase() !== term.toLowerCase())
        : [...prev, term]
    );
  };

  const ranked = useMemo(() => {
    if (selected.length === 0) return [];
    const needles = selected.map((s) => s.toLowerCase());

    return recipes
      .map((recipe) => {
        const matched: string[] = [];
        const missing: string[] = [];

        for (const ing of recipe.ingredients) {
          const lower = ing.name.toLowerCase();
          if (needles.some((n) => lower.includes(n))) {
            matched.push(ing.name);
          } else {
            missing.push(ing.name);
          }
        }

        const ratio = recipe.ingredients.length > 0 ? matched.length / recipe.ingredients.length : 0;
        return { recipe, matched, missing, ratio };
      })
      .filter((r) => r.matched.length > 0)
      .sort((a, b) => b.matched.length - a.matched.length || b.ratio - a.ratio);
  }, [recipes, selected]);

  return (
    <div
      className="y-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Zutaten-Finder"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="y-modal">
        <div className="y-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Refrigerator size={20} strokeWidth={1.75} />
            <h2 className="y-modal-title">Was hab ich noch da</h2>
          </div>
          <button type="button" className="y-icon-btn" aria-label="Schließen" onClick={onClose}>
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Zutaten eintippen oder antippen – wir zeigen sofort passende Rezepte nach Trefferquote.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addItem(input);
          }}
          style={{ display: 'flex', gap: 8, marginBottom: 14 }}
        >
          <input
            type="text"
            className="y-input y-input-plain"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Zutat hinzufügen, z. B. Spinat, Lachs, Miso"
          />
          <button type="submit" className="y-btn y-btn-primary">
            <Plus size={16} strokeWidth={1.75} />
            Dazu
          </button>
        </form>

        <div className="y-chips" style={{ marginBottom: 16 }}>
          {QUICK_STAPLES.map((item) => {
            const active = selected.some((s) => s.toLowerCase() === item.toLowerCase());
            return (
              <button
                key={item}
                type="button"
                className={`y-chip ${active ? 'is-active' : ''}`}
                onClick={() => toggleItem(item)}
              >
                {item}
              </button>
            );
          })}
        </div>

        {selected.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
              paddingBottom: 14,
              marginBottom: 14,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <span className="y-tag-quiet">Ausgewählt:</span>
            {selected.map((s) => (
              <button
                key={s}
                type="button"
                className="y-chip is-active"
                style={{ height: 28, fontSize: '0.78rem' }}
                onClick={() => toggleItem(s)}
              >
                {s}
                <X size={12} strokeWidth={2} />
              </button>
            ))}
            <button
              type="button"
              className="y-btn y-btn-ghost y-btn-sm"
              onClick={() => setSelected([])}
            >
              Zurücksetzen
            </button>
          </div>
        )}

        {selected.length === 0 ? (
          <div style={{ padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Wähle oben 1 bis 5 Zutaten aus, die gerade im Kühlschrank oder Vorrat sind.
          </div>
        ) : ranked.length === 0 ? (
          <div style={{ padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Kein Rezept passt direkt zu dieser Kombination – probiere allgemeinere Begriffe.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {ranked.map(({ recipe, matched, missing }) => {
              const mins = recipe.prepMinutes + (recipe.cookMinutes ?? 0);
              return (
                <button
                  key={recipe.id}
                  type="button"
                  onClick={() => {
                    onSelectRecipe(recipe.id);
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-raised)',
                    textAlign: 'left',
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={resolveAsset(recipe.image)}
                    alt=""
                    style={{ width: 72, height: 56, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.96rem' }}>{recipe.title}</span>
                      <span className="y-match-pill">
                        {matched.length} von {recipe.ingredients.length} da
                      </span>
                    </div>
                    <div className="y-tag-quiet" style={{ marginTop: 4 }}>
                      <Clock size={12} strokeWidth={1.75} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                      {mins} Min.
                      {recipe.world === 'gitti' ? ' · Gittis Klassiker' : ''}
                      {missing.length > 0 && ` · Fehlt u. a.: ${missing.slice(0, 3).join(', ')}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
