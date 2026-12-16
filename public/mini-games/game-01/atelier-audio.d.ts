export function createAtelierAudio(): {
  unlock(): void;
  play(): void;
  feedback(event: 'stage' | 'turn' | 'latch' | 'ready'): void;
  toggleMute(): boolean;
  pause(): void;
  dispose(): void;
};
