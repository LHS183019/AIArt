'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import useAnchorNavigation from './useAnchorNavigation';

/** Native scrolling, one-shot reveals and bounded title parallax. */
export default function EntranceMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useAnchorNavigation(root);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposeMotion = () => {};

    const setup = () => {
      disposeMotion();
      element.classList.remove('motion-ready');
      if (preference.matches || !('IntersectionObserver' in window)) return;
      const targets = [...element.querySelectorAll<HTMLElement>('[data-reveal]')];
      const layers = [...element.querySelectorAll<HTMLElement>('[data-drift]')];
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0.08 });
      // Keep restored scroll positions immediately readable.
      for (const target of targets) {
        const bounds = target.getBoundingClientRect();
        if (bounds.top < innerHeight * 0.95) target.classList.add('is-revealed');
        else observer.observe(target);
      }
      element.classList.add('motion-ready');

      let frame = 0;
      const motions = layers.map((layer) => ({
        layer,
        parent: layer.closest('article') || layer.closest('section') || layer,
        travel: Number(layer.dataset.drift),
      }));
      const update = () => {
        frame = 0;
        // Read all geometry first, once per parent; apply writes afterwards.
        const geometry = new Map<Element, DOMRect>();
        for (const { parent } of motions) {
          if (!geometry.has(parent)) geometry.set(parent, parent.getBoundingClientRect());
        }
        const values = motions.map(({ layer, parent, travel }) => {
          const bounds = geometry.get(parent)!;
          const progress = Math.max(-1, Math.min(1, (innerHeight / 2 - bounds.top - bounds.height / 2) / innerHeight));
          return { layer, y: progress * travel * (innerWidth < 600 ? 0.5 : 1) };
        });
        for (const { layer, y } of values) {
          layer.style.setProperty('--drift-y', `${y.toFixed(2)}px`);
        }
      };
      const requestUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
      update();
      window.addEventListener('scroll', requestUpdate, { passive: true });
      window.addEventListener('resize', requestUpdate);
      disposeMotion = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        window.removeEventListener('scroll', requestUpdate);
        window.removeEventListener('resize', requestUpdate);
        layers.forEach((layer) => layer.style.removeProperty('--drift-y'));
      };
    };
    setup();
    preference.addEventListener('change', setup);
    return () => {
      disposeMotion();
      preference.removeEventListener('change', setup);
      element.classList.remove('motion-ready');
    };
  }, []);

  return <main ref={root} className="entrance" id="entrance">{children}</main>;
}
