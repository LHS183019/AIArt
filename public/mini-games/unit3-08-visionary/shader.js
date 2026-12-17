export const composite = `
uniform sampler2D people;
uniform sampler2D runes;
uniform vec2 size, center, feet;
uniform float time,age,lens,soften,origin,stress,rupture;
varying vec2 vUv;

float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
}
float noise(vec2 x) {
 vec2 i=floor(x), f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float ink(vec2 uv){return texture2D(people,uv).a*(1.-smoothstep(.474,.5,max(abs(uv.x-.5),abs(uv.y-.5))));}
float edge(float d,float k){return k/(k+abs(d));}
vec3 space(vec2 dir){
 // Unfold the mirrors into copies of the same 8 m bay.
 float ground=2.1/max(.0001,abs(dir.y));
 float wall=(4.-sign(dir.x)*origin)/max(.0001,abs(dir.x));
 float farZ=min(wall,ground);
 vec2 hit=dir*farZ+vec2(origin,0.);
 bool floorHit=ground<wall&&dir.y<0.;
 vec2 slab=vec2(ground<wall?hit.x:hit.y,farZ);
 float depth=min(1.,farZ*.044);
 float fleck=noise(slab*vec2(32.,5.))*.5+noise(slab*vec2(7.,1.))*.5;
 float smok=noise(slab*.63+time*.021);
 vec3 beam=vec3(.55,.62,.68);
 vec3 blood=vec3(1.,.093,.046);
 vec3 base=vec3(.012,.014,.02)+beam*(.012+.031*smok+.017*fleck);
 float rd=length(dir+vec2(.0,-.006));
 float ember=.73+.12*sin(time*1.27);
 float tile=abs(fract((farZ-2.9)*.5+.5)-.5);
 float seam=abs(fract(slab.x*.5+.5)-.5);
 float corner=abs(abs(hit.x)*.25-abs(hit.y)/2.1);
 float wear=.8+.2*fleck;
 float line=0., spill=0.;
 for(int i=0;i<18;i++){
   float z=10.9+float(i)*8.;
   float k=1./z;
   vec2 e=vec2(4.,2.1)*k;
   vec2 offset=dir;
   offset.x+=origin*k;
   float rect=max(abs(offset.x)-e.x,abs(offset.y)-e.y);
   float fade=exp(-float(i)*.154);
   float width=.00105/lens;
   float rim=edge(rect,width);
   float inner=edge(rect+min(.006, .037*k),.00052);
   line+=fade*(rim*rim*.95+inner*inner*.25);
   spill+=fade*edge(rect,.006)*.087;
 }
 base*=.84+.26*depth;
 base+=beam*(line+spill)*wear*(.62+.1*smok);
 base+=beam*edge(corner,.006)*.29;
 if(ground<wall){
   float strip=edge(abs(hit.x)-3.66,.045);
   base+=beam*(.084+.062*fleck)*strip;
   if(floorHit){
     vec2 fl=vec2(dir.x+.003*sin(farZ*2.),dir.y);
     float reflection=exp(-abs(fl.x)*(19.+26.*fleck))*(.68+.32*smok);
     base+=blood*reflection*(.075+.42*fleck*fleck)*(.62+depth*.7)*ember;
     base+=beam*.056*(.3+fleck)*exp(-abs(abs(fl.x)-.355)*13.);
     base*=1.-.47*edge(tile,.009)-.21*edge(seam,.007);
     base+=beam*.16*edge(tile-.012,.008)*fleck;
     base+=beam*.024*noise(slab*vec2(2.,80.));
     vec2 delta=vec2(hit.x-feet.x,farZ-6.9+feet.y);
     base*=1.-.87*exp(-dot(delta,delta*vec2(4.,1.8)));
   }else{
     base*=.76;
     base+=beam*.14*edge(tile,.008)*strip;
   }
 }else{
   base+=beam*.054*edge(tile,.017);
   base+=beam*.022*noise(slab*vec2(.7,64.));
   base+=blood*.035*edge(hit.y,.38)*fleck;
 }
 // A single red vanishing point, surrounded by haze and a dim floor reflection.
 base+=blood*(.56*exp(-rd*43.)+.21*exp(-rd*9.)+1.3*exp(-rd*190.))*ember;
 base+=vec3(1.,.45,.27)*exp(-rd*300.);
 base+=blood*.16*exp(-abs(dir.y-.006)*640.-abs(dir.x)*24.);
 return base;
}
void main(){
 vec2 uv=vUv;
 float aspect=size.x/size.y;
 vec2 ratio=vec2(aspect,1.);
 vec2 p=(uv-center)*ratio/lens;
 float damage=smoothstep(30.,88.,age);
 // Let the image slip before it tears. No instantaneous ghost layer at 45 s.
 float split=smoothstep(45.,119.,age);
 float melt=smoothstep(45.,82.,age);
 float fracture=smoothstep(68.,118.,age);
 float shock=rupture*smoothstep(48.,104.,age);
 float dark=smoothstep(142.,180.,age);
 float pulse=pow(.5+.5*sin(time*1.79+.9*sin(time*.67)),8.);
 float strength=mix(1.,.12,soften);
 float fright=(.24+damage*.76)*(.14+.86*pulse)+.33*stress;
 float shake=(noise(vec2(time*12.,5.))-0.5)*fright*.015*strength;
 float tear=noise(vec2(uv.y*33.,time*1.6))-.5;
 float skew=.023*fright*strength*sin(uv.y*13.+time*2.5);
 vec2 warp=vec2(shake+skew+tear*split*.025*strength,shake*.32);
 warp+=p.yx*strength*damage*.032*sin(13.*length(p)-1.27*time);
 // Collapse the vanishing point and twist the whole unfolded room in depth.
 float late=smoothstep(70.,183.,age);
 float force=strength*(late+.42*shock);
 float r=length(p);
 float theta=force*(.47*sin(10.*r-time*.83)+.29*cos(time*.59+3.*p.y));
 mat2 spin=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
 vec2 bent=spin*p;
 float pinch=.19*force*sin(14.*r-time*1.34);
 warp+=bent*(1.+pinch)-p;
 warp+=force*vec2(.047*sin(8.*p.y+time*.87),.041*cos(6.*p.x-time*.67));
 warp+=strength*shock*vec2(tear*.052,.014*sin(19.*p.x+time*4.));
 vec2 ray=p+warp;
 vec3 color=space(ray);
 float dust=hash(gl_FragCoord.xy);
 float grain=(dust-.5)*.033+strength*shock*.102*(hash(gl_FragCoord.xy+floor(time*15.))-.5);
 vec2 a=uv+warp*lens/ratio;
 vec2 src=a;
 float ghost=0.;
 // Adjacent vertical threads sag at different rates, then divide into cells.
 float strand=noise(vec2(a.x*54.+1.3*sin(a.y*5.+time*.4),time*.23));
 float flow=(.12+strand*strand)*melt*strength;
 src.y+=flow*(.092+.021*sin(a.y*14.+time*.78));
 src.x+=.014*flow*sin(17.*a.y+time*.65);
 if(fracture>0.) {
   // Break the delayed contours into increasingly small, displaced copies.
   for(int i=0;i<4;i++){
     float s=exp2(float(i));
     vec2 cell=floor(a*vec2(8.,24.)*s);
     float q=noise(cell+vec2(time*.36,3.5))-.5;
     vec2 off=vec2(q,.14*sin(cell.x))*fracture*.19/s*strength;
     src+=off*.54;
     ghost+=ink(a-off)*(1.-float(i)*.17)*fracture;
   }
 }
 if(dark>0.) {
   src+=dark*strength*vec2(.052,.067)*(vec2(noise(a*13.+time*.33),noise(a*24.-time*.48))-.5);
 }
 vec4 actor=texture2D(people,src);
 actor*=1.-smoothstep(.474,.5,max(abs(src.x-.5),abs(src.y-.5)));
 vec3 figure=actor.rgb;
 if(age>=30.){
   vec2 script=vec2(a.x*aspect,a.y)*vec2(2.4,1.8)+vec2(.01*time,-time*.039);
   float glyph=texture2D(runes,fract(script)).r*smoothstep(30.,36.,age);
   figure+=vec3(1.,.16,.095)*glyph*actor.a*(.52+.21*sin(time*2.))*(1.-dark);
 }
 vec3 shade=vec3(.006,.001,.002)*actor.a;
 color*=1.-.49*dark;
 if(dark>0.){
    float fold=noise(uv*vec2(15.,9.)+time*.25);
    vec2 offset=vec2(.032*fold,.024-.052*fold);
    float soot=ink(src+offset)+ink(src-offset);
    color*=1.-.39*soot*dark;
 }
 figure=mix(figure,shade,dark);
 color=color*(1.-actor.a)+figure;
 color+=vec3(.16,.027,.021)*ghost*split*(1.-dark)*.54;
 float fog=noise(ray*vec2(6.,5.)+vec2(time*.044,-time*.024));
 color+=vec3(.061,.071,.082)*fog*fog*(.63+.37*damage);
 color+=vec3(.12,.008,.003)*fright*damage;
 color*=1.-.63*smoothstep(.23,.94,length(p*vec2(.84,1.)));
 color+=grain+sin(gl_FragCoord.y*2.1)*.004;
 gl_FragColor=vec4(color,1.);
}
`;
export const vertex = `
varying vec3 vN,vEye,vWorld;
varying vec2 vSurface;
varying float vShade;
attribute float shade;
void main(){
 vec4 world=instanceMatrix*vec4(position,1.);
 vWorld=world.xyz;
 vN=normalize(mat3(instanceMatrix)*normal);
 vEye=cameraPosition-world.xyz;
 vSurface=uv;
 vShade=shade;
 gl_Position=projectionMatrix*viewMatrix*world;
}
`;
export const fragment = `
varying vec3 vN,vEye,vWorld;
varying vec2 vSurface;
varying float vShade;
uniform float face;
void main(){
 vec3 n=normalize(vN), v=normalize(vEye);
 float fres=pow(1.-abs(dot(n,v)),2.4);
 float cold=max(dot(n,normalize(vec3(-.8,.66,-.46))),0.);
 float red=max(dot(n,normalize(vec3(.57,.34,-.77))),0.);
 float under=step(vWorld.y,0.);
 float spec=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.8,.65,-.22)))),18.);
 vec3 ink=vec3(.013,.013,.018)+vec3(.31,.35,.39)*(cold*.39+fres*.7+spec*.85)
    +vec3(.62,.052,.024)*(red*.43+fres*.72*red);
 ink*=.83+.17*sin(86.*vSurface.x+vSurface.y*1.9);
 ink+=face*vec3(.10,.095,.086)*(.18+max(0.,n.y)*.7);
 float fade=clamp(.6+vWorld.z*.023,.28,1.);
 ink*=1.+face*.55;
 ink=mix(vec3(.045,.039,.044),ink,fade+.2);
 float alpha=vShade*mix(1.,.52*exp(vWorld.y*1.55),under);
 gl_FragColor=vec4(ink*alpha,alpha);
}
`;
