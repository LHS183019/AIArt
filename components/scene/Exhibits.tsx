'use client';

import { useEffect, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Mesh, Ray, Sphere, Vector3, type Group, type Intersection, type MeshBasicMaterial, type Raycaster, type SphereGeometry } from 'three';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import type { ExhibitLight } from './useExhibitLights';
import { nearestWallDistance } from './walls';

const RADIUS = 0.13;
const MIN_VISIBILITY = 0.008;

function raycastVisibleOrb(this: Mesh, raycaster: Raycaster, intersections: Intersection[]) {
  if (this.visible) Mesh.prototype.raycast.call(this, raycaster, intersections);
}

function ExhibitOrb({ light, active, debug }: { light: ExhibitLight; active: boolean; debug: boolean }) {
  const group = useRef<Group>(null);
  const orb = useRef<Mesh<SphereGeometry, MeshBasicMaterial>>(null);
  const { exhibit } = light;

  useFrame(() => {
    const mesh = orb.current;
    if (!mesh || !group.current) return;
    group.current.position.copy(light.position);
    mesh.visible = light.visibility > MIN_VISIBILITY;
    mesh.material.opacity = light.visibility;
    mesh.material.color.setScalar(1.4 * light.brightness);
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    const state = useExhibitionStore.getState();
    const canvas = event.nativeEvent.target;
    if (!active || !orb.current?.visible || event.button !== 0 || !document.hasFocus() || document.hidden ||
      document.pointerLockElement !== canvas || !state.isPointerLocked || state.isPopupOpen || state.closingExhibitId ||
      state.isDebugMode || state.exitPrompt) return;
    if (event.distance >= nearestWallDistance(event.ray.origin, event.ray.direction)) return;

    // Intersections arrive nearest first. Ignore hidden or blocked orbs entirely.
    event.stopPropagation();
    state.openExhibit(exhibit.id);
  };

  return (
    <group ref={group} name={`exhibit-${exhibit.id}`} position={exhibit.position}>
      <mesh ref={orb} visible={false} raycast={raycastVisibleOrb} onClick={select}>
        <sphereGeometry args={[RADIUS, 24, 16]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={0} depthWrite={false} />
      </mesh>
      {debug && <Html position={[0, 0.42, 0]} center style={{ color: 'white', whiteSpace: 'nowrap', pointerEvents: 'none', textShadow: '0 1px 4px black', fontSize: '12px' }}>
        <span data-exhibit-label={exhibit.id}>{exhibit.title}</span>
      </Html>}
    </group>
  );
}

export default function Exhibits({ active, lights }: { active: boolean; lights: ExhibitLight[] }) {
  const debug = useExhibitionStore((state) => state.isDebugMode);
  const aim = useRef(new Ray());
  const hit = useRef(new Vector3());
  const target = useRef(new Sphere(undefined, RADIUS));

  useEffect(() => () => {
    const state = useExhibitionStore.getState();
    if (state.aimedExhibitId !== null) state.setAimedExhibit(null);
  }, [active]);

  useFrame(({ camera, events, gl }) => {
    const state = useExhibitionStore.getState();
    let aimedId: string | null = null;
    if (active && events.enabled && state.isPointerLocked && !state.isPopupOpen && !state.closingExhibitId && !state.exitPrompt &&
      !state.isDebugMode && document.pointerLockElement === gl.domElement && document.hasFocus() && !document.hidden) {
      const ray = aim.current;
      camera.getWorldPosition(ray.origin);
      camera.getWorldDirection(ray.direction);
      let nearest = nearestWallDistance(ray.origin, ray.direction);
      for (const light of lights) {
        if (light.visibility <= MIN_VISIBILITY) continue;
        target.current.center.copy(light.position);
        if (!ray.intersectSphere(target.current, hit.current)) continue;
        const distance = ray.origin.distanceTo(hit.current);
        if (distance >= nearest) continue;
        nearest = distance;
        aimedId = light.exhibit.id;
      }
    }
    if (aimedId !== state.aimedExhibitId) state.setAimedExhibit(aimedId);
  });

  return <group name="exhibits">{lights.map((light) =>
    <ExhibitOrb key={light.exhibit.id} light={light} active={active} debug={debug} />,
  )}</group>;
}
