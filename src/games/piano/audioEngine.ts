let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      sharedCtx = new AC();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playNoteSound(midi: number, durationSec = 0.5): void {
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainMain = ctx.createGain();
    const gainHarm = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    gainHarm.gain.setValueAtTime(0.16, now);

    const dur = Math.max(0.2, Math.min(2.5, durationSec));
    gainMain.gain.setValueAtTime(0.001, now);
    gainMain.gain.linearRampToValueAtTime(0.32, now + 0.015);
    gainMain.gain.exponentialRampToValueAtTime(0.11, now + Math.min(0.25, dur));
    gainMain.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.2);

    osc1.connect(gainMain);
    osc2.connect(gainHarm);
    gainHarm.connect(gainMain);
    gainMain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.25);
    osc2.stop(now + dur + 0.25);
  } catch {
    // ignore audio playback errors
  }
}
