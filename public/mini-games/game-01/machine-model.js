import { stages, renderCard, renderPanel } from './talisman.js';
import { createGlobeDust } from './globe-dust.js';
// Model-only proposal. Caller owns scene, renderer, camera and animation loop.
export function createMachine(THREE){
 const root=new THREE.Group(); root.name='atelier-machine';
 const body=new THREE.MeshStandardMaterial({color:0x201b18,roughness:.66,metalness:.3}),metal=new THREE.MeshStandardMaterial({color:0x96815a,metalness:.53,roughness:.46}),black=new THREE.MeshStandardMaterial({color:0x100f0d,roughness:.55}),line=new THREE.LineBasicMaterial({color:0xb6a98d});
 function add(g,m,x=0,y=0,z=0,parent=root){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}function edge(obj,threshold=30){obj.add(new THREE.LineSegments(new THREE.EdgesGeometry(obj.geometry,threshold),line));return obj}function box(w,h,d,x,y,z,m=body,parent=root){return edge(add(new THREE.BoxGeometry(w,h,d),m,x,y,z,parent))}function ring(r,t,x,y,z,parent=root){return add(new THREE.TorusGeometry(r,t,8,80),metal,x,y,z,parent)}
 // Rounded vertical silhouette, narrow waist, with opaque geometry behind controls.
 const profile=[[0,.03],[.53,.03],[.56,.09],[.54,.22],[.49,.48],[.45,.75],[.43,.94],[.46,1.13],[.51,1.30],[.53,1.37],[0,1.37]].map(([x,y])=>new THREE.Vector2(x,y));const cabinet=add(new THREE.LatheGeometry(profile,64),body);cabinet.scale.z=.82;
 for(const y of [.09,.24,.75,1.12,1.35]){const r=y<.3?.54:y<1?.45:.54;let rail=ring(r,.007,0,y,0);rail.rotation.x=Math.PI/2;rail.scale.y=.82}
 for(let i=0;i<19;i++){const a=(i/18-.5)*2.35;const points=[];for(let j=0;j<=25;j++){const y=.24+j*.85/25;const r=.44+.09*Math.abs(y-.75);points.push(new THREE.Vector3(Math.sin(a)*r,y,Math.cos(a)*r*.82+.006))}root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x554a3d})))}
 // Tall, self-contained instrument housing. All controls share its front plane.
 const console=box(1.10,.78,.65,0,1.76,0);const plate=box(1.01,.69,.025,0,1.76,.34,black);
 const screen=box(.67,.61,.028,.17,1.76,.365,black);
 const screenCanvas=document.createElement('canvas');screenCanvas.width=640;screenCanvas.height=580;const c=screenCanvas.getContext('2d');const screenTexture=new THREE.CanvasTexture(screenCanvas);screenTexture.colorSpace=THREE.SRGBColorSpace;add(new THREE.PlaneGeometry(.64,.58),new THREE.MeshBasicMaterial({map:screenTexture}),.17,1.76,.385);
 const colors=[['黄铜','#d7aa6c'],['银','#d2d9dc'],['赤铜','#ca8269']],shapes=['圆','方','菱'],symbols=[['星芒','✶'],['月牙','☽'],['太阳','☉']];let selection=[0,0,0],mode=0;
 function draw(){
  const [color, shape, symbol] = selection;
  c.fillStyle = '#060606';
  c.fillRect(0, 0, 640, 580);
  c.strokeStyle = '#bfbfbf';
  c.lineWidth = 3;
  c.strokeRect(12, 12, 616, 556);
  c.fillStyle = '#f1efea';
  c.font = '600 70px "Microsoft YaHei", sans-serif';
  c.textAlign = 'left';
  c.fillText(colors[color][0], 36, 94);
  c.fillText(symbols[symbol][0], 36, 535);
  c.textAlign = 'right';
  c.fillText(shapes[shape], 604, 94);
  c.strokeStyle = colors[color][1];
  c.fillStyle = colors[color][1];
  c.lineWidth = 5;
  c.beginPath();
  if (shape === 0) c.arc(320, 290, 125, 0, Math.PI * 2);
  else if (shape === 1) c.rect(225, 195, 190, 190);
  else {
   c.moveTo(320, 155);
   c.lineTo(450, 290);
   c.lineTo(320, 425);
   c.lineTo(190, 290);
   c.closePath();
  }
  c.stroke();
  c.textAlign = 'center';
  c.font = '155px serif';
  c.fillText(symbols[symbol][1], 320, 343);
  c.fillStyle = '#aaa';
  c.font = '36px sans-serif';
  c.fillText(['●  ○  ○', '○  ●  ○', '○  ○  ●'][mode], 320, 540);
  screenTexture.needsUpdate = true;
 }
 draw();
 const dials=[],pointers=[];for(const y of [1.93,1.60]){const x=-.34;const dial=add(new THREE.CylinderGeometry(.085,.095,.075,48),metal,x,y,.405);dial.rotation.x=Math.PI/2;dials.push(dial);ring(.11,.006,x,y,.45);for(let i=0;i<12;i++){const a=i*Math.PI*2/12;const tick=box(.007,.018,.006,x+Math.sin(a)*.13,y+Math.cos(a)*.13,.38,metal);tick.rotation.z=-a}pointers.push({mesh:box(.01,.04,.009,x,y+.045,.45),x,y})}
 // Side-mounted hinge and front-visible grip.
 const hinge=add(new THREE.CylinderGeometry(.075,.075,.20,24),metal,.64,1.47,.10);hinge.rotation.z=Math.PI/2;const lever=new THREE.Group();lever.position.set(.75,1.47,.10);root.add(lever);box(.035,.60,.035,0,.30,0,metal,lever);const handle=add(new THREE.SphereGeometry(.065,20,16),body,0,.62,0,lever);handle.scale.set(.8,1.7,.8);lever.rotation.z=-.12;lever.rotation.x=-.35;
 box(.48,.055,.025,0,.62,.40,black);box(.52,.008,.018,0,.655,.414,metal);box(.52,.008,.018,0,.585,.414,metal);const roller=add(new THREE.CylinderGeometry(.018,.018,.38,24),metal,0,.635,.43);roller.rotation.z=Math.PI/2;let ritual=0;
 const socket=add(new THREE.CylinderGeometry(.37,.42,.12,56),metal,0,2.22,0);const glass=add(new THREE.SphereGeometry(.38,48,32),new THREE.MeshStandardMaterial({color:0x454747,roughness:.12,metalness:.2,transparent:true,opacity:.22,depthWrite:false}),0,2.66,0);const orbit1=ring(.46,.008,0,2.66,0);orbit1.rotation.x=Math.PI/2;const orbit2=ring(.46,.009,0,2.66,0);orbit2.rotation.y=.65;orbit2.rotation.z=.32;
 const card=box(.40,.018,.36,0,.625,.40,new THREE.MeshStandardMaterial({color:0x201b18}));card.visible=false;const print=add(new THREE.PlaneGeometry(.38,.344),new THREE.MeshBasicMaterial({map:screenTexture,side:THREE.DoubleSide}),0,.011,0,card);print.rotation.x=-Math.PI/2;
 const steam=[];for(const x of [-.38,.38]){const m=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});const puff=add(new THREE.SphereGeometry(.07,12,8),m,x,1.35,.26);steam.push(puff)}
 const cardCanvas=document.createElement('canvas');cardCanvas.width=640;cardCanvas.height=580;const cardTexture=new THREE.CanvasTexture(cardCanvas);cardTexture.colorSpace=THREE.SRGBColorSpace;print.material.map=cardTexture;print.material.needsUpdate=true;
 let renderVersion = 0;
 let cardKey = '';
 let cardVersion = 0;
 function prepareCard(selection) {
   const key = stages.map(stage => selection[stage.key]).join('/');
   if (cardKey === key) return;
   cardKey = key;
   const version = ++cardVersion;
   const image = new Image();
   image.onload = () => {
     if (version !== cardVersion) return;
     cardCanvas.getContext('2d').drawImage(image, 0, 0, cardCanvas.width, cardCanvas.height);
     cardTexture.needsUpdate = true;
   };
   image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderCard(selection));
 }
 let sealedSelection = null;
 let engravingStep = -1;

 function loadDrawing(svg, paint) {
   const serial = renderVersion;
   const image = new Image();
   image.onload = () => { if (serial === renderVersion) paint(image); };
   image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
 }

 function drawPanel(selection, key, progress = 1) {
   const step = engravingStep;
   loadDrawing(renderPanel(selection, key, progress), image => {
     if (step !== engravingStep) return;
     c.drawImage(image, 0, 0, screenCanvas.width, screenCanvas.height);
     screenTexture.needsUpdate = true;
   });
 }

 function drawEngraving(progress) {
   if (!sealedSelection) return;
   const step = Math.round(24 * Math.min(1, Math.max(0, (progress - .1) / .5)));
   if (step === engravingStep) return;
   engravingStep = step;
   drawPanel(sealedSelection, null, step / 24);
 }

 function sync(session) {
   if (session.phase === 'printing' || session.phase === 'complete') {
     sealedSelection = null;
     return;
   }
   renderVersion++;
   engravingStep = -1;
   sealedSelection = session.phase === 'sealing' ? session.result : null;
   const stageIndex = stages.findIndex(s => s.phase === session.phase);
   const stage = stages[stageIndex];
   const selection = session.selection;
   dust.select(selection);
   const option = stage?.options.findIndex(o => o.id === selection[stage.key]) ?? 0;
   const angles = [Math.max(0,stageIndex) * Math.PI / 2, stage ? option * Math.PI * 2 / stage.options.length : 0];
   angles.forEach((angle, index) => {
     const p = pointers[index];
     p.mesh.position.set(p.x + Math.sin(angle)*.045, p.y + Math.cos(angle)*.045, .45);
     p.mesh.rotation.z = -angle;
   });
   drawPanel(selection, stage?.key ?? null);
   prepareCard(selection);
 }
 const dust = createGlobeDust(THREE);
 const particles = dust.points;
 particles.position.y = 2.66;
 root.add(particles);
 return {group:root,dials,lever,handle,card,screenCanvas,cardCanvas,sync,
 get selection(){return selection.slice()},get mode(){return mode},
 setMode(value){mode=(value+3)%3;const p=pointers[0],a=mode*2*Math.PI/3;p.mesh.position.set(p.x+Math.sin(a)*.045,p.y+Math.cos(a)*.045,.45);p.mesh.rotation.z=-a;draw()},turn(value){selection[mode]=(selection[mode]+value+3)%3;const p=pointers[1],a=selection[mode]*2*Math.PI/3;p.mesh.position.set(p.x+Math.sin(a)*.045,p.y+Math.cos(a)*.045,.45);p.mesh.rotation.z=-a;draw()},
 setLever(value){lever.rotation.x=-.35+value*1.5},setRitual(p){ritual=p;if(p>0)drawEngraving(p);const focus=p>0&&p<.42?1-.7*Math.sin(Math.PI*p/.42):1;particles.scale.setScalar(focus);particles.material.opacity=p>0&&p<.30?Math.min(1,.8+Math.sin(Math.PI*p/.30)*.2):.8;for(const puff of steam){puff.material.opacity=p>.35&&p<.65?.2:0;puff.position.y=1.35+Math.max(0,p-.35)*.5}root.position.x=p>.3&&p<.46?Math.sin(p*180)*.008:0},setCard(value) {
   const t = Math.min(1, Math.max(0, value));
   // The paper's leading edge starts flush with the slot. Ease into both stops.
   const feed = THREE.MathUtils.smoothstep(t, 0, .84);
   // Let the paper clear the slot before tipping the printed side towards the viewer.
   const lift = THREE.MathUtils.smoothstep(t, .64, 1);
   card.position.z = .22 + feed * .44;
   card.position.y = .625 + lift * .48;
   card.rotation.x = .77 * lift;
   card.visible = t > 0;
 },
 update(dt){const speed=ritual>0&&ritual<.5?3:1;orbit1.rotation.z+=dt*.28*speed;orbit2.rotation.y+=dt*.19*speed;dust.update(dt,speed);if(ritual>.42&&ritual<.9)roller.rotation.x+=dt*12},dispose(){renderVersion++;cardVersion++;root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});screenTexture.dispose();cardTexture.dispose()}};
}
