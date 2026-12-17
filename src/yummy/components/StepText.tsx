import { useMemo } from 'react';
import { Timer } from 'lucide-react';
import { parseStepTimers } from '../../shared/timers';

interface StepTextProps {
  text: string;
  recipeTitle: string;
  onStartTimer: (seconds: number, label: string, recipeTitle: string) => void;
}

export function StepText({ text, recipeTitle, onStartTimer }: StepTextProps) {
  const segments = useMemo(() => parseStepTimers(text), [text]);

  return (
    <>
      {segments.map((seg, i) =>
        seg.type === 'timer' && seg.seconds ? (
          <button
            key={i}
            type="button"
            className="y-inline-timer"
            title={`Timer starten: ${seg.text}`}
            onClick={() => onStartTimer(seg.seconds!, seg.label ?? seg.text, recipeTitle)}
          >
            <Timer size={14} strokeWidth={1.85} />
            {seg.text}
          </button>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}
