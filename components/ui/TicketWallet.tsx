'use client';

import { publicUrl } from '@/lib/publicUrl';
import { AnimatePresence, LayoutGroup, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { useTicketWalletStore, TICKET_STORAGE_KEY } from '@/stores/useTicketWalletStore';
import type { WalletTicket } from '@/types/ticket';
import { createPortal } from 'react-dom';

function WalletOutline({ filled = false }: { filled?: boolean }) {
  return <svg viewBox="0 0 64 52" fill="none" aria-hidden="true">{filled && <path d="M9 17 12 7l40 3-1 7M15 16l2-5 37 4"/>}<path d="M8 18h46a3 3 0 0 1 3 3v24H9a5 5 0 0 1-5-5V22a4 4 0 0 1 4-4Z"/><path d="M57 29H43a5 5 0 0 0 0 10h14M47 34h1M8 23v16"/></svg>;
}

function WalletButton() {
  const path = usePathname();
  const count = useTicketWalletStore((state) => state.tickets.length);
  const newest = useTicketWalletStore((state) => state.newestId);
  const locked = useExhibitionStore((state) => state.isPointerLocked);
  const openWallet = useExhibitionStore((state) => state.openWallet);
  if (path !== '/exhibition') return null;
  return <button id="wallet-entry" className={`wallet-entry${newest ? ' has-new-ticket' : ''}`}
    onClick={openWallet} aria-label={`我的票夹，${count} 张票卡`} aria-haspopup="dialog" title="我的票夹（漫游时按 B）">
    <WalletOutline filled={count > 0}/><span>我的票夹</span>{locked && <kbd className="wallet-shortcut" aria-hidden="true">B</kbd>}<span className="wallet-entry-count">{String(count).padStart(2, '0')}</span>
  </button>;
}

/** No raw SVG/HTML is injected. A received stamp is displayed as an image. */
function TicketRune({ ticket, expanded = false }: { ticket: WalletTicket; expanded?: boolean }) {
  const [preview, setPreview] = useState<string | null>(null);
  if (ticket.imageUrl) return <img className="ticket-rune ticket-rune--image" src={preview ?? ticket.imageUrl} alt={`${ticket.title}的印记`}
    onLoad={async event => {
      const image = event.currentTarget;
      if (!expanded || preview || !ticket.description || !ticket.imageUrl?.startsWith('data:image/png;base64,')) return;
      if (image.naturalWidth !== 360 || image.naturalHeight !== 480) return;
      try {
        const { restorePhotoTicket } = await import('@/lib/restorePhotoTicket');
        const restored = await restorePhotoTicket(image, ticket.description);
        if (restored && image.isConnected) setPreview(restored);
      } catch { /* The saved ticket remains visible if the source is unavailable. */ }
    }}/>;
  const seed = [...ticket.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  return <svg className="ticket-rune" viewBox="0 0 160 160" fill="none" role="img" aria-label={`${ticket.title}的印记`}>
    <circle cx="80" cy="80" r="58"/><circle cx="80" cy="80" r="51" strokeDasharray="2 7"/>
    <g transform={`rotate(${seed % 90} 80 80)`}><path d="m80 27 45 80H35L80 27Zm0 106L35 53h90l-45 80Z"/>
      <path d={`M${45 + seed % 18} 80h${55 - seed % 12}M80 42v76`}/><circle cx="80" cy="80" r={12 + seed % 13}/></g>
    <path d="M80 14v12m0 108v12M14 80h12m108 0h12"/>
  </svg>;
}

function CardFace({ ticket, newest, expanded = false }: { ticket: WalletTicket; newest: boolean; expanded?: boolean }) {
  if (expanded && ticket.artworkKind === 'talisman-v1') return <TicketRune ticket={ticket}/>;
  return <>
    <div className="ticket-card-top"><span className="ticket-card-title">{ticket.title}</span>{newest && <span className="ticket-new">新入藏</span>}{!expanded && <span className="ticket-corner"><TicketRune ticket={ticket}/></span>}</div>
    <TicketRune key={ticket.id} ticket={ticket} expanded={expanded}/>
    {expanded && ticket.description && <p className="ticket-description">{ticket.description}</p>}
    <div className="ticket-card-bottom"><span>“神秘”与认知边界</span><time dateTime={ticket.issuedAt}>{new Date(ticket.issuedAt).toLocaleDateString('zh-CN')}</time></div>
  </>;
}

function WalletPanel() {
  const tickets = useTicketWalletStore((state) => state.tickets);
  const storageError = useTicketWalletStore((state) => state.storageError);
  const newestId = useTicketWalletStore((state) => state.newestId);
  const reduced = Boolean(useReducedMotion());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = tickets.find(ticket => ticket.id === selectedId) ?? null;
  const [draft, setDraft] = useState<string | null>(null);
  const [nameError, setNameError] = useState(false);
  const sheetButton = useRef<HTMLButtonElement>(null);
  const renameButton = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState('lifting');
  const [page, setPage] = useState(0);
  const [printError, setPrintError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const insideCover = useRef<HTMLDivElement>(null);
  const outsideCover = useRef<HTMLDivElement>(null);
  const selectedButton = useRef<string | null>(null);
  const returnFocus = useRef(false);
  const selectionRef = useRef(selected);
  const closing = useRef(false);
  const mounted = useRef(false);
  const lift = useAnimationControls();
  const fold = useAnimationControls();
  const balance = useAnimationControls();
  const blur = useAnimationControls();
  selectionRef.current = selected;
  const duration = reduced ? 0 : 0.55;
  const ease = [0.22, 1, 0.36, 1] as const;
  useEffect(() => {
    let alive = true;
    mounted.current = true;
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLButtonElement>('.wallet-clasp')?.focus();
    if (document.pointerLockElement) document.exitPointerLock();
    async function takeOut() {
      void blur.start({ backdropFilter: 'blur(4px)', backgroundColor: 'rgba(0, 0, 0, 0.08)', transition: { duration: reduced ? 0 : 0.32 } });
      await lift.start({ y: 0, rotateX: 4, rotateZ: -1.5, scale: 1, transition: { duration: reduced ? 0 : 0.62, ease } });
      if (!alive || closing.current) return;
      setPhase('opening');
      await Promise.all([
        fold.start({ rotateY: 0, transition: { duration: reduced ? 0 : 0.78, ease } }),
        balance.start({ x: '0%', transition: { duration: reduced ? 0 : 0.78, ease } }),
      ]);
      if (alive && !closing.current) setPhase('open');
    }
    void takeOut();
    return () => { alive = false; mounted.current = false; element?.close(); };
  // Animation controllers are stable; this sequence belongs to this one opening.
  }, [lift, fold, balance, blur, reduced]);
  useEffect(() => { if (selectedId) sheetButton.current?.focus({ preventScroll: true }); }, [selectedId]);
  useEffect(() => {
    if (tickets.length) return;
    setPage(0);
    setSelectedId(null);
    setDraft(null);
    dialog.current?.querySelector<HTMLButtonElement>('.wallet-clasp')?.focus();
  }, [tickets.length]);
  function putBack() {
    returnFocus.current = true;
    setDraft(null);
    setSelectedId(null);
  }
  function finishEdit() {
    setDraft(null);
    setNameError(false);
    requestAnimationFrame(() => renameButton.current?.focus());
  }
  function printSelected() {
    setPrintError(false);
    try { window.print(); }
    catch { setPrintError(true); }
  }
  async function claspShut() {
    if (closing.current) return;
    closing.current = true;
    const state = useExhibitionStore.getState();
    const resume = state.resumeAfterWallet;
    state.beginWalletClose();
    // Keep the native request in this trusted gesture; movement waits for the fold.
    if (resume) state.requestWalk();
    setPhase('closing');
    if (selectionRef.current) {
      setSelectedId(null);
      if (!reduced) await new Promise((resolve) => window.setTimeout(resolve, 560));
    }
    if (!mounted.current) return;
    await Promise.all([
      fold.start({ rotateY: 178, transition: { duration: reduced ? 0 : 0.65, ease } }),
      balance.start({ x: '-24%', transition: { duration: reduced ? 0 : 0.65, ease } }),
    ]);
    if (!mounted.current) return;
    await Promise.all([
      lift.start({ y: '110vh', rotateX: 18, rotateZ: -7, scale: 0.9, transition: { duration: reduced ? 0 : 0.48, ease: [0.55, 0, 1, 0.45] } }),
      blur.start({ backdropFilter: 'blur(0px)', backgroundColor: 'rgba(0, 0, 0, 0)', transition: { duration: reduced ? 0 : 0.4 } }),
    ]);
    if (mounted.current) useExhibitionStore.getState().closeWallet();
  }
  function pockets(side: 'left' | 'right') {
    const start = page * 6 + (side === 'left' ? 3 : 0);
    const cards = tickets.slice(start, start + 3);
    return <div className="wallet-pockets" inert={selected !== null || phase !== 'open'}>
      {[2, 1, 0].map((index) => {
        const ticket = cards[index];
        return <div className="wallet-pocket" key={ticket?.id ?? `empty-${side}-${index}`} style={{ top: (2 - index) * 66, zIndex: 3 - index }}>
          {ticket && selected?.id !== ticket.id && <motion.button className="ticket-card" layoutId={`ticket-${ticket.id}`} data-ticket-id={ticket.id}
            transition={{ layout: { duration, ease } }} aria-label={`查看票卡：${ticket.title}`}
            onClick={() => { selectedButton.current = ticket.id; setPrintError(false); setNameError(false); setSelectedId(ticket.id); }}>
            <CardFace ticket={ticket} newest={ticket.id === newestId}/>
          </motion.button>}
          <svg className="wallet-pocket-lip" viewBox="0 0 340 200" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path d="M1 36h114c23 0 30 14 55 14s32-14 55-14h114v162H1Z"/><path d="M9 47h106c23 0 30 14 55 14s32-14 55-14h106v128H9Z" strokeDasharray="2 4"/>
          </svg>
        </div>;
      })}
    </div>;
  }
  return <motion.dialog ref={dialog} className="ticket-wallet" aria-label="我的票夹" aria-describedby="wallet-instructions" data-phase={phase} layoutRoot
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.12 }}
    onCancel={(event) => { event.preventDefault(); if (draft !== null) finishEdit(); else void claspShut(); }}
    onKeyDown={(event) => {
      if (event.repeat || draft !== null || event.nativeEvent.isComposing) return;
      if (event.code === 'KeyB' && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        void claspShut();
      }
      if (phase === 'open' && tickets.length && event.code === 'Backspace' && event.ctrlKey &&
        event.shiftKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        if (window.confirm(`清空此浏览器票夹中的全部 ${tickets.length} 张票卡？清空后无法恢复。`)) {
          if (!useTicketWalletStore.getState().clearWallet()) window.alert('清空失败，票卡已保留。');
        }
      }
    }}>
    <motion.div className="wallet-backdrop" aria-hidden="true" initial={{ backdropFilter: 'blur(0px)', backgroundColor: 'rgba(0, 0, 0, 0)' }} animate={blur}/>
    <p id="wallet-instructions" className="wallet-sr-only">卡名印在卡边，点击抽出查看，再点卡片插回。点击搭扣或按 Esc 合上票夹。</p>
    <LayoutGroup id="ticket-wallet">
      <div className="wallet-object-space">
        <motion.div className="wallet-object" initial={{ y: '110vh', rotateX: 18, rotateZ: -7, scale: 0.9 }} animate={lift}>
          <motion.div className="wallet-book" initial={{ x: '-24%' }} animate={balance}>
            <div className="wallet-leaf wallet-leaf--right"><div className="wallet-lining"/>{pockets('right')}</div>
            <motion.div className="wallet-leaf wallet-leaf--left" initial={{ rotateY: 178 }} animate={fold}
              onUpdate={(latest) => {
                // Switch both complete faces at the same physical hinge angle.
                // CSS-only backface culling can leave the outer border behind.
                const outsideFacing = Number(latest.rotateY) > 90;
                if (insideCover.current) insideCover.current.style.visibility = outsideFacing ? 'hidden' : 'visible';
                if (outsideCover.current) outsideCover.current.style.visibility = outsideFacing ? 'visible' : 'hidden';
              }}>
              <div ref={insideCover} className="wallet-leaf-inside" style={{ visibility: 'hidden' }}><div className="wallet-lining"/>{pockets('left')}</div>
              <div ref={outsideCover} className="wallet-cover"><span className="wallet-cover-stitch"/></div>
            </motion.div>
            <div className="wallet-spine" aria-hidden="true"/>
            {tickets.length > 6 && <div className="wallet-page-tabs" inert={selected !== null || phase !== 'open'}>
              <button disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="前一页票卡">前页</button>
              <span>{page + 1}/{Math.ceil(tickets.length / 6)}</span>
              <button disabled={(page + 1) * 6 >= tickets.length} onClick={() => setPage(page + 1)} aria-label="后一页票卡">后页</button>
            </div>}
            <button className="wallet-clasp" onClick={() => void claspShut()} disabled={phase === 'closing'} aria-label="合上票夹" title="合上票夹（Esc）"><span/></button>
            {storageError && <p className="wallet-storage-error" role="alert">未能保存，请保留此页面</p>}
          </motion.div>
        </motion.div>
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
        {selected && <motion.div className="ticket-inspection" key="inspection" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0.999, transition: { duration } }}>
          <motion.div className={`ticket-card ticket-card--expanded ticket-card--detail ${selected.artworkKind === 'talisman-v1' ? 'ticket-card--talisman' : 'ticket-card--exhibit'}`} layoutId={`ticket-${selected.id}`} transition={{ layout: { duration, ease } }}>
            <button className="talisman-sheet-return" ref={sheetButton} aria-label={`放回票卡：${selected.title}`} title="点卡面放回票夹" onClick={putBack}><CardFace ticket={selected} newest={selected.id === newestId} expanded/></button>
            {selected.artworkKind === 'talisman-v1' && <div className="talisman-tools">
              {draft !== null ? <form onSubmit={(event) => {
                event.preventDefault();
                if (useTicketWalletStore.getState().rename(selected.id, draft)) finishEdit();
                else setNameError(true);
              }}>
                <input aria-label="纸印名称" maxLength={100} autoFocus value={draft} onFocus={event => event.target.select()}
                  onChange={event => { setDraft(event.target.value); setNameError(false); }}/>
                <button disabled={!draft.trim()} type="submit">保存</button>
                <button type="button" onClick={finishEdit}>取消</button>
              </form> : <>
                <div className="talisman-name"><span title={selected.title}>{selected.title}</span>
                  <button className="talisman-rename" ref={renameButton} onClick={() => setDraft(selected.title)}>重命名</button></div>
                <div className="talisman-actions">
                  <button onClick={printSelected}>打印纸样</button>
                  <a href={selected.imageUrl} download={selected.title + '.svg'}>下载印样</a>
                </div>
              </>}
              {nameError && <p role="alert">名称未能保存，请重试。</p>}
              {printError && <p role="status">当前浏览器无法打开打印，请下载印样后打印。</p>}
            </div>}
            {selected.artworkKind === 'talisman-v1' && selected.imageUrl && createPortal(<div className="wallet-print-sheet" aria-hidden="true"><img src={selected.imageUrl} alt=""/></div>, document.body)}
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
  const installation = useExhibitionStore((state) => state.activeInstallationId !== null);
  const newestId = useTicketWalletStore((state) => state.newestId);
  const tickets = useTicketWalletStore((state) => state.tickets);
  const reduced = useReducedMotion();
  const latest = tickets.find((ticket) => ticket.id === newestId);
  const previousPath = useRef(path);
  const [dismissedToast, setDismissedToast] = useState<string | null>(null);
  useEffect(() => {
    const store = useTicketWalletStore.getState();
    store.hydrate();
    const onStorage = (event: StorageEvent) => {
      if (event.key !== TICKET_STORAGE_KEY || event.storageArea !== localStorage) return;
      // A removed wallet must not be merged with stale cards in this tab.
      if (event.newValue === null) useTicketWalletStore.setState({ tickets: [], newestId: null, storageError: false });
      else useTicketWalletStore.getState().hydrate(true);
    };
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
        location.pathname.replace(/\/$/, '') === publicUrl('/exhibition') && document.pointerLockElement && !useExhibitionStore.getState().isWalletClosing) {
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
    if (!newestId || open || installation) return;
    const timer = window.setTimeout(() => setDismissedToast(newestId), 6500);
    return () => window.clearTimeout(timer);
  }, [newestId, open, installation]);
  if (path !== '/exhibition') return null;
  return <>
    {!popup && !open && !installation && <WalletButton/>}
    <AnimatePresence onExitComplete={() => {
      if (!useExhibitionStore.getState().isWalletOpen) {
        useTicketWalletStore.getState().acknowledge();
        const state = useExhibitionStore.getState();
        if (!state.isPointerLocked && !state.isResumingWalk) document.getElementById('enter-walk')?.focus({ preventScroll: true });
      }
    }}>{open && <WalletPanel key="wallet"/>}</AnimatePresence>
    <AnimatePresence>{latest && dismissedToast !== latest.id && !open && !popup && !installation && <motion.button className="wallet-receipt" key={latest.id} aria-live="polite"
      initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={() => useExhibitionStore.getState().openWallet()}>
      已放入票夹：{latest.title}<span>查看</span>
    </motion.button>}</AnimatePresence>
  </>;
}
