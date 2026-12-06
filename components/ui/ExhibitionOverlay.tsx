'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { exhibitionCopy } from '@/content/exhibition';

export default function ExhibitionOverlay() {
  const [started, setStarted] = useState(false);
  const locked = useExhibitionStore((state) => state.isPointerLocked);
  const popupOpen = useExhibitionStore((state) => state.isPopupOpen);
  const exitPending = useExhibitionStore((state) => state.exitPrompt !== null);
  const openExhibit = useExhibitionStore((state) => state.openExhibit);
  const requestWalk = useExhibitionStore((state) => state.requestWalk);
  const walkReady = useExhibitionStore((state) => state.walkRequestHandler !== null);
  useEffect(() => { if (locked) setStarted(true); }, [locked]);

  return (
    <main className="exhibition-overlay">
      <header className="site-header">
        <Link href="/" className="back-link">返回首页</Link>
        <span className="eyebrow">{exhibitionCopy.name}</span>
      </header>
      <section className="walk-panel" aria-labelledby="exhibition-title" hidden={locked || exitPending}>
        <h1 id="exhibition-title">{exhibitionCopy.name}</h1>
        <p className="walk-english" lang="en">{exhibitionCopy.englishName}</p>
        <p className="walk-units">格物致灵<br />感而遂通 / 至诚如神<br />失控</p>
        <p>从任意一束光开始，自由探索人与世界相互塑造的过程。</p>
        <button id="enter-walk" className="primary-link" disabled={popupOpen || exitPending || locked || !walkReady} onClick={requestWalk}>
          {started ? '继续漫游' : '开始漫游'}
        </button>
        <p className="stage-note" role="status">{walkReady ? '点击后使用 WASD 移动、鼠标环视，Esc 暂停漫游。' : '展馆正在加载，请稍候。'}</p>
      </section>
      {locked && !popupOpen && <span className="crosshair" aria-hidden="true">+</span>}
      <footer className="exhibition-footer">
        <p><kbd>W A S D</kbd> 移动 <span>·</span> 鼠标 环视 <span>·</span> <kbd>Tab</kbd> 俯视 <span>·</span> <kbd>Esc</kbd> 暂停</p>
        {process.env.NODE_ENV === 'development' && <button className="text-button" onClick={() => openExhibit('__dev_preview__')}>预览弹窗</button>}
      </footer>
    </main>
  );
}
