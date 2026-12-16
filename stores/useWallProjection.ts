import { create } from 'zustand';
import type { MediaExhibit } from '@/types';
import { startSoundtrack } from './projectionSoundtrack';

interface Playback {
  exhibit: MediaExhibit;
  startedAt: number;
  video?: HTMLVideoElement;
  soundtrack?: ReturnType<typeof startSoundtrack>;
}

export const useWallProjection = create<{ playback: Playback | null }>(() => ({ playback: null }));

export function stopProjection() {
  const playback = useWallProjection.getState().playback;
  if (!playback) return;
  useWallProjection.setState({ playback: null });
  playback.soundtrack?.dispose();
  if (!playback.video) return;
  playback.video.onerror = null;
  playback.video.pause();
  playback.video.removeAttribute('src');
  playback.video.load();
}

// Start audio and video inside the orb click's user gesture.
export function startProjection(exhibit: MediaExhibit) {
  stopProjection();
  const startedAt = performance.now();
  if (exhibit.projectionArt) {
    const soundtrack = startSoundtrack(exhibit.soundtrack ?? [], true);
    useWallProjection.setState({ playback: { exhibit, startedAt, soundtrack } });
    return;
  }
  const video = document.createElement('video');
  video.playsInline = true;
  video.src = exhibit.content.url;
  const soundtrack = exhibit.soundtrack?.length ? startSoundtrack(exhibit.soundtrack) : undefined;
  video.loop = Boolean(soundtrack);
  video.muted = Boolean(soundtrack);
  const onFailure = () => {
    if (useWallProjection.getState().playback?.video === video) stopProjection();
  };
  video.onerror = onFailure;
  useWallProjection.setState({ playback: { exhibit, video, soundtrack, startedAt } });
  void video.play().catch(onFailure);
}
