'use client';

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { MathUtils, SRGBColorSpace, TextureLoader, Vector2, VideoTexture, type Camera, type Group, type ShaderMaterial } from 'three';
import { earthHeaven as config } from '@/data';
import { useEarthHeaven } from '@/stores/useEarthHeaven';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import { WALL_RIPPLE_ORDER } from './WallRipples';
import StarTrail from './StarTrail';
import GateAscent from './GateAscent';
import { starPresence } from './trailTiming';

const wall = config.wall;
const wallOffset = 0.006;
const muralPosition: [number, number, number] = [
  (wall.start[0] + wall.end[0]) / 2 - (wall.end[1] - wall.start[1]) / wall.length * wallOffset,
  wall.bottom + wall.height / 2,
  (wall.start[1] + wall.end[1]) / 2 + (wall.end[0] - wall.start[0]) / wall.length * wallOffset,
];
const drawOrder = WALL_RIPPLE_ORDER + 2;
// Share the painted sun's UV with the end of the three-dimensional light path.
const gateUV = new Vector2(2006 / 2172, 1 - 206 / 724);
const gatePosition: [number, number, number] = [
  muralPosition[0] + (gateUV.x - .5) * wall.width * Math.cos(wall.rotation),
  wall.bottom + gateUV.y * wall.height,
  muralPosition[2] - (gateUV.x - .5) * wall.width * Math.sin(wall.rotation),
];

const vertex = /* glsl */ `
  varying vec2 artUv;
  void main() {
    artUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const fragment = /* glsl */ `
  #define STAR_COUNT ${config.stars.length}
  uniform sampler2D scrollImage;
  uniform bool isFilm;
  uniform float scrollReveal[STAR_COUNT];
  uniform vec2 regions[STAR_COUNT];
  uniform float scrollPresence;
  uniform float muralTime;
  uniform vec2 paintedStars[7];
  uniform vec2 paintedGate;
  uniform float arrival;
  varying vec2 artUv;

  // The same soft edge leaves a trace of the next section and joins it seamlessly.
  float paperEdge(float edge, float x) {
    return smoothstep(edge - .3 / float(STAR_COUNT), edge + .48 / float(STAR_COUNT), x);
  }

  void main() {
    float mask = 0.;
    float x = artUv.x + .007 * sin(artUv.y * 8.) + .003 * sin(artUv.y * 19.);
    for (int i = 0; i < STAR_COUNT; i++) {
      float progress = scrollReveal[i];
      float front = mix(regions[i].x, regions[i].y, smoothstep(0., 1., progress));
      float left = regions[i].x == 0. ? 1. : paperEdge(regions[i].x, x);
      float right = 1. - paperEdge(front, x);
      if (regions[i].y == 1.) right = mix(right, 1., smoothstep(.75, 1., progress));
      mask += left * right * smoothstep(0., .55, progress);
    }
    vec4 art = texture2D(scrollImage, artUv);
    if (isFilm) art = sRGBTransferEOTF(art);

    // Distances are expressed in units of picture height, so the halos stay circular.
    float starWindow = 0.;
    for (int i = 0; i < 7; i++) {
      vec2 d = (artUv - paintedStars[i]) * vec2(3., 1.);
      float halo = exp(-dot(d, d) * 5200.);
      float breath = .90 + .10 * sin(muralTime * .85 + float(i));
      float lit = scrollReveal[min(i, STAR_COUNT - 1)];
      art.rgb += vec3(.32, .20, .075) * halo * breath * lit;
      // The painted constellation spans columns two to four; its first star may precede the local scroll reveal.
      starWindow = max(starWindow, halo * lit);
    }
    vec2 door = (artUv - paintedGate) * vec2(3., 1.);
    float gate = exp(-dot(door, door) * 65.);
    float gateBreath = .9 + .1 * sin(muralTime * .64);
    art.rgb += vec3(.17, .105, .033) * gate * gateBreath * scrollReveal[STAR_COUNT - 1];
    art.rgb += vec3(.32,.19,.065) * arrival * (gate + .28 * exp(-dot(door,door)*13.));
    gl_FragColor = vec4(art.rgb, art.a * max(starWindow, min(1., mask)) * scrollPresence);
  }
`;

function Walkthrough({ player, environment }: { player: Camera; environment: RefObject<number> }) {
  const group = useRef<Group>(null);
  const mural = useRef<ShaderMaterial>(null);
  const nextStar = useRef(0);
  const flightTime = useRef(0);
  const previous = useRef(new Vector2(player.position.x, player.position.z));
  const floorPresence = useRef(1);
  const motionTime = useRef(0);
  const texture = useLoader(TextureLoader, config.exhibit.content.url);
  const uniforms = useMemo(() => {
    texture.colorSpace = SRGBColorSpace;
    return {
      scrollImage: { value: texture },
      isFilm: { value: false },
      scrollReveal: { value: new Float32Array(config.stars.length) },
      regions: { value: config.revealAreas.map(([left, right]) => new Vector2(left, right)) },
      scrollPresence: { value: 1 },
      muralTime: { value: 0 },
      paintedStars: { value: [[616,350],[698,311],[774,324],[865,310],[899,245],[984,237],[1036,213]]
        .map(([x,y]) => new Vector2(x / 2172, 1 - y / 724)) },
      paintedGate: { value: gateUV },
      arrival: { value: 0 },
    };
  }, [texture]);

  const reducedMotion = useRef(false);
  const film = useRef<VideoTexture | null>(null);
  const playRequested = useRef(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const video = document.createElement('video');
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    const reset = () => {
      video.pause();
      playRequested.current = false;
      film.current?.dispose();
      film.current = null;
      video.removeAttribute('src');
      video.load();
    };
    const update = () => {
      reducedMotion.current = preference.matches;
      if (preference.matches) {
        reset();
      } else {
        video.src = config.videoUrl;
        film.current = new VideoTexture(video);
        film.current.colorSpace = SRGBColorSpace;
      }
    };
    update();
    preference.addEventListener('change', update);
    return () => {
      preference.removeEventListener('change', update);
      reset();
    };
  }, []);

  useFrame(({ gl }, delta) => {
    const state = useExhibitionStore.getState();
    const walking = state.isPointerLocked && document.pointerLockElement === gl.domElement && document.hasFocus() &&
      !document.hidden && !state.isDebugMode && !state.isPopupOpen && !state.closingExhibitId &&
      !state.isWalletOpen && !state.exitPrompt && !state.activeInstallationId;
    const clip = film.current;
    const video = clip?.image as HTMLVideoElement | undefined;
    if (video && walking !== playRequested.current) {
      playRequested.current = walking;
      if (walking) void video.play().catch(() => { /* The still image covers unavailable playback. */ });
      else video.pause();
    }
    const { x, z } = player.position;
    const dx = x - previous.current.x;
    const dz = z - previous.current.y;
    const movedSquared = dx * dx + dz * dz;
    const dt = walking ? Math.min(delta, 0.25) : 0;
    if (!reducedMotion.current) motionTime.current += dt;
    const reveal = uniforms.scrollReveal.value;
    for (let i = 0; i < nextStar.current; i++) reveal[i] = Math.min(1, reveal[i] + dt / config.revealSeconds);
    // Advance the last panel and the ascent from the same instant.
    if (nextStar.current === config.stars.length) flightTime.current += dt;
    const target = config.stars[nextStar.current];
    const canStep = movedSquared > 0.000001 || nextStar.current > 0;
    if (walking && canStep && target && starPresence(nextStar.current, reveal) === 1) {
      // Measure the swept path of the collision-resolved player. View sway is separate.
      // A visitor who arrived during the fade can also wait on the destination.
      const [tx, tz] = target;
      const t = movedSquared === 0 ? 1 :
        MathUtils.clamp(((tx - previous.current.x) * dx + (tz - previous.current.y) * dz) / movedSquared, 0, 1);
      const distance = Math.hypot(previous.current.x + t * dx - tx, previous.current.y + t * dz - tz);
      if (distance <= config.triggerRadius) {
        const hit = nextStar.current++;
        useEarthHeaven.getState().chimes?.step(hit, nextStar.current === config.stars.length);
      }
    }
    previous.current.set(x, z);

    // Hold the fully revealed scroll for the entire viewing time.
    const flight = flightTime.current;
    const fade = 1 - MathUtils.smoothstep(flight - config.revealSeconds, config.holdSeconds, config.holdSeconds + config.fadeSeconds);
    if (fade === 0) {
      useEarthHeaven.getState().stop();
      return;
    }
    const visibility = fade * environment.current;
    if (group.current) group.current.visible = visibility > 0;
    if (mural.current) {
      const showFilm = clip && video && !video.error && video.readyState >= video.HAVE_CURRENT_DATA && (!walking || !video.paused);
      mural.current.uniforms.scrollImage.value = showFilm ? clip : texture;
      mural.current.uniforms.isFilm.value = Boolean(showFilm);
      mural.current.uniforms.scrollPresence.value = visibility;
      mural.current.uniforms.muralTime.value = motionTime.current;
      mural.current.uniforms.arrival.value = reducedMotion.current ? 0 :
        MathUtils.smoothstep(flight, 2.25, 2.95) * (1 - MathUtils.smoothstep(flight, 3.1, 4.8));
    }
    floorPresence.current = visibility;
  }, -1);

  return (
    <group ref={group} name="earth-heaven">
      <mesh name="earth-heaven-mural" position={muralPosition} rotation-y={wall.rotation} renderOrder={drawOrder}>
        <planeGeometry args={[wall.width, wall.height]} />
        <shaderMaterial ref={mural} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
          transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <StarTrail next={nextStar} reveal={uniforms.scrollReveal.value} presence={floorPresence} time={motionTime} reduced={reducedMotion} />
      <GateAscent destination={gatePosition} flight={flightTime}
        presence={floorPresence} reduced={reducedMotion} order={drawOrder + 2} />
    </group>
  );
}

export default function EarthHeaven({ active, player, environment }: {
  active: boolean; player: Camera; environment: RefObject<number>;
}) {
  const running = useEarthHeaven((state) => state.active);
  useEffect(() => {
    if (!active) useEarthHeaven.getState().stop();
  }, [active]);
  return active && running ? <Walkthrough player={player} environment={environment} /> : null;
}

