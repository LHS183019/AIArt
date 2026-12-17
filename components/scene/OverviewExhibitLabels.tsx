'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera } from 'three';
import { exhibits, layout } from '@/data';
import type { Position2 } from '@/types';
import { EXHIBITION_ZONES } from './exhibitionZones';
import { overviewRoute } from './overviewRoute';

const screenOrigin = (): [number, number] => [0, 0];
const ignoreOriginOcclusion = () => {};
const targets = [
  ...exhibits.map(({ id, title, position: [x, , z] }) => ({ id, title, x, z, width: 0 })),
  ...layout.exits.map(({ id, position: [x, z], width }) => ({ id, title: '出口', x, z, width })),
];

export default function OverviewExhibitLabels({ player, overview }: { player: Camera; overview: RefObject<number> }) {
  const size = useThree(state => state.size);
  const svg = useRef<SVGSVGElement>(null);
  const pointer = useRef({ x: 0, y: 0, moved: false, dirty: true });
  const projected = useRef(new Vector3());
  const route = useRef<Position2[]>([]);

  useEffect(() => {
    const p = pointer.current;
    Object.assign(p, { x: size.width / 2, y: size.height / 2, moved: false, dirty: true });
    // Tab keeps the native pointer locked, so move a map cursor by relative deltas.
    const move = (event: MouseEvent) => {
      if (!event.movementX && !event.movementY) return;
      p.x = MathUtils.clamp(p.x + event.movementX, 0, size.width);
      p.y = MathUtils.clamp(p.y + event.movementY, 0, size.height);
      p.moved = p.dirty = true;
    };
    document.addEventListener('mousemove', move);
    return () => document.removeEventListener('mousemove', move);
  }, [size.width, size.height]);

  useFrame(({ camera }) => {
    const root = svg.current;
    const p = pointer.current;
    if (!root || !p.dirty || !('isOrthographicCamera' in camera)) return;
    // The observer uses a blended projection during the lift. Keep the overlay
    // aligned until the camera settles, even if the pointer stays still.
    const opacity = MathUtils.smoothstep(overview.current, 0.94, 1);
    root.style.opacity = String(opacity);
    if (!opacity) return;
    p.dirty = overview.current < 1;
    const screen = (x: number, z: number): Position2 => {
      const point = projected.current.set(x, 0, z).project(camera);
      return [(point.x + 1) * size.width / 2, (1 - point.y) * size.height / 2];
    };
    root.querySelector('[data-cursor]')!.setAttribute('transform', `translate(${p.x} ${p.y})`);
    let nearest = 13;
    let focus = -1;
    const dots = root.querySelectorAll('[data-map-point]');
    targets.forEach(({ x, z, width }, i) => {
      const [cx, cy] = screen(x, z);
      const half = width ? screen(x + width / 2, z)[0] - cx : 0;
      const dot = dots[i];
      dot.setAttribute('transform', `translate(${cx} ${cy})`);
      if (width) dot.setAttribute('d', `M${-half} 0H${half}`);
      const distance = Math.hypot(Math.max(0, Math.abs(p.x - cx) - half), p.y - cy);
      if (p.moved && distance < nearest) { nearest = distance; focus = i; }
    });

    // Project unit zone architectural headers & north-wall brackets
    const zoneGroups = root.querySelectorAll<SVGGElement>('[data-zone-header]');
    EXHIBITION_ZONES.forEach((zone, i) => {
      const zg = zoneGroups[i];
      if (!zg) return;
      const [x1, yWall] = screen(zone.labelSpan[0], -4.25);
      const [x2] = screen(zone.labelSpan[1], -4.25);
      const midX = (x1 + x2) / 2;
      const tickTop = yWall - 14;
      const bracket = zg.querySelector('path');
      const labelEl = zg.querySelector('text');
      if (bracket) {
        bracket.setAttribute('d', `M${x1.toFixed(1)} ${yWall.toFixed(1)} V${tickTop.toFixed(1)} H${x2.toFixed(1)} V${yWall.toFixed(1)}`);
      }
      if (labelEl) {
        labelEl.setAttribute('x', midX.toFixed(1));
        labelEl.setAttribute('y', (tickTop - 16).toFixed(1));
      }
    });

    const layer = root.querySelector('[data-hover-layer]')!;
    const label = layer.querySelector('text')!;
    if (focus < 0) {
      layer.setAttribute('visibility', 'hidden');
      label.removeAttribute('data-exhibit-label');
      label.textContent = '';
      return;
    }
    const target = targets[focus];
    const [cx, cy] = screen(target.x, target.z);
    const { x: px, z: pz } = player.position;
    if (label.dataset.exhibitLabel !== target.id) {
      // Approach the exit from inside the room, never from outside the threshold.
      route.current = overviewRoute([px, pz], [target.x, target.z - (target.width ? 0.45 : 0)]);
    }
    const points = route.current.map(([x, z]) => screen(x, z).join(','));
    if (target.width && points.length) points.push([cx, cy].join(','));
    layer.querySelector('polyline')!.setAttribute('points', points.join(' '));
    label.dataset.exhibitLabel = target.id;
    label.textContent = target.title;
    const half = label.getComputedTextLength() / 2 + 4;
    label.setAttribute('x', String(MathUtils.clamp(cx, half, size.width - half)));
    label.setAttribute('y', String(cy > 36 ? cy - 25 : cy + 29));
    layer.querySelector('circle')!.setAttribute('transform', `translate(${cx} ${cy})`);
    layer.setAttribute('visibility', 'visible');
  });

  return <Html calculatePosition={screenOrigin} onOcclude={ignoreOriginOcclusion} pointerEvents="none">
    <svg ref={svg} width={size.width} height={size.height} style={{ display: 'block', pointerEvents: 'none', opacity: 0 }}>
      {EXHIBITION_ZONES.map((zone) => (
        <g key={zone.id} data-zone-header={zone.id}>
          <path fill="none" stroke={zone.accentColor} strokeOpacity={0.72} strokeWidth={1.15} />
          <text
            fill={zone.accentColor}
            stroke="#050608"
            strokeWidth={3.5}
            paintOrder="stroke"
            fontSize={13}
            letterSpacing="0.14em"
            fontFamily="Songti SC, STSong, Noto Serif SC, Georgia, serif"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {zone.number}　{zone.title}
          </text>
        </g>
      ))}
      {targets.map(({ id, width }) => width
        ? <path key={id} data-map-point={id} stroke="white" strokeWidth={4} />
        : <circle key={id} data-map-point={id} fill="white" r={2.1} />)}
      <g data-hover-layer="" visibility="hidden">
        <polyline stroke="white" strokeWidth={1.6} strokeDasharray="4 5" strokeLinecap="round" fill="none" />
        <circle stroke="white" strokeWidth={1.2} fill="none" r={7} />
        <text fill="white" stroke="black" strokeWidth={3} paintOrder="stroke"
          fontSize={14} textAnchor="middle" dominantBaseline="central" />
      </g>
      <path data-cursor="" d="M0 0 4 16 7 10 14 9Z" fill="white" stroke="#141414" strokeWidth="1.2"/>
    </svg>
  </Html>;
}
