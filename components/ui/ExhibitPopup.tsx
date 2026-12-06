'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

function PopupPanel({ children, close, reduced }: { children: ReactNode; close: () => void; reduced: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
  return (
    <motion.dialog ref={dialog} className="exhibit-dialog" aria-labelledby="popup-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.22 }}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className="popup-panel">
        <header className="popup-header"><h2 id="popup-title">作品现场</h2><button autoFocus onClick={close} className="close-button" aria-label="关闭弹窗">关闭 <span aria-hidden="true">×</span></button></header>
        <div className="popup-body">{children}</div>
      </div>
    </motion.dialog>
  );
}

export default function ExhibitPopup({ children }: { children: ReactNode }) {
  const open = useExhibitionStore((state) => state.isPopupOpen);
  const close = useExhibitionStore((state) => state.closeExhibit);
  const reduced = useReducedMotion();
  // Media children unmount immediately on close, before the shell fades out.
  return (
    <AnimatePresence onExitComplete={() => {
      if (!useExhibitionStore.getState().isPopupOpen) document.getElementById('enter-walk')?.focus();
    }}>
      {open && <PopupPanel key="exhibit-popup" close={close} reduced={Boolean(reduced)}><MediaContent>{children}</MediaContent></PopupPanel>}
    </AnimatePresence>
  );
}

function MediaContent({ children }: { children: ReactNode }) {
  const open = useExhibitionStore((state) => state.isPopupOpen);
  return open ? children : null;
}
