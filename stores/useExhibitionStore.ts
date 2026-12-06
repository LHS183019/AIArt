import { create } from 'zustand';

export interface ExitPrompt {
  origin: [xPercent: number, yPercent: number];
  stay: () => void;
  leave: () => void;
}

export interface ExhibitionState {
  activeExhibitId: string | null;
  isPopupOpen: boolean;
  isDebugMode: boolean;
  isPointerLocked: boolean;
  exitPrompt: ExitPrompt | null;
  openExhibit: (id: string) => void;
  closeExhibit: () => void;
  openExitPrompt: (prompt: ExitPrompt) => void;
  closeExitPrompt: () => void;
  setDebugMode: (enabled: boolean) => void;
  setPointerLocked: (locked: boolean) => void;
  walkRequestHandler: (() => void) | null;
  registerWalkRequest: (handler: () => void) => () => void;
  requestWalk: () => void;
}

export const useExhibitionStore = create<ExhibitionState>((set, get) => ({
  activeExhibitId: null,
  isPopupOpen: false,
  isDebugMode: false,
  isPointerLocked: false,
  exitPrompt: null,
  openExhibit: (id) => {
    if (!get().exitPrompt) set({ activeExhibitId: id, isPopupOpen: true });
  },
  closeExhibit: () => set({ activeExhibitId: null, isPopupOpen: false }),
  openExitPrompt: (prompt) => {
    if (!get().exitPrompt && !get().isPopupOpen) set({ exitPrompt: prompt });
  },
  closeExitPrompt: () => set({ exitPrompt: null }),
  setDebugMode: (isDebugMode) => set({ isDebugMode }),
  setPointerLocked: (isPointerLocked) => set({ isPointerLocked }),
  walkRequestHandler: null,
  // Agent 2 registers the lock request; UI invokes it synchronously within a click.
  registerWalkRequest: (handler) => {
    set({ walkRequestHandler: handler });
    return () => {
      if (get().walkRequestHandler === handler) set({ walkRequestHandler: null });
    };
  },
  requestWalk: () => { get().walkRequestHandler?.(); },
}));
