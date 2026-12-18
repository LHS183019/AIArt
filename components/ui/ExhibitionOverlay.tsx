'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { exhibitionCopy } from '@/content/exhibition';
import { exhibits } from '@/data';
import UnitZoneWhisper from './UnitZoneWhisper';

const workshop = exhibits.find((exhibit) => exhibit.display === 'scene');
const book = exhibits.find((exhibit) => exhibit.display === 'book' && exhibit.content.pages.length > 2 && !exhibit.content.pages[0].note);

export default function ExhibitionOverlay() {
  const [started, setStarted] = useState(false);
  const locked = useExhibitionStore((state) => state.isPointerLocked);
  const popupOpen = useExhibitionStore((state) => state.isPopupOpen || state.closingExhibitId !== null);
  const walletFromWalk = useExhibitionStore((state) => state.isWalletOpen && state.resumeAfterWallet);
  const walletVisited = useExhibitionStore((state) => state.hasOpenedWallet);
  const resuming = useExhibitionStore((state) => state.isResumingWalk);
  const exitPending = useExhibitionStore((state) => state.exitPrompt !== null);
  const debug = useExhibitionStore((state) => state.isDebugMode);
  const installation = useExhibitionStore((state) => state.installationPhase);
  const cursor = useExhibitionStore((state) => state.installationCursor);
  const enterInstallation = useExhibitionStore((state) => state.enterInstallation);
  const setInstallationPhase = useExhibitionStore((state) => state.setInstallationPhase);
  const aimingAtExhibit = useExhibitionStore((state) => state.aimedExhibitId !== null);
  const currentZoneId = useExhibitionStore((state) => state.currentZoneId);
  const openExhibit = useExhibitionStore((state) => state.openExhibit);
  const requestWalk = useExhibitionStore((state) => state.requestWalk);
  const walkReady = useExhibitionStore((state) => state.walkRequestHandler !== null);
  useEffect(() => { if (locked) setStarted(true); }, [locked]);
  const presenting = popupOpen || Boolean(installation);
  const roamingView = locked || walletFromWalk;
  const showAim = (roamingView && !presenting && !debug && !exitPending) || (locked && installation === 'operating');
  const showHand = installation ? Boolean(cursor) : aimingAtExhibit;

  return (
    <main className={`exhibition-overlay${roamingView ? ' is-walking' : ''}${debug ? ' is-overview' : ''}${presenting ? ' is-presenting' : ''}`}>
      <header className="exhibition-header" hidden={roamingView || presenting || exitPending || resuming}>
        <Link href="/" className="back-link">返回首页</Link>
      </header>
      <section className="walk-panel" aria-labelledby="exhibition-title" hidden={roamingView || exitPending || presenting || resuming}>
        <h1 id="exhibition-title" className="exhibition-title" aria-label={exhibitionCopy.name}><span className="exhibition-title-main"><span className="exhibition-title-quote">“</span>神秘<span className="exhibition-title-quote">”</span></span><span className="exhibition-title-rest">与认知边界</span></h1>
        <p className="walk-english" lang="en">{exhibitionCopy.englishName}</p>
        <button id="enter-walk" className="gallery-action" disabled={presenting || exitPending || locked || !walkReady} onClick={requestWalk}>
          {started || walletVisited ? '继续漫游' : '开始漫游'}
        </button>
        {workshop && walkReady && <button type="button" className="workshop-touch-entry gallery-text-button"
          onClick={() => enterInstallation(workshop.id)}>操作《{workshop.title}》</button>}
        <p className="walk-status" role="status">{walkReady ? '' : '展馆加载中…'}</p>
      </section>
      <UnitZoneWhisper visible={roamingView && !presenting && !debug && !exitPending && !resuming} />
      {showAim && (
        <span className={`crosshair${showHand ? ' crosshair--hand' : ''}${cursor === 'grabbing' ? ' crosshair--grabbing' : ''}`} aria-hidden="true">
          {showHand && <svg viewBox="0 0 24 24" width="21" height="21" focusable="false">
            <path d="M8.8 23c-.3-1.5-.9-2.2-1.9-3.3-1.2-1.3-2-2.9-2.7-4.5l-1.5-3.6c-.3-.7.2-1.3.9-1.3.9 0 1.6.6 2 1.3l1.5 2.2c.3.4.8.2.8-.3L7.6 4a1.2 1.2 0 0 1 2.4-.1l.4 7.3a.3.3 0 0 0 .6 0l-.1-9a1.3 1.3 0 0 1 2.6 0l.3 9a.3.3 0 0 0 .6 0l.2-7.3a1.2 1.2 0 0 1 2.4.1l.1 7.9a.3.3 0 0 0 .6 0l.5-5.1a1.1 1.1 0 0 1 2.2.1l-.1 7.1c0 2.6-.4 4.5-1.3 6.5-.4.8-.5 1.6-.3 2.5Z" />
          </svg>}
        </span>
      )}
      {installation === 'operating' && <button type="button" id="installation-exit" className="installation-exit"
        onClick={() => {
          setInstallationPhase('leaving');
          if (useExhibitionStore.getState().resumeAfterInstallation) requestWalk();
        }} aria-label="退出装置操作">×</button>}
      <footer className="exhibition-footer" hidden={presenting || exitPending || resuming}>
        {roamingView ? <p className="walk-hint">{debug ? '悬停光点查看名称和路线　·　松开 Tab 返回' : <><kbd>Tab</kbd> 地图{currentZoneId && <>　　<kbd>I</kbd> 导言</>}　　<kbd>Esc</kbd> 暂停</>}</p> : <details className="walk-help">
          <summary>操作说明</summary>
          <dl><div><dt>W A S D</dt><dd>移动</dd></div><div><dt>鼠标</dt><dd>环视 · 点击光球查看展品</dd></div><div><dt>Esc</dt><dd>暂停漫游</dd></div><div><dt>Tab</dt><dd>按住俯视 · 松开返回</dd></div></dl>
        </details>}
        {process.env.NODE_ENV === 'development' && !locked && <div className="dev-preview-actions">
          <button className="gallery-text-button" onClick={() => openExhibit('__dev_preview__')}>预览弹窗</button>
          {book && <button className="gallery-text-button" onClick={() => openExhibit(book.id)}>预览图册</button>}
        </div>}
      </footer>
    </main>
  );
}
