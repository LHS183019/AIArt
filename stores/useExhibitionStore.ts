import { create } from 'zustand';

export interface ExitPrompt {
  origin: [xPercent: number, yPercent: number];
  stay: () => void;
  leave: () => void;
}

export type InstallationPhase = 'entering' | 'operating' | 'leaving';

export type ExhibitionZoneId = 'prelude' | 'unit-01' | 'unit-02' | 'unit-03';

export interface ExhibitionState {
  activeExhibitId: string | null;
  currentZoneId: ExhibitionZoneId | null;
  setCurrentZone: (id: ExhibitionZoneId | null) => void;
  activeInstallationId: string | null;
  installationPhase: InstallationPhase | null;
  installationCursor: 'grab' | 'grabbing' | null;
  resumeAfterInstallation: boolean;
  setInstallationPhase: (phase: InstallationPhase) => void;
  enterInstallation: (id: string) => void;
  exitInstallation: () => void;
  closingExhibitId: string | null;
  aimedExhibitId: string | null;
  isPopupOpen: boolean;
  isWalletOpen: boolean;
  isWalletClosing: boolean;
  resumeAfterWallet: boolean;
  hasOpenedWallet: boolean;
  openWallet: () => void;
  beginWalletClose: () => void;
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
  currentZoneId: null,
  setCurrentZone: (currentZoneId) => {
    if (get().currentZoneId !== currentZoneId) set({ currentZoneId });
  },
  activeInstallationId: null,
  installationPhase: null,
  installationCursor: null,
  resumeAfterInstallation: false,
  setInstallationPhase: (installationPhase) => {
    if (get().activeInstallationId) set({ installationPhase, installationCursor: null });
  },
  enterInstallation: (id) => {
    const state = get();
    if (!state.isWalletOpen && !state.exitPrompt && !state.isPopupOpen && !state.closingExhibitId && !state.activeInstallationId) {
      set({ activeInstallationId: id, installationPhase: 'entering', resumeAfterInstallation: state.isPointerLocked,
        aimedExhibitId: null, isDebugMode: false });
    }
  },
  exitInstallation: () => set({ activeInstallationId: null, installationPhase: null, installationCursor: null, resumeAfterInstallation: false }),
  closingExhibitId: null,
  aimedExhibitId: null,
  isPopupOpen: false,
  isWalletOpen: false,
  isWalletClosing: false,
  resumeAfterWallet: false,
  hasOpenedWallet: false,
  openWallet: () => {
    if (get().activeInstallationId || get().isWalletOpen) return;
    set({ isWalletOpen: true, isWalletClosing: false, resumeAfterWallet: get().isPointerLocked,
      hasOpenedWallet: true, activeExhibitId: null, closingExhibitId: null,
      isPopupOpen: false, isDebugMode: false, resumeAfterExhibit: false, isResumingWalk: false, exitPrompt: null });
  },
  beginWalletClose: () => set({ isWalletClosing: true, isResumingWalk: get().resumeAfterWallet }),
  closeWallet: () => set({ isWalletOpen: false, isWalletClosing: false, resumeAfterWallet: false }),
  isDebugMode: false,
  isPointerLocked: false,
  resumeAfterExhibit: false,
  isResumingWalk: false,
  setResumingWalk: (isResumingWalk) => set({ isResumingWalk }),
  exitPrompt: null,
  openExhibit: (id) => {
    if (!get().isWalletOpen && !get().exitPrompt && !get().closingExhibitId && !get().activeInstallationId) {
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
    if (!get().isWalletOpen && !get().exitPrompt && !get().isPopupOpen && !get().activeInstallationId) set({ exitPrompt: prompt });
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
