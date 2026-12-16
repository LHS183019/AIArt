export function createAtelierAudio() {
 let ctx=null, muted=false;const active=new Set();
 function unlock(){if(muted)return;try{if(!ctx||ctx.state==='closed')ctx=new AudioContext();if(ctx.state==='suspended')void ctx.resume()}catch{}}
 function tone(start,duration,freq,endFreq,level,type='sine') {if(!ctx)return;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(endFreq,start+duration);gain.gain.setValueAtTime(level,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(gain);gain.connect(ctx.destination);active.add(osc);osc.onended=()=>{active.delete(osc);osc.disconnect();gain.disconnect()};osc.start(start);osc.stop(start+duration)}
 function stop(){for(const osc of active){try{osc.stop()}catch{}}active.clear()}
 function play(){unlock();if(!ctx||muted||ctx.state==='closed')return;const t=ctx.currentTime+.015;tone(t,.16,440,95,.22,'triangle');tone(t+.035,.11,1500,370,.08,'square');for(let i=0;i<7;i++)tone(t+1.42+i*.12,.055,360+i*35,120,.07,'triangle');tone(t+2.35,.1,250,75,.1,'triangle')}
 let lastTick = -1;
 function feedback(event) {
   if (!ctx || muted || ctx.state === 'closed') return;
   const t = ctx.currentTime;
   if (event === 'ready') {
     tone(t, .42, 880, 879, .04);
     tone(t + .06, .45, 1320, 1318, .018);
   } else if (event === 'latch') {
     tone(t, .075, 225, 65, .09, 'triangle');
     tone(t + .018, .055, 690, 180, .03, 'triangle');
   } else if (t - lastTick > .045) {
     lastTick = t;
     tone(t, .045, event === 'stage' ? 740 : 1050, 180, .043, 'triangle');
   }
 }
 return {unlock,play,feedback,toggleMute(){muted=!muted;if(muted)stop();else unlock();return muted},pause(){stop();if(ctx&&ctx.state==='running')void ctx.suspend()},dispose(){stop();const old=ctx;ctx=null;if(old&&old.state!=='closed')void old.close()}};
}
