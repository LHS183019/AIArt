'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

export default function ExhibitionOverlay() {
  const [started, setStarted] = useState(false);
  const locked = useExhibitionStore((state) => state.isPointerLocked);
  const popupOpen = useExhibitionStore((state) => state.isPopupOpen);
  const openExhibit = useExhibitionStore((state) => state.openExhibit);
  useEffect(() => { if (locked) setStarted(true); }, [locked]);

  return (
    <main className="exhibition-overlay">
      <header className="site-header">
        <Link href="/" className="back-link"><span aria-hidden="true">↖</span> 返回首页</Link>
        <span className="eyebrow">无界 / EXHIBITION</span>
      </header>
      {!locked && <section className="walk-panel" aria-labelledby="exhibition-title">
        <p className="eyebrow">BEYOND THE VISIBLE</p>
        <h1 id="exhibition-title">此刻，置身无界。</h1>
        <p>追随微光，让好奇心带路。</p>
        <button id="enter-walk" className="primary-link" disabled={popupOpen} onClick={() => setStarted(true)}>
          {started ? '继续漫游' : '开始漫游'} <span aria-hidden="true">↗</span>
        </button>
        <p className="stage-note" role="status">网页骨架预览 · 3D 场景待接入<br />{started ? '操作入口已就绪，当前占位模式不锁定鼠标。' : '可先体验页面切换与弹窗。'}</p>
      </section>}
      {locked && !popupOpen && <span className="crosshair" aria-hidden="true">+</span>}
      <footer className="exhibition-footer">
        <p><kbd>W A S D</kbd> 移动 <span>·</span> 鼠标 环视 <span>·</span> <kbd>Tab</kbd> 俯视 <span>·</span> <kbd>Esc</kbd> 暂停</p>
        {process.env.NODE_ENV === 'development' && <button className="text-button" onClick={() => openExhibit('__dev_preview__')}>预览弹窗 <span aria-hidden="true">↗</span></button>}
      </footer>
    </main>
  );
}
