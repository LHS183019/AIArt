'use client';

import { useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import type { BookPage } from '@/types';

/** Keep this in sync with --book-turn-duration in app/book-viewer.css. */
export const BOOK_TURN_MS = 760;

type TurnDirection = 'next' | 'previous';

interface BookTurn {
  direction: TurnDirection;
  from: number;
  to: number;
}

interface BookViewState {
  /** Index of the left-hand page when no leaf is in motion. */
  settled: number;
  turn: BookTurn | null;
}

/**
 * A spread-style reader for scanned books and manuscripts.
 *
 * Every spread shows two consecutive pages: `[spread, spread + 1]`. A forward
 * turn rotates the old right-hand leaf around the spine; its back becomes the
 * new left-hand page while the following page waits underneath on the right.
 * A backward turn plays the same animation in reverse. Thus the page that was
 * just read never disappears; it becomes the left page of the next spread.
 */
export default function BookViewer({ title, pages }: { title: string; pages: BookPage[] }) {
  const reduced = Boolean(useReducedMotion());
  const [view, setView] = useState<BookViewState>({ settled: 0, turn: null });
  const preloaded = useRef(new Set<string>());

  const lastSpread = pages.length - 2;
  const turn = view.turn;
  const shownSpread = turn ? turn.to : view.settled;
  const leftPage = pages[shownSpread];
  const rightPage = pages[shownSpread + 1];

  // What stays visible underneath the turning leaf.
  let baseLeftIndex = view.settled;
  let baseRightIndex = view.settled + 1;
  if (turn) {
    if (turn.direction === 'next') {
      baseLeftIndex = turn.from; // old left page is covered only at the end
      baseRightIndex = turn.to + 1; // new right page is revealed
    } else {
      baseLeftIndex = turn.to; // new left page is revealed
      baseRightIndex = turn.from + 1; // old right page is covered at the end
    }
  }
  const baseLeftPage = pages[baseLeftIndex];
  const baseRightPage = pages[baseRightIndex];
  const leafIndex = turn ? (turn.direction === 'next' ? turn.to : turn.from) : null;
  const leafPage = leafIndex === null ? null : pages[leafIndex];

  const finishTurn = useCallback(() => {
    setView((current) => current.turn ? { settled: current.turn.to, turn: null } : current);
  }, []);

  const go = useCallback((direction: TurnDirection) => {
    setView((current) => {
      if (current.turn) return current;
      const to = current.settled + (direction === 'next' ? 1 : -1);
      if (to < 0 || to > lastSpread) return current;
      if (reduced) return { settled: to, turn: null };
      return { settled: current.settled, turn: { direction, from: current.settled, to } };
    });
  }, [lastSpread, reduced]);

  useEffect(() => {
    if (!turn) return;
    const timer = window.setTimeout(finishTurn, reduced ? 0 : BOOK_TURN_MS + 80);
    return () => window.clearTimeout(timer);
  }, [finishTurn, reduced, turn]);

  useEffect(() => {
    // Next spread needs the following two pages; previous one needs the page
    // before the current left page. The two visible pages load through <img>.
    const neighbors = [shownSpread - 1, shownSpread + 2, shownSpread + 3]
      .filter((index) => index >= 0 && index < pages.length);
    for (const index of neighbors) {
      const url = pages[index].url;
      if (preloaded.current.has(url)) continue;
      preloaded.current.add(url);
      const preloader = new window.Image();
      preloader.decoding = 'async';
      preloader.src = url;
    }
  }, [pages, shownSpread]);

  useEffect(() => {
    if (lastSpread === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        go('next');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        go('previous');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [go, lastSpread]);

  const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX - bounds.left < bounds.width / 2) go('previous');
    else go('next');
  };

  const style = { '--book-turn-duration': `${BOOK_TURN_MS}ms` } as CSSProperties;

  if (pages.length === 2) {
    return <section className="book-pair" aria-label={title} data-book-viewer data-book-pages={pages.length}>
      {pages.map((page, index) => <figure key={index}>
        <img src={page.url} alt={page.alt ?? `${title} · 第 ${index + 1} 页`} />
        {page.caption && <figcaption>{page.caption}</figcaption>}
      </figure>)}
    </section>;
  }

  return (
    <section className="book-viewer" aria-label={`${title}，摊开的图册，共 ${pages.length} 页`} style={style}
      data-book-viewer data-book-page={shownSpread} data-book-pages={pages.length}
      data-book-turning={turn?.direction ?? ''} aria-busy={Boolean(turn)}>
      <div className="book-topline">
        <p className="book-count" role="status" aria-live="polite" aria-atomic="true">
          第 {shownSpread + 1}–{shownSpread + 2} 页 / 共 {pages.length} 页
        </p>
        <p className="book-hint" aria-hidden="true">点击左右页或按 ← → 翻页</p>
      </div>

      <div className="book-stage" onClick={onStageClick}>
        <div className="book-window">
          <figure className="book-sheet book-sheet--left">
            <img src={baseLeftPage.url} alt={baseLeftPage.alt ?? `${title} · 第 ${baseLeftIndex + 1} 页`} draggable={false} decoding="async" />
          </figure>
          <figure className="book-sheet book-sheet--right">
            <img src={baseRightPage.url} alt={baseRightPage.alt ?? `${title} · 第 ${baseRightIndex + 1} 页`} draggable={false} decoding="async" />
          </figure>
          {turn && leafPage && (
            <figure
              key={`${turn.from}-${turn.to}`}
              className={`book-leaf book-leaf--${turn.direction}`}
              aria-hidden="true"
              onAnimationEnd={(event) => { if (event.target === event.currentTarget) finishTurn(); }}
            >
              <div className="book-leaf-face book-leaf-face--front">
                <img src={leafPage.url} alt="" draggable={false} decoding="async" />
              </div>
              <div className="book-leaf-face book-leaf-face--back">
                <img src={leafPage.url} alt="" draggable={false} decoding="async" />
              </div>
            </figure>
          )}
        </div>
      </div>

      <div className="book-progress" aria-hidden="true">
        <span style={{ width: `${Math.min(100, ((shownSpread + 2) / pages.length) * 100)}%` }} />
      </div>

      <div className="book-captions" aria-live="polite">
        <p className="book-caption book-caption--left">
          <span className="book-caption-number" aria-hidden="true">{String(shownSpread + 1).padStart(2, '0')}</span>
          <span>{leftPage.caption ?? '\u00a0'}</span>
        </p>
        <p className="book-caption book-caption--right">
          <span className="book-caption-number" aria-hidden="true">{String(shownSpread + 2).padStart(2, '0')}</span>
          <span>{rightPage.caption ?? '\u00a0'}</span>
        </p>
      </div>

      <div className="book-controls">
        <button type="button" className="book-nav" aria-label="上一页" onClick={() => go('previous')}
          disabled={shownSpread === 0}>
          <span aria-hidden="true">←</span><span>上一页</span>
        </button>
        <button type="button" className="book-nav" aria-label="下一页" onClick={() => go('next')}
          disabled={shownSpread === lastSpread}>
          <span>下一页</span><span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
