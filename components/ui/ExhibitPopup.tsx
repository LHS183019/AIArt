'use client';

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { getExhibit } from '@/data';
import { WalletButton } from './TicketWallet';

function PopupPanel({ children, reduced, title, delay }: { children: ReactNode; reduced: boolean; title: string; delay: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const bodyHeight = useRef(0);
  const isPresent = useIsPresent();

  useLayoutEffect(() => {
    const element = body.current;
    if (!element) return;

    if (!isPresent) {
      // The media unmounts immediately. Keep the panel height until its fade ends.
      element.style.minHeight = `${bodyHeight.current}px`;
      return;
    }

    element.style.minHeight = '';
    const measure = () => { bodyHeight.current = element.getBoundingClientRect().height; };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [isPresent]);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLButtonElement>('.close-button')?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.body.style.overflow = '';
    };
  }, []);
  const closeFromGesture = () => {
    const state = useExhibitionStore.getState();
    if (!state.isPopupOpen) return;
    if (body.current) {
      bodyHeight.current = body.current.getBoundingClientRect().height;
      body.current.style.minHeight = `${bodyHeight.current}px`;
    }
    if (state.resumeAfterExhibit) state.setResumingWalk(true);
    state.closeExhibit(true);
    // Keep the dialog visible for its fade, but use the trusted gesture to relock.
    if (state.resumeAfterExhibit) state.requestWalk();
  };
  return (
    <motion.dialog ref={dialog} className="exhibit-dialog" aria-labelledby="popup-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: reduced ? 0 : 0.28, delay: reduced ? 0 : delay } }}
      exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.29 } }}
      onCancel={(event) => { event.preventDefault(); closeFromGesture(); }}
      onClick={(event) => { if (event.target === event.currentTarget) closeFromGesture(); }}>
      <div className="popup-panel">
        <header className="popup-header"><h2 id="popup-title">{title}</h2><WalletButton inPopup/><button autoFocus onClick={closeFromGesture} className="close-button" aria-label="关闭弹窗">关闭</button></header>
        <div ref={body} className="popup-body">{children}</div>
      </div>
    </motion.dialog>
  );
}

export default function ExhibitPopup({ children }: { children: ReactNode }) {
  const open = useExhibitionStore((state) => state.isPopupOpen);
  const reduced = useReducedMotion();
  const id = useExhibitionStore((state) => state.activeExhibitId);
  const title = id === '__dev_preview__' ? '弹窗预览' : (id ? getExhibit(id)?.title : undefined) || '展品';
  // Media children unmount immediately on close, before the shell fades out.
  return (
    <AnimatePresence onExitComplete={() => {
      useExhibitionStore.getState().finishExhibitClose();
      requestAnimationFrame(() => {
        const { isPopupOpen, isWalletOpen, isResumingWalk } = useExhibitionStore.getState();
        if (!isPopupOpen && !isWalletOpen && !isResumingWalk && !document.pointerLockElement) document.getElementById('enter-walk')?.focus();
      });
    }}>
      {open && <PopupPanel key="exhibit-popup" title={title} reduced={Boolean(reduced)} delay={id === '__dev_preview__' ? 0 : 0.42}>
        <MediaContent>{children}</MediaContent>
      </PopupPanel>}
    </AnimatePresence>
  );
}

function MediaContent({ children }: { children: ReactNode }) {
  const open = useExhibitionStore((state) => state.isPopupOpen);
  return open ? children : null;
}
