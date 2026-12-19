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
  'Paprika',
  'Tomaten',
  'Kartoffeln',
  'Brokkoli',
  'Karotten',
  'Zwiebeln',
  'Knoblauch',
  'Sahne',
  'Frischkäse',
  'Eier',
  'Parmesan',
  'Mozzarella',
  'Hackfleisch',
  'Hähnchen',
  'Reis',
  'Nudeln',
  'Kokosmilch',
  'Zitrone',
  'Äpfel',
  'Schokolade',
];

const PANTRY_SYNONYMS: Record<string, string[]> = {
  äpfel: ['äpfel', 'apfel'],
  apfel: ['äpfel', 'apfel'],
  karotten: ['karotte', 'möhre'],
  möhren: ['karotte', 'möhre'],
  kartoffeln: ['kartoffel'],
  tomaten: ['tomate'],
  zwiebeln: ['zwiebel'],
  nudeln: ['nudel', 'pasta', 'spaghetti', 'penne', 'rigatoni', 'udon', 'fusilli', 'tagliatelle'],
  pasta: ['nudel', 'pasta', 'spaghetti', 'penne', 'rigatoni', 'fusilli', 'tagliatelle'],
  erdbeeren: ['erdbeer'],
  blaubeeren: ['blaubeer', 'heidelbeer'],
  zitrone: ['zitron'],
  limette: ['limett'],
  hähnchen: ['hähnchen', 'hühnchen', 'geflügel'],
};

function expandNeedles(term: string): string[] {
  const low = term.toLowerCase();
  return PANTRY_SYNONYMS[low] ?? [low];
}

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
    const needleGroups = selected.map((s) => expandNeedles(s));

    return recipes
      .map((recipe) => {
        const matched: string[] = [];
        const missing: string[] = [];

        for (const ing of recipe.ingredients) {
          const lower = ing.name.toLowerCase();
          if (needleGroups.some((group) => group.some((n) => lower.includes(n)))) {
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
            <Refrigerator size={18} strokeWidth={1.6} color="var(--muted)" />
            <h2 className="y-modal-title">Was hab ich noch da?</h2>
          </div>
          <button type="button" className="y-icon-btn" aria-label="Schließen" onClick={onClose}>
            <X size={16} strokeWidth={1.6} />
          </button>
        </div>

        <p style={{ margin: '0 0 16px', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
          Zutaten antippen oder eintippen – Treffer erscheinen sortiert nach Vorrat
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addItem(input);
          }}
          style={{ display: 'flex', gap: 8, marginBottom: 16 }}
        >
          <input
            type="text"
            className="y-input y-input-plain"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Zutat, z. B. Spinat, Lachs, Miso"
          />
          <button type="submit" className="y-btn y-btn-primary">
            <Plus size={16} strokeWidth={1.6} />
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
              gap: 8,
              paddingBottom: 16,
              marginBottom: 16,
              borderBottom: '1px solid var(--line)',
            }}
          >
            <span className="y-tag-quiet">Ausgewählt</span>
            {selected.map((s) => (
              <button
                key={s}
                type="button"
                className="y-chip is-active"
                onClick={() => toggleItem(s)}
              >
                {s}
                <X size={12} strokeWidth={1.8} />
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
          <div style={{ padding: '16px 0', color: 'var(--muted)', fontSize: '0.88rem' }}>
            Wähle oben 1 bis 5 Zutaten aus deinem Vorrat
          </div>
        ) : ranked.length === 0 ? (
          <div style={{ padding: '16px 0', color: 'var(--muted)', fontSize: '0.88rem' }}>
            Kein direktes Rezept für diese Kombination gefunden
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ranked.map(({ recipe, matched, missing }) => {
              const mins = recipe.prepMinutes + (recipe.cookMinutes ?? 0);
              return (
                <button
                  key={recipe.id}
                  type="button"
                  className="y-list-row-btn"
                  onClick={() => {
                    onSelectRecipe(recipe.id);
                    onClose();
                  }}
                >
                  {recipe.image && (
                    <img className="y-list-thumb" src={resolveAsset(recipe.image)} alt="" />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 500, fontSize: '0.94rem' }}>{recipe.title}</span>
                      <span className="y-status-chip">
                        {matched.length}/{recipe.ingredients.length} da
                      </span>
                    </div>
                    <div className="y-tag-quiet" style={{ marginTop: 4 }}>
                      <Clock size={12} strokeWidth={1.6} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                      {mins} Min
                      {recipe.world === 'gitti' ? ' · Gittis Klassiker' : ''}
                      {missing.length > 0 && ` · Fehlt: ${missing.slice(0, 3).join(', ')}`}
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
