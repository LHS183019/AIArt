import type { ProjectionTrack } from '@/types';

// A quiet, filtered noise swell follows the same two breaths as the opening light.
function breath(context: AudioContext, output: GainNode) {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  const volume = context.createGain();
  source.connect(filter).connect(volume).connect(output);
  const now = context.currentTime;
  for (const offset of [0, 5]) {
    const start = now + offset;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.11, start + 2.4);
    volume.gain.linearRampToValueAtTime(0, start + 5);
    filter.frequency.setValueAtTime(280, start);
    filter.frequency.linearRampToValueAtTime(950, start + 2.4);
    filter.frequency.linearRampToValueAtTime(280, start + 5);
  }
  source.start();
  source.stop(now + 10);
}

// Unlock the audio context on the orb click. Stream long recordings without decoding
// the entire file. A delayed or unavailable track never stalls the projection.
export function startSoundtrack(tracks: ProjectionTrack[], withBreath = false) {
  const context = typeof AudioContext === 'undefined' ? null : new AudioContext();
  const master = context?.createGain();
  if (context && master) {
    master.gain.value = 0;
    master.connect(context.destination);
    void context.resume().catch(() => {});
    if (withBreath) breath(context, master);
  }
  let end = 0;
  const cues = tracks.map(track => {
    const at = track.atSeconds ?? end;
    end = Math.max(end, at + track.durationSeconds);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = track.url;
    const gain = context?.createGain();
    const pan = withBreath ? context?.createStereoPanner?.() : undefined;
    if (gain && context && master) {
      gain.gain.value = 0;
      context.createMediaElementSource(audio).connect(gain);
      if (pan) gain.connect(pan).connect(master);
      else gain.connect(master);
    } else audio.volume = 0;
    return { track, at, audio, gain, pan, retryAfter: 0 };
  });
  return {
    update(distance: number, seconds: number, balance?: number[]) {
      const range = Math.max(0, Math.min(1, (distance - 1.25) / (6 - 1.25)));
      const proximity = 1 - range * range * (3 - 2 * range);
      if (master && context) master.gain.setTargetAtTime(proximity, context.currentTime, 0.05);
      for (const [index, cue] of cues.entries()) {
        const { audio, gain, track } = cue;
        const elapsed = seconds - cue.at;
        const remaining = track.durationSeconds - elapsed;
        if (elapsed < 0 || remaining <= 0) {
          if (!audio.paused) audio.pause();
          continue;
        }
        const position = track.startSeconds + elapsed;
        if (context && cue.pan) {
          cue.pan.pan.setTargetAtTime(balance?.[index] ?? 0, context.currentTime, 0.16);
        }
        // Recover an interrupted stream at the current point of the projection.
        if (audio.paused && !audio.ended && !audio.error && seconds >= cue.retryAfter) {
          cue.retryAfter = seconds + 0.25;
          audio.currentTime = position;
          void audio.play().catch(() => { cue.retryAfter = Infinity; });
        } else if (!audio.paused && audio.readyState >= 2 && !audio.seeking && Math.abs(audio.currentTime - position) > 1) {
          audio.currentTime = position;
        }
        const edge = Math.min(withBreath ? 4 : 1.5, track.durationSeconds / 2);
        const envelope = Math.sin(Math.min(1, elapsed / edge, remaining / edge) * Math.PI / 2);
        if (gain && context) gain.gain.setTargetAtTime(envelope, context.currentTime, 0.04);
        else audio.volume = proximity * envelope;
      }
      return seconds >= end;
    },
    dispose() {
      const release = () => {
        for (const { audio } of cues) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
        if (context) void context.close().catch(() => {});
      };
      if (!context || !master) return release();
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0, context.currentTime, 0.035);
      window.setTimeout(release, 180);
    },
  };
}
