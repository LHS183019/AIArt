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

      // Unit 01 (格物致灵): Phigros-inspired floating 3D crystalline wireframe polyhedra starfield (pure SVG, zero canvas!)
      const observeSection = element.querySelector<HTMLElement>('.chapter-observe');
      const starfield = observeSection?.querySelector<SVGSVGElement>('.observe-starfield');
      const polyLayer = starfield?.querySelector<SVGGElement>('.observe-poly-layer');
      const SVG_NS = 'http://www.w3.org/2000/svg';

      // Build clean 3D Platonic solids (Dodecahedron, Icosahedron, Elongated Crystal Octahedron, Tetrahedron)
      const PHI = (1 + Math.sqrt(5)) / 2;
      const INV_PHI = 1 / PHI;
      const norm3 = (v: [number, number, number]): [number, number, number] => {
        const l = Math.hypot(v[0], v[1], v[2]) || 1;
        return [v[0] / l, v[1] / l, v[2] / l];
      };
      // Regular Icosahedron (12 vertices, 30 edges)
      const ICO_V = ([
        [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
        [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
        [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
      ] as [number, number, number][]).map(norm3);
      const ICO_E: [number, number][] = [];
      for (let i = 0; i < ICO_V.length; i++) {
        for (let j = i + 1; j < ICO_V.length; j++) {
          if (Math.hypot(ICO_V[i][0] - ICO_V[j][0], ICO_V[i][1] - ICO_V[j][1], ICO_V[i][2] - ICO_V[j][2]) < 1.15) {
            ICO_E.push([i, j]);
          }
        }
      }
      // Regular Dodecahedron (20 vertices, 30 edges — Plato's Cosmos / 周天!)
      const DOD_RAW: [number, number, number][] = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) DOD_RAW.push([sx, sy, sz]);
      for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
        DOD_RAW.push([0, s1 * INV_PHI, s2 * PHI]);
        DOD_RAW.push([s1 * INV_PHI, s2 * PHI, 0]);
        DOD_RAW.push([s1 * PHI, 0, s2 * INV_PHI]);
      }
      const DOD_V = DOD_RAW.map(norm3);
      const DOD_E: [number, number][] = [];
      for (let i = 0; i < DOD_V.length; i++) {
        for (let j = i + 1; j < DOD_V.length; j++) {
          if (Math.hypot(DOD_V[i][0] - DOD_V[j][0], DOD_V[i][1] - DOD_V[j][1], DOD_V[i][2] - DOD_V[j][2]) < 0.85) {
            DOD_E.push([i, j]);
          }
        }
      }
      const OCT_V: [number, number, number][] = [
        [0, -1.35, 0], [0, 1.35, 0], [0.85, 0, 0], [-0.85, 0, 0], [0, 0, 0.85], [0, 0, -0.85],
      ];
      const OCT_E: [number, number][] = [
        [0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2],
      ];
      const OCT_F: [number, number, number][] = [[0,2,4],[0,4,3],[1,4,2],[1,3,5]];
      const TET_V = ([
        [1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1],
      ] as [number, number, number][]).map(norm3);
      const TET_E: [number, number][] = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
      const TET_F: [number, number, number][] = [[0,1,2],[0,2,3]];

      type PolySpec = {
        cx: number; cy: number; r: number;
        verts: [number, number, number][];
        edges: [number, number][];
        faces: [number, number, number][];
        rx: number; ry: number; rz: number;
        vx: number; vy: number; vz: number;
        alpha: number;
        parallax: number;
        bobAmp: number; bobFreq: number; phase: number;
      };

      // Curated museum hierarchy:
      // 1) ONE monumental Keplerian Nested Hero in the open center-right sky (Outer Dodecahedron + Counter-rotating Inner Icosahedron)
      // 2) ONE harmonious diagonal star-river of 6 tapering smaller Dodecahedra/Icosahedra/Octahedron sweeping from lower-left -> hero -> upper-right
      // Zero overlap with "01", zero overlap with "格物致灵", zero overlap with the bottom-right description!
      const polys: PolySpec[] = [
        // Monumental Hero (Outer Regular Dodecahedron + Counter-Rotating Nested Regular Icosahedron)
        { cx: 735, cy: 188, r: 146, verts: DOD_V, edges: DOD_E, faces: [],    rx: 0.36, ry: 0.54, rz: 0.14,  vx: 0.08,  vy: 0.14,  vz: 0.03,  alpha: 0.78, parallax: 14, bobAmp: 5, bobFreq: 0.40, phase: 0.0 },
        { cx: 735, cy: 188, r: 84,  verts: ICO_V, edges: ICO_E, faces: [],    rx: -0.4, ry: 1.10, rz: -0.22, vx: -0.11, vy: -0.18, vz: -0.04, alpha: 0.62, parallax: 14, bobAmp: 5, bobFreq: 0.40, phase: 0.0 },
        // Sweeping diagonal star-river: lower-left -> mid-bottom -> upper-right (progressively tapering scale!)
        { cx: 214, cy: 446, r: 58,  verts: ICO_V, edges: ICO_E, faces: [],    rx: 0.72, ry: 0.25, rz: 0.30,  vx: 0.12,  vy: -0.17, vz: 0.05,  alpha: 0.62, parallax: 10, bobAmp: 5, bobFreq: 0.52, phase: 1.3 },
        { cx: 486, cy: 404, r: 42,  verts: DOD_V, edges: DOD_E, faces: [],    rx: 0.50, ry: 1.25, rz: -0.25, vx: 0.14,  vy: 0.20,  vz: -0.05, alpha: 0.54, parallax: 8,  bobAmp: 4, bobFreq: 0.58, phase: 2.5 },
        { cx: 586, cy: 318, r: 24,  verts: OCT_V, edges: OCT_E, faces: OCT_F, rx: -0.3, ry: 0.80, rz: 0.20,  vx: -0.16, vy: 0.24,  vz: 0.07,  alpha: 0.48, parallax: 6,  bobAmp: 3, bobFreq: 0.66, phase: 3.4 },
        { cx: 954, cy: 112, r: 44,  verts: DOD_V, edges: DOD_E, faces: [],    rx: -0.4, ry: 0.90, rz: 0.18,  vx: -0.10, vy: 0.16,  vz: 0.04,  alpha: 0.56, parallax: 9,  bobAmp: 4, bobFreq: 0.48, phase: 4.1 },
        { cx: 1076, cy: 84, r: 22,  verts: ICO_V, edges: ICO_E, faces: [],    rx: 0.25, ry: 0.40, rz: -0.32, vx: 0.16,  vy: -0.22, vz: 0.06,  alpha: 0.44, parallax: 5,  bobAmp: 3, bobFreq: 0.72, phase: 5.0 },
        { cx: 342, cy: 492, r: 18,  verts: TET_V, edges: TET_E, faces: TET_F, rx: 0.80, ry: 0.50, rz: 0.20,  vx: 0.18,  vy: 0.22,  vz: -0.08, alpha: 0.40, parallax: 5,  bobAmp: 3, bobFreq: 0.70, phase: 5.8 },
      ];

      // Only 4 ultra-clean sequential constellation links tracing the diagonal star-river (zero chaotic spiderweb!)
      const tetherPairs: [number, number][] = [[2, 3], [3, 4], [4, 0], [0, 5], [5, 6]];
      const tetherEls: SVGLineElement[] = [];

      const polyDom = polys.map((spec) => {
        const g = document.createElementNS(SVG_NS, 'g');
        const faceEls = spec.faces.map(() => {
          const p = document.createElementNS(SVG_NS, 'polygon');
          p.setAttribute('stroke', 'none');
          g.appendChild(p);
          return p;
        });
        const edgeEls = spec.edges.map(() => {
          const l = document.createElementNS(SVG_NS, 'line');
          l.setAttribute('stroke-linecap', 'round');
          g.appendChild(l);
          return l;
        });
        const vertEls = spec.verts.map(() => {
          const c = document.createElementNS(SVG_NS, 'circle');
          c.setAttribute('r', '1.6');
          g.appendChild(c);
          return c;
        });
        return { g, faceEls, edgeEls, vertEls };
      });

      if (polyLayer) {
        polyLayer.innerHTML = '';
        for (let i = 0; i < tetherPairs.length; i++) {
          const l = document.createElementNS(SVG_NS, 'line');
          l.setAttribute('stroke', 'rgba(154, 188, 228, 0.14)');
          l.setAttribute('stroke-width', '0.7');
          polyLayer.appendChild(l);
          tetherEls.push(l);
        }
        polyDom.forEach((d) => polyLayer.appendChild(d.g));
      }

      let polyLight = 0;
      let polyRaf = 0;
      let polyPrev = 0;
      let polyTime = 0;
      let pointerTiltX = 0;
      let pointerTiltY = 0;

      const renderPolys = (timeSec: number) => {
        if (!polyLayer) return;
        const centers: [number, number][] = [];
        for (let pi = 0; pi < polys.length; pi++) {
          const s = polys[pi];
          const dom = polyDom[pi];
          const rx = s.rx + timeSec * s.vx + pointerTiltY * 0.24;
          const ry = s.ry + timeSec * s.vy + pointerTiltX * 0.30;
          const rz = s.rz + timeSec * s.vz;
          const cyOff = Math.sin(timeSec * s.bobFreq + s.phase) * s.bobAmp;
          const cx = s.cx + pointerTiltX * s.parallax;
          const cy = s.cy + cyOff + pointerTiltY * (s.parallax * 0.55);
          centers.push([cx, cy]);

          const crx = Math.cos(rx), srx = Math.sin(rx);
          const cry = Math.cos(ry), sry = Math.sin(ry);
          const crz = Math.cos(rz), srz = Math.sin(rz);

          const proj = s.verts.map(([x, y, z]) => {
            const x1 = x * crz - y * srz;
            const y1 = x * srz + y * crz;
            const x2 = x1 * cry + z * sry;
            const z2 = -x1 * sry + z * cry;
            const y3 = y1 * crx - z2 * srx;
            const z3 = y1 * srx + z2 * crx;
            const p = 3.6 / (3.6 - z3 * 0.72);
            return { x: cx + x2 * s.r * p, y: cy + y3 * s.r * p, z: z3 };
          });

          // Faint translucent crystalline facets (only on small accent crystals)
          for (let fi = 0; fi < s.faces.length; fi++) {
            const [a, b, c] = s.faces[fi];
            const p1 = proj[a], p2 = proj[b], p3 = proj[c];
            const zAvg = (p1.z + p2.z + p3.z) / 3;
            const fa = Math.max(0.01, (0.025 + 0.03 * ((zAvg + 1) * 0.5)) * s.alpha);
            dom.faceEls[fi].setAttribute('points', `${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${p3.x.toFixed(1)},${p3.y.toFixed(1)}`);
            dom.faceEls[fi].setAttribute('fill', `rgba(144, 182, 228, ${fa.toFixed(3)})`);
          }
          // Unified museum depth-color shading: back edges recede into deep twilight-indigo, front edges gleam moonlit silver-ivory!
          for (let ei = 0; ei < s.edges.length; ei++) {
            const [a, b] = s.edges[ei];
            const p1 = proj[a], p2 = proj[b];
            const zNorm = Math.max(0, Math.min(1, ((p1.z + p2.z) * 0.5 + 1) * 0.5));
            const rCol = Math.round(88 + zNorm * 142);
            const gCol = Math.round(128 + zNorm * 106);
            const bCol = Math.round(186 + zNorm * 58);
            const eAlpha = (0.14 + Math.pow(zNorm, 1.35) * 0.74) * s.alpha;
            const l = dom.edgeEls[ei];
            l.setAttribute('x1', p1.x.toFixed(1));
            l.setAttribute('y1', p1.y.toFixed(1));
            l.setAttribute('x2', p2.x.toFixed(1));
            l.setAttribute('y2', p2.y.toFixed(1));
            l.setAttribute('stroke', `rgba(${rCol}, ${gCol}, ${bCol}, ${eAlpha.toFixed(3)})`);
            l.setAttribute('stroke-width', (0.52 + zNorm * 0.72).toFixed(2));
          }
          // Pinpoint glowing starlight vertices (receding cleanly on back hemisphere)
          for (let vi = 0; vi < proj.length; vi++) {
            const p = proj[vi];
            const zNorm = Math.max(0, Math.min(1, (p.z + 1) * 0.5));
            const c = dom.vertEls[vi];
            c.setAttribute('cx', p.x.toFixed(1));
            c.setAttribute('cy', p.y.toFixed(1));
            c.setAttribute('r', (0.8 + zNorm * 1.15).toFixed(2));
            c.setAttribute('fill', `rgba(228, 238, 252, ${((0.18 + zNorm * 0.76) * s.alpha).toFixed(3)})`);
          }
        }
        for (let ti = 0; ti < tetherPairs.length; ti++) {
          const [a, b] = tetherPairs[ti];
          const l = tetherEls[ti];
          l.setAttribute('x1', centers[a][0].toFixed(1));
          l.setAttribute('y1', centers[a][1].toFixed(1));
          l.setAttribute('x2', centers[b][0].toFixed(1));
          l.setAttribute('y2', centers[b][1].toFixed(1));
        }
      };

      // Render one crisp initial 3D frame immediately
      renderPolys(0);

      const tickPolys = (now: number) => {
        polyRaf = 0;
        if (polyLight <= 0.01) return;
        const dt = polyPrev ? Math.min(0.05, (now - polyPrev) / 1000) : 0.016;
        polyPrev = now;
        polyTime += dt;
        renderPolys(polyTime);
        polyRaf = requestAnimationFrame(tickPolys);
      };

      const ensurePolyLoop = () => {
        if (polyLight > 0.01 && !polyRaf) {
          polyPrev = 0;
          polyRaf = requestAnimationFrame(tickPolys);
        }
      };

      const onObserveMove = (event: PointerEvent) => {
        if (!observeSection || event.pointerType === 'touch') return;
        const rect = observeSection.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointerTiltX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerTiltY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      };
      const onObserveLeave = () => {
        pointerTiltX = 0;
        pointerTiltY = 0;
      };
      observeSection?.addEventListener('pointermove', onObserveMove);
      observeSection?.addEventListener('pointerleave', onObserveLeave);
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
        // Continuous scroll-presence lighting for Unit 01 3D polyhedra starfield (lit in view, dims & pauses away)
        if (observeSection && starfield) {
          const ob = geometry.get(observeSection) ?? observeSection.getBoundingClientRect();
          const distFromCenter = Math.abs(ob.top + ob.height / 2 - innerHeight / 2) / (innerHeight * 0.65);
          const raw = Math.max(0, Math.min(1, 1 - distFromCenter));
          const light = raw * raw * (3 - 2 * raw);
          polyLight = light;
          starfield.style.setProperty('--observe-light', (light * 0.96).toFixed(3));
          ensurePolyLoop();
        }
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
        observeSection?.removeEventListener('pointermove', onObserveMove);
        observeSection?.removeEventListener('pointerleave', onObserveLeave);
        onObserveLeave();
        cancelAnimationFrame(polyRaf);
        polyRaf = 0;
        polyLight = 0;
        starfield?.style.removeProperty('--observe-light');
        if (polyLayer) polyLayer.innerHTML = '';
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
