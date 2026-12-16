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
      const targets = [...element.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal="panel"])')];
      const panel = element.querySelector<HTMLElement>('[data-reveal="panel"]');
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

      const ink = element.querySelector<HTMLElement>('#intervene-title');
      let lastRipple = -Infinity;
      const ripple = (event: PointerEvent) => {
        if (!ink || !(event.target instanceof HTMLSpanElement)) return;
        if (event.type === 'pointermove' && (event.pointerType === 'touch' || event.timeStamp - lastRipple < 260)) return;
        lastRipple = event.timeStamp;
        const bounds = ink.getBoundingClientRect();
        const ring = document.createElement('i');
        ring.className = 'ink-ripple';
        ring.setAttribute('aria-hidden', 'true');
        ring.style.left = `${event.clientX - bounds.left}px`;
        ring.style.top = `${event.clientY - bounds.top}px`;
        ring.addEventListener('animationend', () => ring.remove(), { once: true });
        ink.append(ring);
      };
      ink?.addEventListener('pointermove', ripple);
      ink?.addEventListener('pointerdown', ripple);
      let frame = 0;
      const motions = layers.map((layer) => ({
        layer,
        parent: layer.closest('article') || layer.closest('section') || layer,
        travel: Number(layer.dataset.drift),
        axis: layer.dataset.axis === 'x' ? '--drift-x' : '--drift-y',
      }));
      const update = () => {
        frame = 0;
        // Read all geometry first, once per parent; apply writes afterwards.
        const geometry = new Map<Element, DOMRect>();
        for (const { parent } of motions) {
          if (!geometry.has(parent)) geometry.set(parent, parent.getBoundingClientRect());
        }
        // Measure the two lines together, excluding body copy and the entrance animation's translate.
        let spread = 0;
        if (ink && ink.offsetParent) {
          const top = geometry.get(ink.offsetParent)?.top ?? ink.offsetParent.getBoundingClientRect().top;
          const center = top + ink.offsetTop + ink.offsetHeight / 2;
          const distance = Math.min(1, Math.abs(center - innerHeight / 2) / (innerHeight / 2));
          const eased = distance * distance * (3 - 2 * distance);
          // Pull in by half a step at the center, open by a full step at either edge.
          spread = 1.5 * eased - .5;
        }
        // A zero-radius clip has no intersecting area. Trigger from the layout box instead.
        if (panel && !panel.classList.contains('is-revealed')) {
          const bounds = geometry.get(panel) ?? panel.getBoundingClientRect();
          if (bounds.top < innerHeight * .75) panel.classList.add('is-revealed');
        }
        const values = motions.map(({ layer, parent, travel, axis }) => {
          const bounds = geometry.get(parent)!;
          const progress = Math.max(-1, Math.min(1, (innerHeight / 2 - bounds.top - bounds.height / 2) / innerHeight));
          const scale = innerWidth < 600 ? (axis === '--drift-x' ? .35 : .5) : 1;
          const amount = layer.parentElement === ink ? spread : progress;
          return { layer, axis, offset: amount * travel * scale };
        });
        for (const { layer, axis, offset } of values) {
          layer.style.setProperty(axis, `${offset.toFixed(2)}px`);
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
        ink?.removeEventListener('pointermove', ripple);
        ink?.removeEventListener('pointerdown', ripple);
        ink?.querySelectorAll('.ink-ripple').forEach(ring => ring.remove());
        motions.forEach(({ layer, axis }) => layer.style.removeProperty(axis));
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
