import { useMemo, useState } from 'react';
import { CalendarPlus, Check, Search } from 'lucide-react';
import type { MealIdea, YummyCategory } from '../../shared/types';
import { WEEK_DAYS, type WeekDay } from '../types';

interface IdeasViewProps {
  ideas: MealIdea[];
  onAddIdeaToPlan: (day: WeekDay, ideaId: string) => void;
}

const IDEA_CAT_ORDER: YummyCategory[] = [
  'Hauptgericht',
  'Salat',
  'Beilage',
  'Suppe',
  'Backen',
  'Dessert',
  'Sonstiges',
];

export function IdeasView({ ideas, onAddIdeaToPlan }: IdeasViewProps) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('Alle');
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
  const [plannedMap, setPlannedMap] = useState<Record<string, WeekDay>>({});

  const availableFilters = useMemo(() => {
    const present = new Set(ideas.map((i) => i.category));
    const list: string[] = ['Alle', 'Veggie'];
    for (const c of IDEA_CAT_ORDER) {
      if (present.has(c)) list.push(c);
    }
    return list;
  }, [ideas]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (activeFilter === 'Veggie' && !idea.veggie) return false;
      if (
        activeFilter !== 'Alle' &&
        activeFilter !== 'Veggie' &&
        idea.category !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.category.toLowerCase().includes(q) ||
        (idea.sourceNote ?? '').toLowerCase().includes(q) ||
        (idea.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [ideas, query, activeFilter]);

  return (
    <div>
      <div className="y-toolbar">
        <div className="y-search-box">
          <Search className="y-search-icon" size={16} strokeWidth={1.6} />
          <input
            type="search"
            className="y-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suche nach Idee, Kategorie oder Tag"
          />
        </div>
      </div>

      <div className="y-chips is-scroll-rail">
        {availableFilters.map((f) => (
          <button
            key={f}
            type="button"
            className={`y-chip ${activeFilter === f ? 'is-active' : ''}`}
            onClick={() => setActiveFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="y-panel y-empty-panel">
          <p style={{ margin: '0 0 16px', color: 'var(--ink-secondary)' }}>
            Keine Idee für diese Auswahl
          </p>
          <button
            type="button"
            className="y-btn"
            onClick={() => {
              setQuery('');
              setActiveFilter('Alle');
            }}
          >
            Filter zurücksetzen
          </button>
        </div>
      ) : (
        <div className="y-idea-grid">
          {filtered.map((idea) => {
            const addedDay = plannedMap[idea.id];
            const isOpen = openPopoverId === idea.id;
            return (
              <article key={idea.id} className="y-idea-card">
                <div className="y-idea-top">
                  <div className="y-card-meta">
                    <span>{idea.category}</span>
                    {idea.veggie && <span>· Veggie</span>}
                    {idea.sourceNote && <span>· {idea.sourceNote}</span>}
                  </div>
                  <h2 className="y-idea-title">{idea.title}</h2>
                  {idea.tags && idea.tags.length > 0 && (
                    <div className="y-idea-tags">
                      {idea.tags
                        .filter((t) => t !== 'Veggie')
                        .slice(0, 3)
                        .map((tag) => (
                          <span key={tag} className="y-featured-tag">
                            {tag}
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                <div className="y-popover-wrap" style={{ flexShrink: 0 }}>
                  <button
                    type="button"
                    className={`y-btn y-btn-sm ${addedDay ? 'y-btn-confirm' : ''}`}
                    onClick={() => setOpenPopoverId(isOpen ? null : idea.id)}
                  >
                    {addedDay ? (
                      <Check size={14} strokeWidth={2} />
                    ) : (
                      <CalendarPlus size={14} strokeWidth={1.6} />
                    )}
                    {addedDay ? addedDay.slice(0, 2) : 'Planen'}
                  </button>

                  {isOpen && (
                    <div className="y-popover" role="menu">
                      {WEEK_DAYS.map((day) => (
                        <button
                          key={day}
                          type="button"
                          role="menuitem"
                          className="y-popover-item"
                          onClick={() => {
                            onAddIdeaToPlan(day, idea.id);
                            setPlannedMap((prev) => ({ ...prev, [idea.id]: day }));
                            setOpenPopoverId(null);
                          }}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
