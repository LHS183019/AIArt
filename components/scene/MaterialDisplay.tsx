'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MathUtils, type MeshBasicMaterial, type LineSegments, type LineBasicMaterial, type BufferGeometry } from 'three';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import type { DisplayModel, Position3 } from '@/types';
import type { ExhibitLight } from './useExhibitLights';
import { WALL_RIPPLE_ORDER } from './WallRipples';

// One line buffer per stand. The stationary orb anchor is the origin, +Z faces the visitor.
function drawing(model: DisplayModel, height: number) {
  const vertices: number[] = [];
  // Only the solid surfaces interrupt the wave pattern. Air between the legs stays open.
  const backing: number[] = [];
  function panel(a: Position3, b: Position3, c: Position3, d: Position3) {
    backing.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  function path(...points: Position3[]) {
    for (let i = 1; i < points.length; i++) vertices.push(...points[i - 1], ...points[i]);
  }
  function loop(...points: Position3[]) { path(...points, points[0]); }
  function ring(x: number, y: number, z: number, r: number, flat = false, n = 36) {
    loop(...Array.from({ length: n }, (_, i): Position3 => {
      const a = i * 2 * Math.PI / n;
      const b = r * Math.sin(a);
      return [x + r * Math.cos(a), y + (flat ? 0 : b), z + (flat ? b : 0)];
    }));
  }
  const sides = [-1, 1];
  if (model === 'robe') {
    const z = -0.22;
    path([-.8,.56,z],[.8,.56,z]);
    path([-.55,.56,z],[0,.79,z],[.55,.56,z]);
    for (const s of sides) {
      const u = s * .74;
      panel([0,.55,z],[u,.55,z],[u,-.33,z],[0,-.54,z+.08]);
      for (const inset of [0, .045]) {
        const end = u - inset * s;
        path([0,.55-inset,z],[end,.55-inset,z],[end,-.33+inset,z],[0,-.54+inset,z+.08]);
      }
      path([0,.49,z],[s*.16,.32,z],[0,.17,z]);
      for (let i = 0; i < 3; i++) {
        const x = s * (.31 + i*.105);
        path([x,.54,z],[x-s*.022,.05,z+.04],[x,-.37+i*.03,z+.02]);
      }
      path([0,-.38,z+.08],[s*.36,-.27,z+.06],[s*.67,-.18,z]);
    }
    for (const r of [.19,.21]) ring(0,0,z+.06,r);
  } else if (model === 'lab' || model === 'scroll' || model === 'seals') {
    const w = model === 'scroll' ? .315 : .49;
    const h = model === 'scroll' ? .44 : .36;
    const z = -.22;
    panel([-w,-h,z],[w,-h,z],[w,h,z],[-w,h,z]);
    path([-w*.8,h,z],[0,h+.22,z],[w*.8,h,z]);
    for (const t of [0,.023,.075]) {
      const a = w-t, b = h-t;
      loop([-a,-b,z],[a,-b,z],[a,b,z],[-a,b,z]);
    }
    if (model === 'scroll') {
      // A folded sheet on two rollers, with open space for the light.
      for (const s of sides) {
        path([-.21,s*.319,z],[.21,s*.319,z]);
        path([s*.16,-.319,z],[s*.16,.319,z]);
        path([s*.08,.18,z],[s*.08,.24,z],[0,.29,z]);
        path([s*.1,-.26,z],[s*.055,-.15,z],[0,-.19,z]);
      }
    } else if (model === 'seals') {
      for (const s of sides) {
        ring(s*.207,0,z,.166);
        ring(s*.207,0,z,.148,false,s === 1 ? 7 : 4);
        loop([s*.207,-.14,z],[s*.086,.07,z],[s*.328,.07,z]);
      }
    } else {
      for (const s of sides) {
        const x = s*.19;
        path([x-s*.115,-.21,z],[x-s*.115,-.093,z],[x-s*.06,.02,z],[x-s*.04,.16,z],
          [x,.19,z],[x+s*.06,.145,z],[x+s*.191,-.046,z],[x+s*.056,.09,z],
          [x+s*.04,.022,z],[x+s*.115,-.093,z],[x+s*.115,-.21,z],[x-s*.115,-.21,z]);
        path([x-s*.115,-.093,z],[x+s*.115,-.093,z]);
      }
    }
  } else if (model === 'quartz') {
    // Stagger the tips and the shoulders so the facets catch at different angles.
    for (const [x,z,r,h,lean] of [[-.23,-.21,.084,.26,-.11],[-.12,-.27,.104,.49,-.08],
      [.026,-.29,.1,.67,.06],[.17,-.23,.086,.42,.13],[.25,-.09,.065,.24,.09],
      [.09,-.08,.09,.28,.06],[-.065,-.07,.08,.21,-.035],[-.16,-.046,.064,.14,-.08]]) {
      const rim: Position3[] = [];
      const base: Position3[] = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.PI*i/3 + x, dx = r*Math.cos(a), dz = r*Math.sin(a);
        const shoulder: Position3 = [x+dx+lean*.7,h-r*1.25-height+dz*.22,z+dz];
        rim.push(shoulder);
        base.push([x+dx,-height,z+dz]);
        path(base[i],shoulder,[x+lean,h-height,z]);
      }
      for (let i = 0; i < 6; i++) {
        const j = (i+1)%6;
        panel(base[i],base[j],rim[j],rim[i]);
        backing.push(...rim[i], ...rim[j], x+lean,h-height,z);
      }
      loop(...rim);
    }
  } else {
    const desk = model === 'desk';
    const w = desk ? .73 : .54;
    const y = -.16;
    const top = (half: number, v: number, back: number, front: number) =>
      loop([-half,v,back],[half,v,back],[half,v,front],[-half,v,front]);
    top(w,y,-.57,.055);
    panel([-w,y,-.57],[w,y,-.57],[w,y,.055],[-w,y,.055]);
    panel([-w,y,.055],[w,y,.055],[w,y-.04,.055],[-w,y-.04,.055]);
    top(w,y-.04,-.57,.055);
    top(w-.065,y-.122,-.50,-.015);
    for (const s of sides) {
      const x = (w-.09)*s;
      for (const z of [-.47,-.05]) {
        for (const d of sides) {
          path([x+d*.027,y-.04,z],[x+d*.017,-height,z]);
        }
        path([x-s*.14,y-.122,z],[x-s*.06,y-.15,z],[x,y-.23,z]);
      }
      path([x,.13-height,-.47],[x,.13-height,-.05]);
      for (const z of [-.57,.055]) path([w*s,y,z],[w*s,y-.04,z]);
    }
    if (desk) {
      top(.18,y+.005,-.5,-.018);
      for (const x of [-.18,.18]) {
        for (const z of [-.51,-.01]) ring(x,y+.024,z,.022);
        path([x,y+.046,-.51],[x,y+.046,-.01]);
      }
      for (const r of [.085,.067]) ring(.39,y+.023,-.19,r,true);
      for (const v of [y,y+.17]) ring(-.43,v,-.315,.064,true,12);
      for (const s of sides) path([-.43+s*.064,y,-.315],[-.43+s*.064,y+.17,-.315]);
      for (const d of [-.13,-.055,.05,.108]) {
        const end = y+.42+d*.56;
        path([-.43+d*.35,y+.17,-.315],[-.43+d,end,-.315],[-.43+d,end+.038,-.315]);
      }
      path([.24,y+.034,-.07],[.51,y+.034,-.39]);
    } else {
      for (const x of [-.36,.36]) {
        for (const [v,r] of [[0,.064],[.035,.04],[.16,.044],[.285,.078]]) ring(x,y+v,-.34,r,true);
        for (const s of sides) path([x+s*.04,y+.035,-.34],[x+s*.01,y+.055,-.34],
          [x+s*.01,y+.14,-.34],[x+s*.044,y+.16,-.34],[x+s*.078,y+.285,-.34]);
      }
      const cx = -.13, cz = -.49;
      ring(cx,y+.01,cz,.06,true);
      ring(cx,y+.26,cz,.024,true);
      for (const s of sides) path([cx+s*.024,y,cz],[cx+s*.024,y+.26,cz]);
      path([cx,y+.26,cz],[cx,y+.285,cz]);
      loop([cx,y+.28,cz],[cx-.016,y+.3,cz],[cx+.009,y+.35,cz],[cx+.014,y+.3,cz]);
      for (const r of [.145,.128]) ring(0,y+.006,-.27,r,true);
      path([-.34,y+.017,-.038],[.29,y+.017,-.115],[.365,y+.04,-.105],[.32,y+.04,-.082]);
    }
  }
  return { vertices: new Float32Array(vertices), backing: new Float32Array(backing) };
}

export default function MaterialDisplay({ light }: { light: ExhibitLight }) {
  const lines = useRef<LineSegments<BufferGeometry, LineBasicMaterial>>(null);
  const surface = useRef<MeshBasicMaterial>(null);
  const { furnishing, position } = light.exhibit;
  const model = furnishing?.model;
  const height = position[1];
  const buffers = useMemo(() => model && drawing(model, height), [model, height]);
  useFrame(({ camera }) => {
    const obj = lines.current;
    if (!obj || !surface.current) return;
    const state = useExhibitionStore.getState();
    const distance = Math.hypot(camera.position.x-position[0],camera.position.y-position[1],camera.position.z-position[2]);
    const fade = (1 - MathUtils.smoothstep(distance, 3, 6)) * MathUtils.smoothstep(distance, .22, .63);
    const opacity = state.isDebugMode || state.activeInstallationId ? 0 : fade * light.visibility * .9;
    obj.visible = opacity > .005;
    obj.material.opacity = opacity;
    surface.current.visible = obj.visible;
    surface.current.opacity = Math.min(1, opacity * 1.2);
  });
  if (!buffers) return null;
  return <group name={`stand-${model}`} position={position} rotation-y={furnishing?.facing === 'east' ? Math.PI / 2 : 0}>
    <mesh renderOrder={WALL_RIPPLE_ORDER + 2} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[buffers.backing, 3]} />
      </bufferGeometry>
      <meshBasicMaterial ref={surface} color="#070707" side={DoubleSide} transparent depthWrite={false} toneMapped={false} />
    </mesh>
    <lineSegments ref={lines} visible={false} renderOrder={WALL_RIPPLE_ORDER + 3} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[buffers.vertices, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#ffffff" transparent depthWrite={false} toneMapped={false} />
    </lineSegments>
  </group>;
}
