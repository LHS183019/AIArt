import { create } from 'zustand';

export interface ExitPrompt {
  origin: [xPercent: number, yPercent: number];
  stay: () => void;
  leave: () => void;
}

export interface ExhibitionState {
  activeExhibitId: string | null;
  closingExhibitId: string | null;
  aimedExhibitId: string | null;
  isPopupOpen: boolean;
  isWalletOpen: boolean;
  hasOpenedWallet: boolean;
  openWallet: () => void;
  closeWallet: () => void;
  isDebugMode: boolean;
  isPointerLocked: boolean;
  resumeAfterExhibit: boolean;
  isResumingWalk: boolean;
  setResumingWalk: (pending: boolean) => void;
  exitPrompt: ExitPrompt | null;
  openExhibit: (id: string) => void;
  closeExhibit: (animate?: boolean) => void;
  finishExhibitClose: () => void;
  openExitPrompt: (prompt: ExitPrompt) => void;
  closeExitPrompt: () => void;
  setDebugMode: (enabled: boolean) => void;
  setPointerLocked: (locked: boolean) => void;
  setAimedExhibit: (id: string | null) => void;
  walkRequestHandler: (() => void) | null;
  registerWalkRequest: (handler: () => void) => () => void;
  requestWalk: () => void;
}

export const useExhibitionStore = create<ExhibitionState>((set, get) => ({
  activeExhibitId: null,
  closingExhibitId: null,
  aimedExhibitId: null,
  isPopupOpen: false,
  isWalletOpen: false,
  hasOpenedWallet: false,
  openWallet: () => set({ isWalletOpen: true, hasOpenedWallet: true, activeExhibitId: null, closingExhibitId: null,
    isPopupOpen: false, isDebugMode: false, resumeAfterExhibit: false, isResumingWalk: false, exitPrompt: null }),
  closeWallet: () => set({ isWalletOpen: false }),
  isDebugMode: false,
  isPointerLocked: false,
  resumeAfterExhibit: false,
  isResumingWalk: false,
  setResumingWalk: (isResumingWalk) => set({ isResumingWalk }),
  exitPrompt: null,
  openExhibit: (id) => {
    if (!get().isWalletOpen && !get().exitPrompt && !get().closingExhibitId) {
      set({ activeExhibitId: id, isPopupOpen: true, resumeAfterExhibit: get().isPointerLocked });
    }
  },
  closeExhibit: (animate) => set({
    closingExhibitId: animate ? get().activeExhibitId : null,
    activeExhibitId: null,
    isPopupOpen: false,
    resumeAfterExhibit: false,
  }),
  finishExhibitClose: () => set({ closingExhibitId: null }),
  openExitPrompt: (prompt) => {
    if (!get().isWalletOpen && !get().exitPrompt && !get().isPopupOpen) set({ exitPrompt: prompt });
  },
  closeExitPrompt: () => set({ exitPrompt: null }),
  setDebugMode: (isDebugMode) => set({ isDebugMode }),
  setPointerLocked: (isPointerLocked) => set(isPointerLocked ? { isPointerLocked, isResumingWalk: false } : { isPointerLocked }),
  setAimedExhibit: (aimedExhibitId) => set({ aimedExhibitId }),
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
