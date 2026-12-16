import { create } from 'zustand';

// Short overlapping partials sound only on a successful step. The orb click
// unlocks audio; the walkthrough still works when the browser denies sound.
function createChimes() {
  const context = new AudioContext();
  void context.resume().catch(() => {});
  const master = context.createGain();
  master.connect(context.destination);
  const notes = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26];
  function ring(hz: number, start: number, level: number) {
    for (const [ratio, volume, tail] of [[1, 1, 1.85], [2.01, 0.26, 1.1], [3.96, 0.1, 0.55]]) {
      const osc = context.createOscillator();
      const envelope = context.createGain();
      osc.frequency.value = hz * ratio;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(level * volume, start + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + tail);
      osc.connect(envelope).connect(master);
      osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
      osc.start(start);
      osc.stop(start + tail);
    }
  }
  return {
    step(i: number, last: boolean) {
      const now = context.currentTime;
      ring(notes[i % notes.length], now, 0.08);
      if (last) {
        ring(notes[3], now + 0.22, 0.058);
        ring(notes[5], now + 0.46, 0.064);
      }
    },
    stop() {
      master.gain.setTargetAtTime(0, context.currentTime, 0.025);
      window.setTimeout(() => void context.close().catch(() => {}), 150);
    },
  };
}

interface WalkthroughState {
  active: boolean;
  chimes?: ReturnType<typeof createChimes>;
  start: () => void;
  stop: () => void;
}

export const useEarthHeaven = create<WalkthroughState>((set, get) => ({
  active: false,
  start() {
    if (get().active) return;
    let chimes;
    try { chimes = createChimes(); } catch { /* Silent walkthrough. */ }
    set({ active: true, chimes });
  },
  stop() {
    get().chimes?.stop();
    set({ active: false, chimes: undefined });
  },
}));
