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

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Unlocks Web Audio synchronously inside a direct user tap/click gesture so that
 * mobile Chrome (Android) and iOS Safari reliably play chimes minutes later.
 */
export function unlockTimerAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    // Silent 1-sample buffer unlocks iOS/Android audio pipelines reliably
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore restricted environments
  }
}

/**
 * Plays a clear, pleasant double kitchen chime via Web Audio API and triggers
 * haptic vibration on supported mobile devices (e.g. Android / Pixel).
 */
export function playTimerChime(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([220, 120, 220, 120, 320]);
    }
  } catch {
    // Ignore vibration errors
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const base = ctx.currentTime + 0.02;
    // Two warm bright three-note chimes (D5 → A5 → D6) with a subtle overtone
    const bursts = [0, 0.72];
    const notes = [587.33, 880, 1174.66];

    bursts.forEach((burstOffset) => {
      notes.forEach((freq, i) => {
        const start = base + burstOffset + i * 0.14;

        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const overGain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.36, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.52);

        overGain.gain.setValueAtTime(0.001, start);
        overGain.gain.exponentialRampToValueAtTime(0.1, start + 0.015);
        overGain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

        osc.connect(gain);
        overtone.connect(overGain);
        gain.connect(ctx.destination);
        overGain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.56);
        overtone.start(start);
        overtone.stop(start + 0.32);
      });
    });
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function stopTimerVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore
  }
}
