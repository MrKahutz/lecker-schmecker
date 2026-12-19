import { BellOff, BellRing, Pause, Play, Plus, RotateCcw, Timer, X } from 'lucide-react';
import { formatCountdown } from '../../shared/timers';
import type { GittiLiveTimer } from '../types';

interface GittiTimerDockProps {
  timers: GittiLiveTimer[];
  onToggle: (id: string) => void;
  onMute: (id: string) => void;
  onAddMinute: (id: string) => void;
  onReset: (id: string) => void;
  onRemove: (id: string) => void;
}

export function GittiTimerDock({
  timers,
  onToggle,
  onMute,
  onAddMinute,
  onReset,
  onRemove,
}: GittiTimerDockProps) {
  if (timers.length === 0) return null;

  return (
    <aside className="gitti-timer-dock no-print" aria-label="Aktive Küchentimer">
      {timers.map((t) => (
        <div key={t.id} className={`gitti-timer-card ${t.done ? 'is-done' : ''}`}>
          <div className="gitti-timer-top">
            <span className="gitti-timer-label">
              {t.done ? (
                <BellRing size={17} strokeWidth={1.8} color="var(--accent)" />
              ) : (
                <Timer size={17} strokeWidth={1.7} color="var(--muted)" />
              )}
              <span>
                {t.recipeTitle} · {t.label}
              </span>
            </span>
            <button
              type="button"
              className="gitti-timer-close"
              aria-label="Timer schließen"
              onClick={() => onRemove(t.id)}
            >
              <X size={16} strokeWidth={1.8} />
            </button>
          </div>

          <div className="gitti-timer-bottom">
            <span className="gitti-timer-clock">
              {t.done ? 'Fertig!' : formatCountdown(t.remainingSeconds)}
            </span>

            <div className="gitti-timer-actions">
              {t.done && !t.muted && (
                <button
                  type="button"
                  className="gitti-btn gitti-btn-primary"
                  style={{ minHeight: 40, padding: '0 14px', fontSize: '0.86rem' }}
                  aria-label="Ton stumm schalten"
                  onClick={() => onMute(t.id)}
                >
                  <BellOff size={16} strokeWidth={1.8} />
                  Stumm
                </button>
              )}
              {!t.done && (
                <button
                  type="button"
                  className="gitti-timer-btn"
                  aria-label={t.running ? 'Pausieren' : 'Weiter'}
                  onClick={() => onToggle(t.id)}
                >
                  {t.running ? (
                    <Pause size={16} strokeWidth={1.8} />
                  ) : (
                    <Play size={16} strokeWidth={1.8} />
                  )}
                </button>
              )}
              <button
                type="button"
                className="gitti-timer-btn gitti-timer-btn-text"
                aria-label="1 Minute hinzufügen"
                onClick={() => onAddMinute(t.id)}
              >
                <Plus size={14} strokeWidth={1.9} />1 Min
              </button>
              <button
                type="button"
                className="gitti-timer-btn"
                aria-label="Zurücksetzen"
                onClick={() => onReset(t.id)}
              >
                <RotateCcw size={16} strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      ))}
    </aside>
  );
}
