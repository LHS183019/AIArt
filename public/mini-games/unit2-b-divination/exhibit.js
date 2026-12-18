import * as THREE from 'three';
import { createUnit2BArtwork } from './artwork.js';

const app = document.querySelector('main');
const stage = document.querySelector('#stage');
const tarot = app.dataset.mode === 'tarot';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const caption = document.querySelector('#caption');
const note = document.querySelector('#note');

function fallback(error) {
  console.error(error);
  app.hidden = true;
  document.querySelector('#fallback').hidden = false;
}
try { mount(); } catch (error) { fallback(error); }

function mount() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x0e161c);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  stage.append(renderer.domElement);
  const art = createUnit2BArtwork(renderer);
  const model = tarot ? art.buildTarot() : art.buildOrb();
  const { camera, scene } = model;
  const home = tarot ? { yaw: 0, pitch: .21, zoom: 1 } : { yaw: -.17, pitch: .14, zoom: 1 };
  const view = { ...home };
  let drag, selected = 0, flipped = false, frameId;
  const ray = new THREE.Raycaster();
  const flip = document.querySelector('#flip');

  function layout() {
    const narrow = camera.aspect < 1.18;
    // Keep the main plate readable. Lay the remaining seven out in a shallow arc.
    model.nodes.forEach((card, index) => {
      const main = index === selected;
      const k = index < selected ? index : index - 1;
      const a = (k - 3) * .15;
      card.scale.setScalar(main ? 1 : narrow ? .28 : .48);
      if (main) {
        card.position.set(narrow ? 0 : -1.27, narrow ? 1.98 : 1.39, 0);
        card.rotation.set(-.13, flipped ? Math.PI : 0, 0, 'XYZ');
      } else {
        card.position.set((narrow ? 0 : .79) + Math.sin(a)*(narrow ? 2.25 : 2.12), narrow ? .38 : .84,
          .28 - .46*Math.cos(a) + .03*k);
        card.rotation.set(-.26, -.05, -a);
      }
    });
  }
  function select(index, back = false) {
    selected = (index + model.cards.length) % model.cards.length;
    flipped = back;
    const card = model.cards[selected];
    caption.textContent = (selected+1) + ' / 8　' + card.name;
    note.textContent = flipped ? '八张牌共用这一面。遮住图像后，你还记得刚才看见的细节吗？' : card.reading;
    flip.textContent = flipped ? '看正面' : '翻面';
    layout();
  }
  function reset() {
    Object.assign(view, home);
    if (tarot) select(selected);
  }
  document.querySelector('#reset').onclick = reset;
  if (tarot) {
    document.querySelector('#previous').onclick = () => select(selected-1);
    document.querySelector('#next').onclick = () => select(selected+1);
    flip.onclick = () => select(selected, !flipped);
    select(0);
  } else {
    document.querySelector('#shadow').onclick = () => { view.yaw += Math.PI*.7; view.pitch = .19; };
    document.querySelector('#base').onclick = () => { view.pitch = .59; view.zoom = 1.07; };
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    camera.aspect = w/h;
    camera.fov = 30;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    if (tarot) layout();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  function pick(event) {
    const r = stage.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2), camera);
    return ray.intersectObjects(model.nodes, false)[0]?.object;
  }
  function rotate(dx,dy) {
    view.yaw -= dx*.006;
    if (tarot) view.yaw = THREE.MathUtils.clamp(view.yaw,-.51,.51);
    view.pitch = THREE.MathUtils.clamp(view.pitch+dy*.005,.015,.68);
  }
  stage.onpointerdown = e => {
    if (e.button !== 0 || drag) return;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, travel:0 };
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = e => {
    if (!drag) {
      if (tarot) stage.style.cursor = pick(e) ? 'pointer' : 'grab';
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    drag.travel += Math.hypot(dx,dy);
    drag.x=e.clientX;
    drag.y=e.clientY;
    rotate(e.shiftKey ? 0 : dx,dy);
  };
  stage.onlostpointercapture = () => { drag=null; };
  stage.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    if (tarot && drag.travel < 6) {
      const card = pick(e);
      if (card) select(card.userData.index,card.userData.index===selected && !flipped);
    }
    drag=null;
  };
  if (!tarot) stage.addEventListener('wheel', e => {
    e.preventDefault();
    view.zoom = THREE.MathUtils.clamp(view.zoom*Math.exp(e.deltaY*.0008),.67,1.4);
  },{passive:false});
  app.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key==='ArrowLeft'||e.key==='ArrowDown' ? -1 : 1;
    const horizontal = e.key==='ArrowLeft'||e.key==='ArrowRight';
    if (e.key==='Home') reset();
    else if (tarot) horizontal ? select(selected+dir) : select(selected,!flipped);
    else rotate(horizontal ? -dir*48 : 0, horizontal ? 0 : dir*25);
  };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now-last)/1000,.1);
    last=now;
    const a = camera.aspect;
    const narrow = a<1.18;
    const target = tarot ? (narrow ? 1.55 : 1.31) : .735;
    const distance = (tarot ? (narrow ? Math.max(6.86,5.25/a) : Math.max(5.4,9.55/a)) : Math.max(4.25,4.12/a))*view.zoom;
    const arm = Math.cos(view.pitch)*distance;
    camera.position.set(Math.sin(view.yaw)*arm,target+Math.sin(view.pitch)*distance,Math.cos(view.yaw)*arm);
    camera.lookAt(0,target,0);
    if (!tarot && !reduced.matches && !drag) {
      model.dust.forEach((p,i)=>{p.rotation.y+=dt*(i%2 ? -.03 : .03);});
    }
    renderer.render(scene,camera);
    frameId=requestAnimationFrame(frame);
  }
  frame(last);
  app.dataset.ready='true';
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frameId);
    observer.disconnect();
    renderer.dispose();
  }, {once:true});
}
