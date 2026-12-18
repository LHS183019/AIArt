'use client';

import { useEffect, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, Mesh, Ray, Sphere, Vector3, type Group, type Intersection, type PlaneGeometry, type Raycaster, type ShaderMaterial } from 'three';
import { useEarthHeaven } from '@/stores/useEarthHeaven';
import { startProjection, stopProjection, useWallProjection } from '@/stores/useWallProjection';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import type { ExhibitLight } from './useExhibitLights';
import { mirrorRoom } from './mirrorRoomLayout';
import { WALL_RIPPLE_ORDER } from './WallRipples';
import { nearestWallDistance } from './walls';
import MaterialDisplay from './MaterialDisplay';

const RADIUS = 0.13;
const MIN_VISIBILITY = 0.008;
const HALO_SIZE = 1.32;
const lightUniforms = { presence: { value: 0 }, orbIntensity: { value: 1 } };

const lightVertex = /* glsl */ `
  varying vec2 lightOffset;
  void main() {
    lightOffset = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const lightFragment = /* glsl */ `
  uniform float presence;
  uniform float orbIntensity;
  varying vec2 lightOffset;
  void main() {
    float radiusSquared = dot(lightOffset, lightOffset);
    float core = 0.91 * exp(-radiusSquared * 980.0);
    float shoulder = 0.24 * exp(-radiusSquared * 170.0);
    float halo = 0.108 * exp(-radiusSquared * 47.0);
    float tail = 0.018 * exp(-radiusSquared * 18.0);
    float edge = 1.0 - smoothstep(0.16, 0.43, radiusSquared);
    gl_FragColor = vec4(vec3(orbIntensity * 1.45), presence * 0.75 * (core + shoulder + halo + tail) * edge);
  }
`;

function raycastVisibleOrb(this: Mesh, raycaster: Raycaster, intersections: Intersection[]) {
  if (this.visible) Mesh.prototype.raycast.call(this, raycaster, intersections);
}

function ExhibitOrb({ light, active }: { light: ExhibitLight; active: boolean }) {
  const group = useRef<Group>(null);
  const orb = useRef<Mesh>(null);
  const halo = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const { exhibit } = light;

  useFrame(({ camera }) => {
    const hitTarget = orb.current;
    const lightMesh = halo.current;
    if (!hitTarget || !lightMesh || !group.current) return;
    group.current.position.copy(light.position);
    lightMesh.visible = light.visibility > MIN_VISIBILITY;
    hitTarget.visible = lightMesh.visible && !light.projecting && !(exhibit.display === 'walkthrough' && useEarthHeaven.getState().active);
    if (!lightMesh.visible) return;
    lightMesh.quaternion.copy(camera.quaternion);
    lightMesh.material.uniforms.presence.value = light.visibility;
    lightMesh.material.uniforms.orbIntensity.value = light.brightness;
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    const state = useExhibitionStore.getState();
    const canvas = event.nativeEvent.target;
    if (!active || !orb.current?.visible || event.button !== 0 || !document.hasFocus() || document.hidden ||
      document.pointerLockElement !== canvas || !state.isPointerLocked || state.isPopupOpen || state.closingExhibitId ||
      state.isDebugMode || state.exitPrompt || state.activeInstallationId) return;
    if (exhibit.display === 'walkthrough' && useEarthHeaven.getState().active) return;
    if (event.distance >= nearestWallDistance(event.ray.origin, event.ray.direction)) return;

    // Intersections arrive nearest first. Ignore hidden or blocked orbs entirely.
    event.stopPropagation();
    if (exhibit.display !== 'projection') stopProjection();
    if (exhibit.display !== 'walkthrough' && useEarthHeaven.getState().active) useEarthHeaven.getState().stop();
    if (exhibit.display === 'projection') {
      if (useWallProjection.getState().playback?.exhibit.id !== exhibit.id) startProjection(exhibit);
    } else if (exhibit.display === 'walkthrough') useEarthHeaven.getState().start();
    else if (exhibit.display === 'scene') state.enterInstallation(exhibit.id);
    else state.openExhibit(exhibit.id);
  };

  return (
    <group ref={group} name={`exhibit-${exhibit.id}`} position={exhibit.position}>
      <mesh ref={orb} visible={false} raycast={raycastVisibleOrb} onClick={select}>
        <sphereGeometry args={[RADIUS, 24, 16]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <mesh ref={halo} visible={false} renderOrder={exhibit.furnishing ? WALL_RIPPLE_ORDER + 4 : exhibit.id === mirrorRoom.id ? WALL_RIPPLE_ORDER + 2 : 0}>
        <planeGeometry args={[HALO_SIZE, HALO_SIZE]} />
        <shaderMaterial vertexShader={lightVertex} fragmentShader={lightFragment} uniforms={lightUniforms}
          blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Exhibits({ active, lights }: { active: boolean; lights: ExhibitLight[] }) {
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
      !state.isDebugMode && !state.activeInstallationId && document.pointerLockElement === gl.domElement && document.hasFocus() && !document.hidden) {
      const ray = aim.current;
      camera.getWorldPosition(ray.origin);
      camera.getWorldDirection(ray.direction);
      let nearest = nearestWallDistance(ray.origin, ray.direction);
      for (const light of lights) {
        if (light.projecting || light.visibility <= MIN_VISIBILITY || (light.exhibit.display === 'walkthrough' && useEarthHeaven.getState().active)) continue;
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

  return <group name="exhibits">
    {lights.map(light => <ExhibitOrb key={light.exhibit.id} light={light} active={active} />)}
    {lights.map(light => light.exhibit.furnishing && <MaterialDisplay key={light.exhibit.id} light={light} />)}
  </group>;
}
