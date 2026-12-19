import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Heart,
  Lightbulb,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { GittiCategory, MealIdea, Recipe, YummyCategory } from '../../shared/types';
import { resolveAsset } from '../../shared/pwa';

export type SwipeItem =
  | { kind: 'recipe'; key: string; recipe: Recipe }
  | { kind: 'idea'; key: string; idea: MealIdea };

interface SwipeDecision {
  item: SwipeItem;
  action: 'like' | 'pass';
}

const SWIPE_CATEGORIES: YummyCategory[] = [
  'Hauptgericht',
  'Suppe',
  'Salat',
  'Beilage',
  'Frühstück',
  'Backen',
  'Plätzchen',
  'Eis',
  'Dessert',
  'Sonstiges',
];

function normalizeSwipeCategory(cat: GittiCategory | YummyCategory): YummyCategory {
  switch (cat) {
    case 'Hauptgerichte':
      return 'Hauptgericht';
    case 'Suppen & Eintöpfe':
      return 'Suppe';
    case 'Salate & Beilagen':
      return 'Salat';
    case 'Kuchen & Gebäck':
      return 'Backen';
    case 'Desserts & Süßes':
      return 'Dessert';
    case 'Feste & Weihnachten':
      return 'Sonstiges';
    default:
      return cat;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface SwipeViewProps {
  yummyRecipes: Recipe[];
  gittiRecipes: Recipe[];
  ideas: MealIdea[];
  shoppingRecipeIds: Set<string>;
  onOpenRecipe: (id: string) => void;
  onQuickPlanRecipe: (recipe: Recipe) => void;
  onQuickPlanIdea: (idea: MealIdea) => void;
  onToggleRecipeShopping: (recipe: Recipe) => void;
  onPlanMany: (items: SwipeItem[]) => void;
  onAddManyToShopping: (recipes: Recipe[]) => void;
  onGoToPlanner: () => void;
  onGoToShopping: () => void;
}

const SWIPE_THRESHOLD = 92;

export function SwipeView({
  yummyRecipes,
  gittiRecipes,
  ideas,
  shoppingRecipeIds,
  onOpenRecipe,
  onQuickPlanRecipe,
  onQuickPlanIdea,
  onToggleRecipeShopping,
  onPlanMany,
  onAddManyToShopping,
  onGoToPlanner,
  onGoToShopping,
}: SwipeViewProps) {
  const [maxMinutes, setMaxMinutes] = useState<number | null>(null);
  const [onlyVeggie, setOnlyVeggie] = useState(false);
  const [includeIdeas, setIncludeIdeas] = useState(true);
  const [includeGitti, setIncludeGitti] = useState(true);
  const [selectedCats, setSelectedCats] = useState<Set<YummyCategory>>(
    () => new Set<YummyCategory>(['Hauptgericht'])
  );
  const [catsOpen, setCatsOpen] = useState(false);

  // Shuffled session order & history
  const [seed, setSeed] = useState(1);
  const [runoffKeys, setRunoffKeys] = useState<Set<string> | null>(null);
  const [history, setHistory] = useState<SwipeDecision[]>([]);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [bulkPlanned, setBulkPlanned] = useState(false);
  const [bulkShopped, setBulkShopped] = useState(false);
  const [singlePlannedKeys, setSinglePlannedKeys] = useState<Set<string>>(() => new Set());

  // Pointer drag state
  const [drag, setDrag] = useState<{ x: number; y: number; dragging: boolean }>({
    x: 0,
    y: 0,
    dragging: false,
  });
  const [flyOut, setFlyOut] = useState<'left' | 'right' | null>(null);
  const pointerRef = useRef<{ id: number; startX: number; startY: number } | null>(null);
  const animatingRef = useRef(false);

  const availableCategories = useMemo(() => {
    const present = new Set<YummyCategory>();
    for (const r of yummyRecipes) present.add(normalizeSwipeCategory(r.category));
    for (const r of gittiRecipes) present.add(normalizeSwipeCategory(r.category));
    for (const i of ideas) present.add(i.category);
    return SWIPE_CATEGORIES.filter((c) => present.has(c));
  }, [yummyRecipes, gittiRecipes, ideas]);

  const allPool = useMemo<SwipeItem[]>(() => {
    const out: SwipeItem[] = [];
    const baseRecipes = includeGitti ? [...yummyRecipes, ...gittiRecipes] : yummyRecipes;

    for (const r of baseRecipes) {
      if (!selectedCats.has(normalizeSwipeCategory(r.category))) continue;
      if (onlyVeggie && !r.veggie) continue;
      if (maxMinutes !== null && r.prepMinutes + (r.cookMinutes ?? 0) > maxMinutes) continue;
      out.push({ kind: 'recipe', key: `r:${r.id}`, recipe: r });
    }

    if (includeIdeas) {
      for (const idea of ideas) {
        if (!selectedCats.has(idea.category)) continue;
        if (onlyVeggie && !idea.veggie) continue;
        out.push({ kind: 'idea', key: `i:${idea.id}`, idea });
      }
    }

    const filtered = runoffKeys ? out.filter((item) => runoffKeys.has(item.key)) : out;
    // Shuffle deterministically per seed change
    void seed;
    return shuffle(filtered);
  }, [
    yummyRecipes,
    gittiRecipes,
    ideas,
    selectedCats,
    includeGitti,
    includeIdeas,
    onlyVeggie,
    maxMinutes,
    runoffKeys,
    seed,
  ]);

  const seenKeys = useMemo(() => new Set(history.map((h) => h.item.key)), [history]);

  const remaining = useMemo(
    () => allPool.filter((item) => !seenKeys.has(item.key)),
    [allPool, seenKeys]
  );

  const likedItems = useMemo(
    () => history.filter((h) => h.action === 'like').map((h) => h.item),
    [history]
  );

  const likedRecipes = useMemo(
    () =>
      likedItems
        .filter((i): i is Extract<SwipeItem, { kind: 'recipe' }> => i.kind === 'recipe')
        .map((i) => i.recipe),
    [likedItems]
  );

  const topCard = remaining[0] ?? null;
  const nextCard = remaining[1] ?? null;

  const commitSwipe = useCallback(
    (direction: 'left' | 'right') => {
      if (!topCard || animatingRef.current) return;
      animatingRef.current = true;
      setFlyOut(direction);
      setDrag({ x: 0, y: 0, dragging: false });
      const current = topCard;
      window.setTimeout(() => {
        setHistory((prev) => [
          ...prev,
          { item: current, action: direction === 'right' ? 'like' : 'pass' },
        ]);
        setFlyOut(null);
        setBulkPlanned(false);
        setBulkShopped(false);
        animatingRef.current = false;
      }, 210);
    },
    [topCard]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || animatingRef.current) return;
    setHistory((prev) => prev.slice(0, -1));
  }, [history.length]);

  const removeFromShortlist = (key: string) => {
    setHistory((prev) =>
      prev.map((h) => (h.item.key === key ? { ...h, action: 'pass' } : h))
    );
  };

  const resetDeck = () => {
    setRunoffKeys(null);
    setHistory([]);
    setShortlistOpen(false);
    setBulkPlanned(false);
    setBulkShopped(false);
    setSinglePlannedKeys(new Set());
    setSeed((s) => s + 1);
  };

  const startRunoff = () => {
    if (likedItems.length < 2) return;
    setRunoffKeys(new Set(likedItems.map((i) => i.key)));
    setHistory([]);
    setShortlistOpen(false);
    setBulkPlanned(false);
    setBulkShopped(false);
    setSeed((s) => s + 1);
  };

  // Keyboard shortcuts on desktop (← pass, → like, Z undo)
  useEffect(() => {
    if (shortlistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        commitSwipe('right');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        commitSwipe('left');
      } else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') {
        if (history.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitSwipe, handleUndo, history.length, shortlistOpen]);

  const toggleCategory = (cat: YummyCategory) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current || !topCard) return;
    // Ignore clicks on interactive buttons inside card
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY };
    setDrag({ x: 0, y: 0, dragging: true });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerRef.current || pointerRef.current.id !== e.pointerId) return;
    const dx = e.clientX - pointerRef.current.startX;
    const dy = (e.clientY - pointerRef.current.startY) * 0.28;
    setDrag({ x: dx, y: dy, dragging: true });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerRef.current || pointerRef.current.id !== e.pointerId) return;
    const dx = e.clientX - pointerRef.current.startX;
    pointerRef.current = null;
    if (dx >= SWIPE_THRESHOLD) {
      commitSwipe('right');
    } else if (dx <= -SWIPE_THRESHOLD) {
      commitSwipe('left');
    } else {
      setDrag({ x: 0, y: 0, dragging: false });
    }
  };

  const categorySummary = useMemo(() => {
    if (selectedCats.size === availableCategories.length) return 'Alle Rubriken';
    if (selectedCats.size <= 2) return Array.from(selectedCats).join(', ');
    return `${selectedCats.size} Rubriken`;
  }, [selectedCats, availableCategories.length]);

  const isDefaultCats = selectedCats.size === 1 && selectedCats.has('Hauptgericht');

  // Visual drag feedback
  const dragProgress = Math.min(1, Math.abs(drag.x) / SWIPE_THRESHOLD);
  const likeOpacity = flyOut === 'right' ? 1 : drag.x > 14 ? Math.min(1, (drag.x - 14) / 76) : 0;
  const passOpacity = flyOut === 'left' ? 1 : drag.x < -14 ? Math.min(1, (-drag.x - 14) / 76) : 0;

  const topTransform =
    flyOut === 'right'
      ? 'translate3d(135%, -24px, 0) rotate(16deg)'
      : flyOut === 'left'
        ? 'translate3d(-135%, -24px, 0) rotate(-16deg)'
        : `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.045}deg)`;

  const nextScale = 0.95 + dragProgress * 0.05;
  const nextTranslateY = 12 - dragProgress * 12;

  const renderCardFace = (item: SwipeItem, interactive: boolean) => {
    if (item.kind === 'recipe') {
      const r = item.recipe;
      const mins = r.prepMinutes + (r.cookMinutes ?? 0);
      const topIngs = r.ingredients
        .slice(0, 4)
        .map((i) => i.name.replace(/\s*\(.*?\)\s*/g, '').trim())
        .filter(Boolean);
      const moreIngs = Math.max(0, r.ingredients.length - topIngs.length);

      return (
        <>
          <div className="y-swipe-media">
            {r.image ? (
              <img src={resolveAsset(r.image)} alt={r.title} draggable={false} />
            ) : (
              <div className="y-media-fallback">
                <UtensilsCrossed size={28} strokeWidth={1.5} />
                <span className="y-media-fallback-title">{r.title}</span>
              </div>
            )}
            {r.image && r.aiGeneratedImage && (
              <span className="y-ai-badge" title="KI-generiertes Symbolbild">
                KI-Bild
              </span>
            )}
            <div className="y-swipe-media-pills">
              <span className="y-swipe-meta-pill">{r.category}</span>
              {mins > 0 && (
                <span className="y-swipe-meta-pill y-mono">
                  <Clock size={12} strokeWidth={1.7} />
                  {mins} Min
                </span>
              )}
              {r.veggie && <span className="y-swipe-meta-pill">Veggie</span>}
            </div>
          </div>

          <div className="y-swipe-body">
            <h2 className="y-swipe-title">{r.title}</h2>
            {r.subtitle && <p className="y-swipe-sub">{r.subtitle}</p>}

            {topIngs.length > 0 && (
              <div className="y-swipe-ings">
                {topIngs.join(' · ')}
                {moreIngs > 0 && <span className="y-mono"> +{moreIngs}</span>}
              </div>
            )}

            {interactive && (
              <div className="y-swipe-card-foot">
                <span className="y-tag-quiet">
                  {r.world === 'gitti' ? 'Gittis Klassiker' : `${r.servings} ${r.servingsLabel ?? 'Port'}`}
                </span>
                <button
                  type="button"
                  className="y-text-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.82rem' }}
                  onClick={() => onOpenRecipe(r.id)}
                >
                  Rezept ansehen
                  <ArrowUpRight size={14} strokeWidth={1.7} />
                </button>
              </div>
            )}
          </div>
        </>
      );
    }

    const idea = item.idea;
    return (
      <div className="y-swipe-idea-face">
        <div className="y-swipe-idea-badge">
          <Lightbulb size={15} strokeWidth={1.7} />
          <span>Idee · {idea.category}</span>
          {idea.veggie && <span>· Veggie</span>}
        </div>
        <h2 className="y-swipe-idea-title">{idea.title}</h2>
        <p className="y-swipe-idea-sub">
          Inspirations-Idee ohne festes Rezept – merke sie dir für die Wochenplanung
        </p>
        {idea.tags && idea.tags.length > 0 && (
          <div className="y-idea-tags" style={{ justifyContent: 'center' }}>
            {idea.tags
              .filter((t) => t !== 'Veggie')
              .map((tag) => (
                <span key={tag} className="y-featured-tag">
                  {tag}
                </span>
              ))}
          </div>
        )}
        {idea.sourceNote && (
          <span className="y-tag-quiet" style={{ marginTop: 'auto' }}>
            Quelle: {idea.sourceNote}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="y-swipe-shell">
      {/* Compact filter bar matching RandomDice */}
      <div className="y-swipe-filters">
        <div className="y-dice-toggles" role="group" aria-label="Swipe-Filter">
          <button
            type="button"
            className={`y-dice-pill ${maxMinutes === 30 ? 'is-active' : ''}`}
            aria-pressed={maxMinutes === 30}
            onClick={() => setMaxMinutes((m) => (m === 30 ? null : 30))}
          >
            ≤ 30 Min
          </button>
          <button
            type="button"
            className={`y-dice-pill ${onlyVeggie ? 'is-active' : ''}`}
            aria-pressed={onlyVeggie}
            onClick={() => setOnlyVeggie((v) => !v)}
          >
            Veggie
          </button>
          <button
            type="button"
            className={`y-dice-pill ${includeIdeas ? 'is-active' : ''}`}
            aria-pressed={includeIdeas}
            onClick={() => setIncludeIdeas((i) => !i)}
          >
            Ideen
          </button>
          <button
            type="button"
            className={`y-dice-pill ${includeGitti ? 'is-active' : ''}`}
            aria-pressed={includeGitti}
            onClick={() => setIncludeGitti((g) => !g)}
          >
            Gitti
          </button>
        </div>

        <div className="y-dice-cat-section" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="y-dice-cat-trigger"
            aria-expanded={catsOpen}
            onClick={() => setCatsOpen((o) => !o)}
          >
            <span className="y-dice-cat-summary">
              <span className="y-dice-cat-label">Rubriken</span>
              <span className="y-dice-cat-value">{categorySummary}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <span className="y-mono" style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                {remaining.length} übrig
              </span>
              <ChevronDown
                size={15}
                strokeWidth={1.7}
                className={`y-dice-cat-chev ${catsOpen ? 'is-open' : ''}`}
              />
            </span>
          </button>

          {catsOpen && (
            <div className="y-dice-cat-panel">
              <div className="y-dice-cat-grid">
                {availableCategories.map((cat) => {
                  const active = selectedCats.has(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`y-dice-pill ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => toggleCategory(cat)}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="y-dice-cat-links">
                {!isDefaultCats && (
                  <button
                    type="button"
                    className="y-text-link"
                    onClick={() => setSelectedCats(new Set<YummyCategory>(['Hauptgericht']))}
                  >
                    Nur Hauptgericht
                  </button>
                )}
                {selectedCats.size < availableCategories.length && (
                  <button
                    type="button"
                    className="y-text-link"
                    onClick={() => setSelectedCats(new Set(availableCategories))}
                  >
                    Alle auswählen
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {runoffKeys && (
        <div className="y-swipe-runoff-pill">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Flame size={14} strokeWidth={1.7} color="var(--accent)" />
            Stechen-Runde · {remaining.length} von {runoffKeys.size}
          </span>
          <button type="button" className="y-text-link" onClick={resetDeck}>
            Zurück zu allen
          </button>
        </div>
      )}

      {/* Main Deck Area */}
      {!topCard ? (
        <div className="y-panel y-swipe-done">
          <Sparkles size={26} strokeWidth={1.5} color="var(--accent)" />
          <h2 className="y-swipe-done-title">
            {allPool.length === 0
              ? 'Keine Gerichte für diese Filter'
              : likedItems.length > 0
                ? `${likedItems.length} ${likedItems.length === 1 ? 'Favorit' : 'Favoriten'} gesammelt`
                : 'Alle Karten durchgesehen'}
          </h2>
          <p style={{ margin: '0 0 18px', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
            {allPool.length === 0
              ? 'Aktiviere weitere Rubriken oder lockere die Filter oben'
              : likedItems.length > 0
                ? 'Plane deine gemerkten Gerichte direkt für die Woche ein oder starte eine Stechen-Runde'
                : 'Mische den Stapel neu oder nimm weitere Rubriken dazu'}
          </p>
          <div className="y-actions-row" style={{ justifyContent: 'center' }}>
            {likedItems.length > 0 && (
              <button
                type="button"
                className="y-btn y-btn-primary"
                onClick={() => setShortlistOpen(true)}
              >
                <Heart size={16} strokeWidth={1.7} />
                Auswahl ansehen ({likedItems.length})
              </button>
            )}
            {likedItems.length >= 2 && (
              <button type="button" className="y-btn" onClick={startRunoff}>
                <Flame size={16} strokeWidth={1.6} />
                Stechen ({likedItems.length})
              </button>
            )}
            <button type="button" className="y-btn" onClick={resetDeck}>
              <RotateCcw size={15} strokeWidth={1.6} />
              Neu mischen
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="y-swipe-stage">
            {nextCard && (
              <div
                key={nextCard.key}
                className="y-swipe-card is-under"
                style={{
                  transform: `scale(${nextScale}) translateY(${nextTranslateY}px)`,
                }}
                aria-hidden="true"
              >
                {renderCardFace(nextCard, false)}
              </div>
            )}

            <div
              key={topCard.key}
              className={`y-swipe-card is-top ${drag.dragging ? 'is-dragging' : ''} ${flyOut ? 'is-flying' : ''}`}
              style={{ transform: topTransform }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              {likeOpacity > 0 && (
                <div
                  className="y-swipe-stamp is-like"
                  style={{ opacity: likeOpacity }}
                  aria-hidden="true"
                >
                  <Heart size={15} strokeWidth={2.2} fill="currentColor" />
                  MERKEN
                </div>
              )}
              {passOpacity > 0 && (
                <div
                  className="y-swipe-stamp is-pass"
                  style={{ opacity: passOpacity }}
                  aria-hidden="true"
                >
                  <X size={15} strokeWidth={2.2} />
                  WEITER
                </div>
              )}

              {renderCardFace(topCard, true)}
            </div>
          </div>

          {/* Thumb-friendly action controls */}
          <div className="y-swipe-controls">
            <button
              type="button"
              className="y-swipe-ctrl is-sm"
              disabled={history.length === 0}
              aria-label="Letzten Swipe rückgängig"
              title="Rückgängig (Z)"
              onClick={handleUndo}
            >
              <RotateCcw size={17} strokeWidth={1.7} />
            </button>

            <button
              type="button"
              className="y-swipe-ctrl is-pass"
              aria-label="Weiter (Links wischen)"
              title="Weiter (←)"
              onClick={() => commitSwipe('left')}
            >
              <X size={24} strokeWidth={1.9} />
            </button>

            <button
              type="button"
              className="y-swipe-ctrl is-like"
              aria-label="Merken (Rechts wischen)"
              title="Merken (→)"
              onClick={() => commitSwipe('right')}
            >
              <Heart size={23} strokeWidth={1.9} />
            </button>

            <button
              type="button"
              className="y-swipe-ctrl is-sm"
              disabled={topCard.kind !== 'recipe'}
              aria-label="Rezept öffnen"
              title={topCard.kind === 'recipe' ? 'Rezept öffnen' : 'Idee ohne Rezept'}
              onClick={() => {
                if (topCard.kind === 'recipe') onOpenRecipe(topCard.recipe.id);
              }}
            >
              <ArrowUpRight size={18} strokeWidth={1.7} />
            </button>
          </div>
        </>
      )}

      {/* Shortlist Dock */}
      {likedItems.length > 0 && (
        <button
          type="button"
          className="y-swipe-shortlist-bar"
          onClick={() => setShortlistOpen(true)}
        >
          <div className="y-swipe-shortlist-left">
            <div className="y-swipe-avatar-stack">
              {likedItems.slice(-4).map((item) =>
                item.kind === 'recipe' && item.recipe.image ? (
                  <img
                    key={item.key}
                    className="y-swipe-avatar"
                    src={resolveAsset(item.recipe.image)}
                    alt=""
                  />
                ) : (
                  <span key={item.key} className="y-swipe-avatar is-idea">
                    <Lightbulb size={12} strokeWidth={1.8} />
                  </span>
                )
              )}
            </div>
            <div>
              <div className="y-swipe-shortlist-title">
                {likedItems.length} {likedItems.length === 1 ? 'Gericht gemerkt' : 'Gerichte gemerkt'}
              </div>
              <div className="y-tag-quiet">Für Woche einplanen oder Stechen starten</div>
            </div>
          </div>
          <span className="y-btn y-btn-sm y-btn-primary">Auswahl</span>
        </button>
      )}

      {/* Shortlist Modal */}
      {shortlistOpen && (
        <div
          className="y-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Gemerkte Auswahl"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShortlistOpen(false);
          }}
        >
          <div className="y-modal y-dice-modal">
            <div className="y-modal-head" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Heart size={18} strokeWidth={1.7} color="var(--accent)" />
                <h2 className="y-modal-title">Deine Auswahl ({likedItems.length})</h2>
              </div>
              <button
                type="button"
                className="y-icon-btn"
                aria-label="Schließen"
                onClick={() => setShortlistOpen(false)}
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>

            {likedItems.length === 0 ? (
              <div className="y-dice-empty">Noch keine Gerichte gemerkt</div>
            ) : (
              <>
                <div className="y-swipe-bulk-actions">
                  <button
                    type="button"
                    className={`y-btn ${bulkPlanned ? 'y-btn-confirm' : 'y-btn-primary'}`}
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => {
                      if (bulkPlanned) {
                        setShortlistOpen(false);
                        onGoToPlanner();
                      } else {
                        onPlanMany(likedItems);
                        setBulkPlanned(true);
                      }
                    }}
                  >
                    {bulkPlanned ? (
                      <>
                        <Check size={16} strokeWidth={2} />
                        Eingeplant · Zum Wochenplaner
                      </>
                    ) : (
                      <>
                        <CalendarPlus size={16} strokeWidth={1.6} />
                        Alle für die Woche einplanen ({likedItems.length})
                      </>
                    )}
                  </button>

                  <div className="y-swipe-bulk-row">
                    {likedRecipes.length > 0 && (
                      <button
                        type="button"
                        className={`y-btn y-btn-sm ${bulkShopped ? 'y-btn-confirm' : ''}`}
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => {
                          if (bulkShopped) {
                            setShortlistOpen(false);
                            onGoToShopping();
                          } else {
                            onAddManyToShopping(likedRecipes);
                            setBulkShopped(true);
                          }
                        }}
                      >
                        {bulkShopped ? (
                          <Check size={14} strokeWidth={2} />
                        ) : (
                          <ShoppingBag size={14} strokeWidth={1.6} />
                        )}
                        {bulkShopped ? 'Auf Liste · Ansehen' : `Zutaten (${likedRecipes.length})`}
                      </button>
                    )}

                    {likedItems.length >= 2 && (
                      <button
                        type="button"
                        className="y-btn y-btn-sm"
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={startRunoff}
                      >
                        <Flame size={14} strokeWidth={1.6} />
                        Stechen ({likedItems.length})
                      </button>
                    )}
                  </div>
                </div>

                <ul className="y-swipe-shortlist-list">
                  {likedItems.map((item) => {
                    const isPlanned = singlePlannedKeys.has(item.key);
                    const inShop =
                      item.kind === 'recipe' && shoppingRecipeIds.has(item.recipe.id);
                    return (
                      <li key={item.key} className="y-swipe-shortlist-item">
                        {item.kind === 'recipe' && item.recipe.image ? (
                          <img
                            className="y-list-thumb"
                            src={resolveAsset(item.recipe.image)}
                            alt=""
                          />
                        ) : (
                          <span className="y-swipe-list-fallback">
                            {item.kind === 'idea' ? (
                              <Lightbulb size={16} strokeWidth={1.6} color="var(--accent)" />
                            ) : (
                              <UtensilsCrossed size={16} strokeWidth={1.5} color="var(--muted)" />
                            )}
                          </span>
                        )}

                        <div style={{ flex: 1, minWidth: 0 }}>
                          {item.kind === 'recipe' ? (
                            <button
                              type="button"
                              className="y-plan-title"
                              onClick={() => {
                                setShortlistOpen(false);
                                onOpenRecipe(item.recipe.id);
                              }}
                            >
                              {item.recipe.title}
                            </button>
                          ) : (
                            <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                              {item.idea.title}
                            </div>
                          )}
                          <div className="y-tag-quiet">
                            {item.kind === 'recipe'
                              ? `${item.recipe.category} · ${item.recipe.prepMinutes + (item.recipe.cookMinutes ?? 0)} Min`
                              : `Idee · ${item.idea.category}`}
                          </div>
                        </div>

                        <div className="y-card-actions">
                          {item.kind === 'recipe' && (
                            <button
                              type="button"
                              className={`y-icon-btn ${inShop ? 'y-btn-confirm' : ''}`}
                              style={{ width: 32, height: 32 }}
                              aria-label="Auf Einkaufsliste"
                              title={inShop ? 'Auf Einkaufsliste' : 'Auf Einkaufsliste'}
                              onClick={() => onToggleRecipeShopping(item.recipe)}
                            >
                              {inShop ? (
                                <Check size={14} strokeWidth={2} />
                              ) : (
                                <ShoppingBag size={14} strokeWidth={1.6} />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            className={`y-icon-btn ${isPlanned ? 'y-btn-confirm' : ''}`}
                            style={{ width: 32, height: 32 }}
                            aria-label="Für Woche einplanen"
                            title="Für Woche einplanen"
                            onClick={() => {
                              if (item.kind === 'recipe') onQuickPlanRecipe(item.recipe);
                              else onQuickPlanIdea(item.idea);
                              setSinglePlannedKeys((prev) => new Set(prev).add(item.key));
                            }}
                          >
                            {isPlanned ? (
                              <Check size={14} strokeWidth={2} />
                            ) : (
                              <CalendarPlus size={14} strokeWidth={1.6} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="y-icon-btn y-icon-btn-ghost"
                            style={{ width: 30, height: 30 }}
                            aria-label="Aus Auswahl entfernen"
                            onClick={() => removeFromShortlist(item.key)}
                          >
                            <Trash2 size={14} strokeWidth={1.6} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
