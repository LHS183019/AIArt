'use client';
import { useEffect, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { createMachine } from '@/public/mini-games/game-01/machine-model.js';
import { createAtelierAudio } from '@/public/mini-games/game-01/atelier-audio.js';
import { createHint } from '@/public/mini-games/game-01/atelier-hint.js';
import { receiveTicket } from '@/stores/useTicketWalletStore';
import { atelierCardToTicket } from '@/lib/atelierCard';

type Phase = 'idle' | 'making' | 'ready' | 'taken';
type Part = 'mode' | 'value' | 'lever';
const colors = ['brass', 'silver', 'copper'] as const;
const shapes = ['circle', 'square', 'diamond'] as const;
const symbols = ['star', 'moon', 'sun'] as const;
export default function AtelierMachine({ interactive, onDragChange }: { interactive:boolean; onDragChange:(dragging:boolean)=>void }) {
 const [model] = useState(()=>createMachine(THREE));const [hint] = useState(()=>createHint(THREE));const [audio] = useState(()=>createAtelierAudio());
 const [phase,setPhase]=useState<Phase>('idle');const phaseRef=useRef<Phase>('idle');const [version,setVersion]=useState(0);const [cardImage,setCardImage]=useState<string|null>(null);
 const timer=useRef(0);const reduced=useRef(false);
 const drag=useRef<{part:Part;id:number;x:number;y:number;travel:number;pending:number;locked:boolean}|null>(null);
 const setStatus=(p:Phase)=>{phaseRef.current=p;setPhase(p)};
 function begin(){if(phaseRef.current!=='idle')return;audio.play();timer.current=0;setStatus('making')}
 function select(part:Part,step:number){if(phaseRef.current!=='idle')return;if(part==='mode')model.setMode(model.mode+step);if(part==='value')model.turn(step);setVersion(v=>v+1)}
 function take() {
  if (phaseRef.current !== 'ready') return;
  setStatus('taken');
  model.setCard(0);
  const [material, shape, symbol] = model.selection;
  const ticket = atelierCardToTicket({
   id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
   issuedAt: new Date().toISOString(),
   color: colors[material],
   shape: shapes[shape],
   symbol: symbols[symbol],
  });
  receiveTicket(ticket);
  setCardImage(ticket.imageUrl ?? null);
 }
 const restart = () => { setCardImage(null); setStatus('idle'); };
 useEffect(()=>{reduced.current=matchMedia('(prefers-reduced-motion: reduce)').matches;return()=>{audio.dispose();hint.dispose();model.dispose()}},[model,audio,hint]);
 useEffect(()=>{if(!interactive){drag.current=null;onDragChange(false);model.setLever(0);audio.pause()}},[interactive,onDragChange,model,audio]);
 useEffect(()=>{if(!interactive)return;const handler=(e:KeyboardEvent)=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement)return;if(e.key.toLowerCase()==='m'){audio.toggleMute()}else if(e.key==='1'){model.setMode(0);setVersion(v=>v+1)}else if(e.key==='2'){model.setMode(1);setVersion(v=>v+1)}else if(e.key==='3'){model.setMode(2);setVersion(v=>v+1)}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select('value',e.key==='ArrowRight'?1:-1)}else if(e.key==='Enter'){if(phaseRef.current==='ready')take();else begin()}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[interactive]);
 useEffect(()=>{hint.draw(phase)},[hint,phase]);
 useFrame((_,dt)=>{if(!interactive)return;model.update(dt);if(phaseRef.current==='making'){timer.current+=dt;const duration=reduced.current?0.8:3.3;model.setRitual(reduced.current ? 0 : Math.min(1,timer.current/duration));if(timer.current>duration*.42)model.setCard(Math.min(1,(timer.current/duration-.42)/.45));if(timer.current>=duration){model.setRitual(0);model.setCard(1);setStatus('ready')}}});
 function start(e: ThreeEvent<PointerEvent>, part: Part) {
  if (!interactive || phaseRef.current !== 'idle' || e.button !== 0 || drag.current) return;
  e.stopPropagation();
  audio.unlock();
  const locked = document.pointerLockElement === e.nativeEvent.target;
  if (!locked) (e.target as Element).setPointerCapture(e.pointerId);
  drag.current = { part, id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0, pending: 0, locked };
  onDragChange(true);
 }
 function move(e: ThreeEvent<PointerEvent>) {
  const grab = drag.current;
  if (!grab || grab.id !== e.pointerId) return;
  e.stopPropagation();
  const dx = grab.locked ? e.nativeEvent.movementX : e.clientX - grab.x;
  const dy = grab.locked ? e.nativeEvent.movementY : e.clientY - grab.y;
  grab.x = e.clientX;
  grab.y = e.clientY;
  if (grab.part === 'lever') {
   grab.travel = Math.max(0, grab.travel + dy);
   model.setLever(Math.min(1, grab.travel / 110));
  } else {
   grab.travel += Math.abs(dx);
   grab.pending += dx;
   const ticks = Math.trunc(grab.pending / 26);
   if (ticks) {
    select(grab.part, ticks);
    grab.pending -= ticks * 26;
   }
  }
 }
 function end(e: ThreeEvent<PointerEvent>, commit: boolean) {
  const grab = drag.current;
  if (!grab || grab.id !== e.pointerId) return;
  e.stopPropagation();
  drag.current = null;
  const target = e.target as Element;
  if (!grab.locked && target.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
  onDragChange(false);
  model.setLever(0);
  if (commit && grab.part === 'lever' && grab.travel >= 90) begin();
  if (commit && grab.part !== 'lever' && grab.travel < 8) select(grab.part, 1);
 }
 const events=(part:Part)=>({onPointerDown:(e:ThreeEvent<PointerEvent>)=>start(e,part),onPointerMove:move,onPointerUp:(e:ThreeEvent<PointerEvent>)=>end(e,true),onPointerCancel:(e:ThreeEvent<PointerEvent>)=>end(e,false)});
 return <group name="atelier-machine"><primitive object={model.group}/>{interactive&&<>
 <mesh position={[-.34,1.93,.48]} {...events('mode')}><sphereGeometry args={[.14,16,12]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
 <mesh position={[-.34,1.60,.48]} {...events('value')}><sphereGeometry args={[.14,16,12]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
 <mesh position={[.82,2.05,-.11]} {...events('lever')}><sphereGeometry args={[.16,16,12]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
 {phase==='ready'&&<mesh position={[0,.65,.6]} onClick={(e)=>{e.stopPropagation();take()}}><boxGeometry args={[.48,.15,.55]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>}
 <primitive object={hint.sprite} />
 {cardImage&&<>
  <mesh position={[0,1.8,.9]} onClick={(e)=>{e.stopPropagation();restart()}}>
   <planeGeometry args={[.62,.62]}/><meshBasicMaterial colorWrite={false} depthWrite={false}/>
  </mesh>
  <Html center position={[0,1.8,.9]} distanceFactor={2.2}><div style={{width:240,background:'#ddd',color:'#111',padding:15,textAlign:'center',boxShadow:'0 8px 40px #000'}}><img src={cardImage} alt="刚制作的守护印" style={{width:'100%'}}/><button onClick={restart}>再制作一张</button></div></Html>
 </>}
 </>}</group>;
}
