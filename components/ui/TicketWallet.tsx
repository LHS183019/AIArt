'use client';

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { useTicketWalletStore, TICKET_STORAGE_KEY } from '@/stores/useTicketWalletStore';
import type { WalletTicket } from '@/types/ticket';

function WalletOutline({ filled = false }: { filled?: boolean }) {
  return <svg viewBox="0 0 64 52" fill="none" aria-hidden="true">{filled && <path d="M9 17 12 7l40 3-1 7M15 16l2-5 37 4"/>}<path d="M8 18h46a3 3 0 0 1 3 3v24H9a5 5 0 0 1-5-5V22a4 4 0 0 1 4-4Z"/><path d="M57 29H43a5 5 0 0 0 0 10h14M47 34h1M8 23v16"/></svg>;
}

export function WalletButton({ inPopup = false }: { inPopup?: boolean }) {
  const count = useTicketWalletStore((state) => state.tickets.length);
  const newest = useTicketWalletStore((state) => state.newestId);
  const locked = useExhibitionStore((state) => state.isPointerLocked);
  const openWallet = useExhibitionStore((state) => state.openWallet);
  return <button id={inPopup ? undefined : 'wallet-entry'} className={`wallet-entry${inPopup ? ' wallet-entry--inline' : ''}${newest ? ' has-new-ticket' : ''}`}
    onClick={openWallet} aria-label={`我的票夹，${count} 张票卡`} aria-haspopup="dialog" title="我的票夹（漫游时按 B）">
    <WalletOutline filled={count > 0}/><span>我的票夹</span>{locked && <kbd className="wallet-shortcut" aria-hidden="true">B</kbd>}<span className="wallet-entry-count">{String(count).padStart(2, '0')}</span>
  </button>;
}

/** No raw SVG/HTML is injected. A received stamp is displayed as an image. */
function TicketRune({ ticket }: { ticket: WalletTicket }) {
  if (ticket.imageUrl) return <img className="ticket-rune ticket-rune--image" src={ticket.imageUrl} alt={`${ticket.title}的印记`}/>;
  const seed = [...ticket.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  return <svg className="ticket-rune" viewBox="0 0 160 160" fill="none" role="img" aria-label={`${ticket.title}的印记`}>
    <circle cx="80" cy="80" r="58"/><circle cx="80" cy="80" r="51" strokeDasharray="2 7"/>
    <g transform={`rotate(${seed % 90} 80 80)`}><path d="m80 27 45 80H35L80 27Zm0 106L35 53h90l-45 80Z"/>
      <path d={`M${45 + seed % 18} 80h${55 - seed % 12}M80 42v76`}/><circle cx="80" cy="80" r={12 + seed % 13}/></g>
    <path d="M80 14v12m0 108v12M14 80h12m108 0h12"/>
  </svg>;
}

function CardFace({ ticket, newest, expanded = false }: { ticket: WalletTicket; newest: boolean; expanded?: boolean }) {
  return <>
    <div className="ticket-card-top"><span className="ticket-card-title">{ticket.title}</span>{newest && <span className="ticket-new">新入藏</span>}<span className="ticket-corner"><TicketRune ticket={ticket}/></span></div>
    <TicketRune ticket={ticket}/>
    <div className="ticket-card-bottom"><span>“神秘”与认知边界</span><time dateTime={ticket.issuedAt}>{new Date(ticket.issuedAt).toLocaleDateString('zh-CN')}</time></div>
    {expanded && ticket.description && <p className="ticket-description">{ticket.description}</p>}
  </>;
}

function WalletPanel() {
  const tickets = useTicketWalletStore((state) => state.tickets);
  const storageError = useTicketWalletStore((state) => state.storageError);
  const newestId = useTicketWalletStore((state) => state.newestId);
  const closeWallet = useExhibitionStore((state) => state.closeWallet);
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<WalletTicket | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedButton = useRef<string | null>(null);
  const returnFocus = useRef(false);
  const selectionRef = useRef(selected);
  selectionRef.current = selected;
  const duration = reduced ? 0 : 0.48;
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    if (document.pointerLockElement) document.exitPointerLock();
    return () => { element?.close(); };
  }, []);
  function putBack() { returnFocus.current = true; setSelected(null); }
  return <motion.dialog ref={dialog} className="ticket-wallet" aria-labelledby="wallet-title" layoutRoot
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.22 }}
    onCancel={(event) => { event.preventDefault(); if (selectionRef.current) putBack(); else closeWallet(); }}>
    <LayoutGroup id="ticket-wallet">
      <div className="wallet-sheet" inert={selected !== null}>
        <header className="wallet-header"><div><p className="wallet-eyebrow">“神秘”与认知边界</p><h2 id="wallet-title">我的票夹<span>{String(tickets.length).padStart(2, '0')}</span></h2></div>
          <button className="gallery-text-button wallet-close" onClick={closeWallet} autoFocus>收起票夹</button></header>
        <div className="wallet-content" inert={selected !== null}>
          <div className="wallet-caption"><WalletOutline filled={tickets.length > 0}/><p>{tickets.length ? '收藏的印记' : '票夹还是空的。'}<span>{tickets.length ? '点选一张票卡' : '在展品中制作的票卡，会收进这里。'}</span></p></div>
          <motion.div className="wallet-card-scroll" layoutScroll>
            {tickets.length === 0 ? <motion.div className="wallet-empty" initial={{ y: 14 }} animate={{ y: 0 }} transition={{ duration }}>
              <svg viewBox="0 0 420 290" fill="none" aria-hidden="true"><path d="M48 83h320a17 17 0 0 1 17 17v164H50a26 26 0 0 1-26-26V108a25 25 0 0 1 24-25Z"/><path d="M385 162h-95a29 29 0 0 0 0 58h95M309 191h2M43 106v128M62 248h187"/></svg>
              <span>等待第一张票卡</span>
            </motion.div> : <div className="wallet-stack" style={{ height: 266 + (tickets.length - 1) * 70 }}>
              {tickets.map((ticket, index) => <motion.div className="wallet-card-slot" key={ticket.id} layout
                style={{ top: (tickets.length - 1 - index) * 70, zIndex: tickets.length - index }}
                initial={reduced ? false : { opacity: 0, y: -(tickets.length - 1 - index) * 62 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration, delay: reduced ? 0 : (tickets.length - 1 - index) * 0.055 }}>
                {selected?.id !== ticket.id && <motion.button className="ticket-card" layoutId={`ticket-${ticket.id}`}
                  transition={{ layout: { duration, ease: [0.22, 1, 0.36, 1] } }}
                  data-ticket-id={ticket.id} aria-label={`查看票卡：${ticket.title}`} onClick={() => { selectedButton.current = ticket.id; setSelected(ticket); }}>
                  <CardFace ticket={ticket} newest={ticket.id === newestId}/>
                </motion.button>}
              </motion.div>)}
            </div>}
          </motion.div>
        </div>
        <footer className="wallet-footer"><span>仅保存在当前浏览器</span>{storageError && <p role="alert">浏览器未能保存票卡，请先保留当前页面。</p>}</footer>
      </div>
      <AnimatePresence onExitComplete={() => {
        if (returnFocus.current) {
          returnFocus.current = false;
          // The source button remounts in its original slot during the shared-element return.
          requestAnimationFrame(() => {
            Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('.ticket-card') ?? []).find((button) => button.dataset.ticketId === selectedButton.current)?.focus({ preventScroll: true });
          });
        }
      }}>
        {selected && <motion.div className="ticket-inspection" key="inspection" initial={{ backgroundColor: '#0000' }} animate={{ backgroundColor: '#000d' }} exit={{ backgroundColor: '#0000' }} transition={{ duration }}>
          <motion.div className="ticket-card ticket-card--expanded" layoutId={`ticket-${selected.id}`} transition={{ layout: { duration, ease: [0.22, 1, 0.36, 1] } }}>
            <CardFace ticket={selected} newest={selected.id === newestId} expanded/>
            <button autoFocus className="ticket-return" onClick={putBack}>放回票夹</button>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </LayoutGroup>
  </motion.dialog>;
}

export default function TicketWallet() {
  const path = usePathname();
  const open = useExhibitionStore((state) => state.isWalletOpen);
  const popup = useExhibitionStore((state) => state.isPopupOpen || state.closingExhibitId !== null);
  const newestId = useTicketWalletStore((state) => state.newestId);
  const tickets = useTicketWalletStore((state) => state.tickets);
  const reduced = useReducedMotion();
  const latest = tickets.find((ticket) => ticket.id === newestId);
  const previousPath = useRef(path);
  const [dismissedToast, setDismissedToast] = useState<string | null>(null);
  useEffect(() => {
    const store = useTicketWalletStore.getState();
    store.hydrate();
    const onStorage = (event: StorageEvent) => { if (event.key === TICKET_STORAGE_KEY) useTicketWalletStore.getState().hydrate(true); };
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== location.origin || !event.data || typeof event.data !== 'object' || !('type' in event.data) || event.data.type !== 'exhibition:ticket') return;
      const knownSource = event.source === window || Array.from(document.querySelectorAll('iframe')).some((frame) => frame.contentWindow === event.source);
      if (!knownSource || !('ticket' in event.data)) return;
      const result = useTicketWalletStore.getState().receive(event.data.ticket);
      const input = event.data.ticket;
      const id = input && typeof input === 'object' && 'id' in input ? input.id : null;
      (event.source as Window | null)?.postMessage({ type: 'exhibition:ticket-result', id, ...result }, event.origin);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'KeyB' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
        location.pathname === '/exhibition' && document.pointerLockElement) {
        event.preventDefault(); useExhibitionStore.getState().openWallet();
      }
    };
    window.addEventListener('storage', onStorage); window.addEventListener('message', onMessage); window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener('message', onMessage); window.removeEventListener('keydown', onKey); };
  }, []);
  useEffect(() => {
    if (previousPath.current !== path) { useExhibitionStore.getState().closeWallet(); previousPath.current = path; }
  }, [path]);
  useEffect(() => {
    if (!newestId || open) return;
    const timer = window.setTimeout(() => setDismissedToast(newestId), 6500);
    return () => window.clearTimeout(timer);
  }, [newestId, open]);
  return <>
    {!popup && !open && <WalletButton/>}
    <AnimatePresence onExitComplete={() => {
      if (!useExhibitionStore.getState().isWalletOpen) {
        useTicketWalletStore.getState().acknowledge();
        document.getElementById(path === '/exhibition' ? 'enter-walk' : 'wallet-entry')?.focus({ preventScroll: true });
      }
    }}>{open && <WalletPanel key="wallet"/>}</AnimatePresence>
    <AnimatePresence>{latest && dismissedToast !== latest.id && !open && !popup && <motion.button className="wallet-receipt" key={latest.id} aria-live="polite"
      initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={() => useExhibitionStore.getState().openWallet()}>
      已放入票夹：{latest.title}<span>查看</span>
    </motion.button>}</AnimatePresence>
  </>;
}
