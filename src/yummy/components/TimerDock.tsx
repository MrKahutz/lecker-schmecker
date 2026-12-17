import { BellRing, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import { formatCountdown } from '../../shared/timers';
import type { LiveTimer } from '../types';

interface TimerDockProps {
  timers: LiveTimer[];
  onToggle: (id: string) => void;
  onAddMinute: (id: string) => void;
  onReset: (id: string) => void;
  onRemove: (id: string) => void;
}

export function TimerDock({
  timers,
  onToggle,
  onAddMinute,
  onReset,
  onRemove,
}: TimerDockProps) {
  if (timers.length === 0) return null;

  return (
    <aside className="y-timer-dock" aria-label="Aktive Küchentimer">
      {timers.map((t) => (
        <div key={t.id} className={`y-timer-pill ${t.done ? 'is-done' : ''}`}>
          <div>
            <div className="y-timer-clock">
              {t.done ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <BellRing size={17} strokeWidth={1.75} />
                  Fertig
                </span>
              ) : (
                formatCountdown(t.remainingSeconds)
              )}
            </div>
            <div className="y-timer-label" title={`${t.recipeTitle} · ${t.label}`}>
              {t.label} · {t.recipeTitle}
            </div>
          </div>

          <div className="y-timer-actions">
            {!t.done && (
              <button
                type="button"
                className="y-icon-btn"
                aria-label={t.running ? 'Timer pausieren' : 'Timer fortsetzen'}
                onClick={() => onToggle(t.id)}
              >
                {t.running ? <Pause size={16} strokeWidth={1.75} /> : <Play size={16} strokeWidth={1.75} />}
              </button>
            )}
            <button
              type="button"
              className="y-icon-btn"
              title="+1 Minute"
              aria-label="1 Minute hinzufügen"
              onClick={() => onAddMinute(t.id)}
            >
              <Plus size={16} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="y-icon-btn"
              title="Zurücksetzen"
              aria-label="Timer zurücksetzen"
              onClick={() => onReset(t.id)}
            >
              <RotateCcw size={15} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="y-icon-btn"
              title="Schließen"
              aria-label="Timer schließen"
              onClick={() => onRemove(t.id)}
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ))}
    </aside>
  );
}
