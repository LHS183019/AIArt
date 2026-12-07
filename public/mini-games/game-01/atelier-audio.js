export function createAtelierAudio() {
 let ctx=null, stopped=false, muted=false;const active=new Set();
 function unlock(){if(stopped||muted)return;try{ctx??=new AudioContext();if(ctx.state==='suspended')void ctx.resume()}catch{}}
 function tone(start,duration,freq,endFreq,level,type='sine') {if(!ctx)return;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(endFreq,start+duration);gain.gain.setValueAtTime(level,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(gain);gain.connect(ctx.destination);active.add(osc);osc.onended=()=>{active.delete(osc);osc.disconnect();gain.disconnect()};osc.start(start);osc.stop(start+duration)}
 function stop(){for(const osc of active){try{osc.stop()}catch{}}active.clear()}
 function play(){unlock();if(!ctx||muted||ctx.state==='closed')return;const t=ctx.currentTime+.015;tone(t,.11,440,95,.13,'triangle');tone(t+.035,.08,1500,370,.045,'square');for(let i=0;i<7;i++)tone(t+1.42+i*.12,.045,360+i*35,120,.026,'triangle');tone(t+2.35,.08,250,75,.055,'triangle')}
 return {unlock,play,toggleMute(){muted=!muted;if(muted)stop();else unlock();return muted},pause(){stop();if(ctx&&ctx.state==='running')void ctx.suspend()},dispose(){stopped=true;stop();if(ctx&&ctx.state!=='closed')void ctx.close()}};
}
