import { create } from 'zustand';

export interface ExhibitionState {
  activeExhibitId: string | null;
  isPopupOpen: boolean;
  isDebugMode: boolean;
  isPointerLocked: boolean;
  openExhibit: (id: string) => void;
  closeExhibit: () => void;
  setDebugMode: (enabled: boolean) => void;
  setPointerLocked: (locked: boolean) => void;
}

export const useExhibitionStore = create<ExhibitionState>((set) => ({
  activeExhibitId: null,
  isPopupOpen: false,
  isDebugMode: false,
  isPointerLocked: false,
  openExhibit: (id) => set({ activeExhibitId: id, isPopupOpen: true }),
  closeExhibit: () => set({ activeExhibitId: null, isPopupOpen: false }),
  setDebugMode: (isDebugMode) => set({ isDebugMode }),
  setPointerLocked: (isPointerLocked) => set({ isPointerLocked }),
}));
