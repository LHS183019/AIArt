'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useExhibitionStore, type ExitPrompt } from '@/stores/useExhibitionStore';
import './exit-confirmation.css';

function ExitDialog({ prompt }: { prompt: ExitPrompt }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const stayButton = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<'opening' | 'confirm' | 'returning' | 'leaving'>('opening');
  const [left, top] = prompt.origin;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (reducedMotion && phase === 'opening') setPhase('confirm');
    if (phase === 'confirm') stayButton.current?.focus();
  }, [phase, reducedMotion]);

  const stay = () => {
    if (phase !== 'confirm') return;
    prompt.stay();
    setPhase('returning');
  };
  const leave = () => {
    if (phase !== 'confirm') return;
    prompt.leave();
    setPhase('leaving');
    router.push('/');
  };

  return (
    <dialog ref={dialog} className="exit-confirmation" aria-label="离开展厅？"
      onCancel={(event) => { event.preventDefault(); stay(); }}>
      <motion.div className="exit-light" aria-hidden="true" style={{ left: `${left}%`, top: `${top}%` }}
        initial={{ scale: reducedMotion ? 1 : 0.008, opacity: reducedMotion ? 1 : 0.66 }}
        animate={{ scale: 1, opacity: phase === 'returning' ? 0 : 1 }}
        transition={{ duration: reducedMotion ? 0 : phase === 'returning' ? 0.42 : 0.72,
          ease: phase === 'returning' ? 'easeOut' : 'easeInOut' }}
        onAnimationComplete={() => {
          if (phase === 'opening') setPhase('confirm');
          if (phase === 'returning') {
            dialog.current?.close();
            useExhibitionStore.getState().closeExitPrompt();
            if (!document.pointerLockElement) {
              requestAnimationFrame(() => document.getElementById('enter-walk')?.focus());
            }
          }
        }} />
      {phase === 'confirm' && (
        <motion.div className="exit-question" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}>
          <h2 id="exit-title">离开展厅？</h2>
          <div className="exit-actions">
            <button ref={stayButton} type="button" onClick={stay}>继续漫游</button>
            <button type="button" onClick={leave}>返回首页</button>
          </div>
        </motion.div>
      )}
    </dialog>
  );
}

export default function ExitConfirmation({ active }: { active: boolean }) {
  const prompt = useExhibitionStore((state) => state.exitPrompt);
  return active && prompt ? <ExitDialog prompt={prompt} /> : null;
}
