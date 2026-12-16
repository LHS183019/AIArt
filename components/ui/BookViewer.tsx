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
  /** The page shown when no leaf is in motion. */
  settled: number;
  turn: BookTurn | null;
}

/**
 * A page-turn reader for one or more scanned images.
 *
 * A turn is a real 3D leaf rotating around the left edge of the sheet. The
 * destination page sits underneath the leaf for a forward turn; a backward
 * turn is the same animation in reverse. No extra copy of every page is ever
 * rendered, and the timer is a fallback if animationend is interrupted.
 */
export default function BookViewer({ title, pages }: { title: string; pages: BookPage[] }) {
  const reduced = Boolean(useReducedMotion());
  const [view, setView] = useState<BookViewState>({ settled: 0, turn: null });
  const preloaded = useRef(new Set<string>());

  const turn = view.turn;
  const shownIndex = turn ? turn.to : view.settled;
  const baseIndex = turn?.direction === 'next' ? turn.to : view.settled;
  const shownPage = pages[shownIndex];
  const basePage = pages[baseIndex];
  const leafPage = turn ? pages[turn.direction === 'next' ? turn.from : turn.to] : null;

  const finishTurn = useCallback(() => {
    setView((current) => current.turn ? { settled: current.turn.to, turn: null } : current);
  }, []);

  const go = useCallback((direction: TurnDirection) => {
    setView((current) => {
      if (current.turn) return current;
      const to = current.settled + (direction === 'next' ? 1 : -1);
      if (to < 0 || to >= pages.length) return current;
      if (reduced) return { settled: to, turn: null };
      return { settled: current.settled, turn: { direction, from: current.settled, to } };
    });
  }, [pages.length, reduced]);

  useEffect(() => {
    if (!turn) return;
    const timer = window.setTimeout(finishTurn, reduced ? 0 : BOOK_TURN_MS + 80);
    return () => window.clearTimeout(timer);
  }, [finishTurn, reduced, turn]);

  useEffect(() => {
    const neighbors = [shownIndex - 1, shownIndex + 1, shownIndex + 2]
      .filter((index) => index >= 0 && index < pages.length);
    for (const index of neighbors) {
      const url = pages[index].url;
      if (preloaded.current.has(url)) continue;
      preloaded.current.add(url);
      const preloader = new window.Image();
      preloader.decoding = 'async';
      preloader.src = url;
    }
  }, [pages, shownIndex]);

  useEffect(() => {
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
  }, [go]);

  const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX - bounds.left < bounds.width * 0.3) go('previous');
    else go('next');
  };

  const style = { '--book-turn-duration': `${BOOK_TURN_MS}ms` } as CSSProperties;

  return (
    <section className="book-viewer" aria-label={`${title}，图册，共 ${pages.length} 页`} style={style}
      data-book-viewer data-book-page={shownIndex} data-book-pages={pages.length}
      data-book-turning={turn?.direction ?? ''} aria-busy={Boolean(turn)}>
      <div className="book-topline">
        <p className="book-count" role="status" aria-live="polite" aria-atomic="true">
          第 {shownIndex + 1} / {pages.length} 页
        </p>
        <p className="book-hint" aria-hidden="true">点击页面或按 ← → 翻页</p>
      </div>

      <div className="book-stage" onClick={onStageClick}>
        <div className="book-window">
          <figure className="book-sheet book-sheet--base">
            <img src={basePage.url} alt={basePage.alt ?? `${title} · 第 ${baseIndex + 1} 页`} draggable={false} decoding="async" />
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
              <div className="book-leaf-face book-leaf-face--back" />
            </figure>
          )}
        </div>
      </div>

      <div className="book-progress" aria-hidden="true">
        <span style={{ width: `${((shownIndex + 1) / pages.length) * 100}%` }} />
      </div>

      <div className="book-controls">
        <button type="button" className="book-nav" aria-label="上一页" onClick={() => go('previous')}
          disabled={shownIndex === 0}>
          <span aria-hidden="true">←</span><span>上一页</span>
        </button>
        <p className="book-caption" aria-live="polite">{shownPage.caption ?? '\u00a0'}</p>
        <button type="button" className="book-nav" aria-label="下一页" onClick={() => go('next')}
          disabled={shownIndex === pages.length - 1}>
          <span>下一页</span><span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
