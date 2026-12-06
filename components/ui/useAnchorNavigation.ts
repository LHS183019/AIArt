'use client';

import { useEffect, type RefObject } from 'react';

/** Animate explicit anchor clicks only; leave wheel/touch scrolling native. */
export default function useAnchorNavigation(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let destination: HTMLElement | null = null;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      destination = null;
      scope.removeAttribute('data-anchor-scrolling');
    };
    const offset = (target: HTMLElement) => {
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const top = target.getBoundingClientRect().top + window.scrollY - margin;
      return Math.max(0, Math.min(top, document.documentElement.scrollHeight - innerHeight));
    };
    const finish = (target: HTMLElement) => {
      window.scrollTo({ top: offset(target), behavior: 'instant' });
      stop();
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      let target: HTMLElement | null;
      try { target = document.getElementById(decodeURIComponent(link.hash.slice(1))); }
      catch { return; }
      if (!target || !scope.contains(target)) return;
      event.preventDefault();
      stop();
      const start = window.scrollY;
      const end = offset(target);
      // Preserve Next's router state. pushState changes the hash without a jump.
      if (window.location.hash !== link.hash) history.pushState(history.state, '', link.hash);
      const revealScope = target === scope ? scope.querySelector('.entrance-cover') : target;
      revealScope?.querySelectorAll('[data-reveal]').forEach((node) => node.classList.add('is-revealed'));
      if (revealScope?.matches('[data-reveal]')) revealScope.classList.add('is-revealed');
      if (preference.matches || Math.abs(end - start) < 2) { finish(target); return; }

      destination = target;
      scope.setAttribute('data-anchor-scrolling', 'true');
      const duration = Math.min(1200, Math.max(680, 520 + Math.abs(end - start) * 0.17));
      const started = performance.now();
      const tick = (time: number) => {
        const progress = Math.min(1, (time - started) / duration);
        // Smootherstep: zero velocity and acceleration at both ends.
        const eased = progress ** 3 * (progress * (progress * 6 - 15) + 10);
        window.scrollTo({ top: start + (end - start) * eased, behavior: 'instant' });
        if (progress < 1) frame = requestAnimationFrame(tick);
        else finish(target);
      };
      frame = requestAnimationFrame(tick);
    };
    const key = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(event.key)) stop();
    };
    const preferenceChanged = () => {
      if (preference.matches && destination) finish(destination);
    };
    scope.addEventListener('click', click);
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('pointerdown', stop, { passive: true });
    window.addEventListener('keydown', key);
    window.addEventListener('popstate', stop);
    window.addEventListener('resize', stop);
    preference.addEventListener('change', preferenceChanged);
    return () => {
      stop();
      scope.removeEventListener('click', click);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('pointerdown', stop);
      window.removeEventListener('keydown', key);
      window.removeEventListener('popstate', stop);
      window.removeEventListener('resize', stop);
      preference.removeEventListener('change', preferenceChanged);
    };
  }, [root]);
}
