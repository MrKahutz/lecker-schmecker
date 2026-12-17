export interface ParsedStepSegment {
  type: 'text' | 'timer';
  text: string;
  seconds?: number;
  label?: string;
}

// Matches German durations like:
// "12 Min.", "25–30 Minuten", "1 Std. 15 Min.", "1,5 Stunden", "45 Sekunden", "20 Min"
const DURATION_REGEX =
  /(\d+(?:[.,]\d+)?)\s*(?:[-–]\s*(\d+(?:[.,]\d+)?)\s*)?(Stunden?|Std\.?)(?:\s+(\d+)\s*(Minuten?|Min\.?))?|(\d+(?:[.,]\d+)?)\s*(?:[-–]\s*(\d+(?:[.,]\d+)?)\s*)?(Minuten?|Min\.?|Sekunden?|Sek\.?)/gi;

export function parseStepTimers(step: string): ParsedStepSegment[] {
  const segments: ParsedStepSegment[] = [];
  let lastIndex = 0;

  for (const match of step.matchAll(DURATION_REGEX)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: 'text', text: step.slice(lastIndex, index) });
    }

    const fullText = match[0];
    let seconds = 0;

    if (match[1]) {
      // Hours (+ optional minutes)
      const h1 = parseFloat(match[1].replace(',', '.'));
      const h2 = match[2] ? parseFloat(match[2].replace(',', '.')) : h1;
      const mins = match[4] ? parseInt(match[4], 10) : 0;
      seconds = Math.round(((h1 + h2) / 2) * 3600) + mins * 60;
    } else if (match[6]) {
      const v1 = parseFloat(match[6].replace(',', '.'));
      const v2 = match[7] ? parseFloat(match[7].replace(',', '.')) : v1;
      const unit = (match[8] ?? '').toLowerCase();
      const base = (v1 + v2) / 2;
      seconds = unit.startsWith('sek') ? Math.round(base) : Math.round(base * 60);
    }

    if (seconds > 0) {
      segments.push({
        type: 'timer',
        text: fullText,
        seconds,
        label: fullText,
      });
    } else {
      segments.push({ type: 'text', text: fullText });
    }

    lastIndex = index + fullText.length;
  }

  if (lastIndex < step.length) {
    segments.push({ type: 'text', text: step.slice(lastIndex) });
  }

  return segments;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Plays a pleasant, gentle kitchen chime using Web Audio API (no external sound files required).
 */
export function playTimerChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66]; // D5, A5, D6
    const now = ctx.currentTime;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(0.001, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.7);
    });
  } catch {
    // Ignore audio errors on restricted devices
  }
}
