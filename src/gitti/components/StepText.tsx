import { Timer } from 'lucide-react';
import { parseStepTimers } from '../../shared/timers';

interface GittiStepTextProps {
  text: string;
  recipeTitle: string;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
}

export function GittiStepText({ text, recipeTitle, onStartTimer }: GittiStepTextProps) {
  const segments = parseStepTimers(text);

  return (
    <>
      {segments.map((seg, i) => {
        if (seg.type === 'timer' && seg.seconds) {
          return (
            <button
              key={i}
              type="button"
              className="gitti-timer-chip"
              title={`Timer für ${seg.label} starten`}
              onClick={(e) => {
                e.stopPropagation();
                onStartTimer(seg.seconds!, seg.label ?? seg.text, recipeTitle);
              }}
            >
              <Timer size={15} strokeWidth={1.8} />
              {seg.text}
            </button>
          );
        }
        return <span key={i}>{seg.text}</span>;
      })}
    </>
  );
}
