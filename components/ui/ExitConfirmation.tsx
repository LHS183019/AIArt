'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { EXHIBITION_EPILOGUE } from '@/components/scene/exhibitionZones';
import { useExhibitionStore, type ExitPrompt } from '@/stores/useExhibitionStore';
import { useTicketWalletStore } from '@/stores/useTicketWalletStore';
import './exit-confirmation.css';

function ExitDialog({ prompt }: { prompt: ExitPrompt }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const ticketCount = useTicketWalletStore((state) => state.tickets.length);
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
          transition={{ duration: reducedMotion ? 0 : 0.24 }}>
          <p className="exit-kicker">EPILOGUE · 结语</p>
          <h2 id="exit-title">离开展厅？</h2>
          <div className="exit-epilogue">
            {EXHIBITION_EPILOGUE.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)}
          </div>
          <p className="exit-memory">
            {ticketCount > 0
              ? `此行已收入 ${ticketCount} 枚个人印记，可在「我的票夹」中随时回望。`
              : '展厅内多件装置可拓印你的专属印记，随时可折返继续漫游。'}
          </p>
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
