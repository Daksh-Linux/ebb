'use strict';
// Only one window plays the library. The owning panel stays alive while hidden.
window.ebbTogglePlayback=()=>send('play');
request('audioReady').then(toggle=>{if(toggle)window.ebbTogglePlayback()});
navigator.locks.request('ebb-audio-owner',async()=>{
const channel=new BroadcastChannel('ebb-audio');
'use strict';
const audio=new Audio(), state=lastState();
let generation=0,blob='',ctx,analyser,subscribed=0,timer,lastSync=0;
const bins=new Uint8Array(2048),samples=new Uint8Array(4096);
const current=()=>state.queue[state.index];
function publish(save=true){
  if(save)localStorage.setItem('audio',JSON.stringify({...state,playing:false}));
  channel.postMessage({state});
}
function setVolume(){audio.volume=state.volume/100;audio.muted=state.muted}
setVolume();
function draw(){
  if(!analyser||!state.playing||performance.now()>subscribed){
    clearInterval(timer);timer=0;return;
  }
  analyser.getByteFrequencyData(bins);analyser.getByteTimeDomainData(samples);
  channel.postMessage({bins,samples});
}
function listen(){
  subscribed=performance.now()+2600;
  if(state.playing&&!timer)timer=setInterval(draw,speed.mode==='eco'?80:36);
}
window.addEventListener('ebbspeed',()=>{
  if(timer){clearInterval(timer);timer=0;listen()}
});
channel.onmessage=({data})=>{
  if(data?.command)command(data.command,data.value).catch(e=>channel.postMessage({error:e.message}));
  if(data==='sync')publish(false);
  if(data==='subscribe')listen();
};
function stop(){
  generation++;audio.pause();state.playing=false;
  clearInterval(timer);timer=0;
  ctx?.suspend().catch(()=>{});
  navigator.mediaSession.playbackState='paused';publish();
}
function reset(){
  generation++;audio.pause();state.playing=false;
  audio.removeAttribute('src');audio.load();state.seconds=0;
  if(blob)URL.revokeObjectURL(blob);blob='';
}
async function play(){
  const token=++generation;
  const track=current();
  try{
    if(!ctx){
      ctx=new AudioContext();analyser=ctx.createAnalyser();
      analyser.fftSize=4096;analyser.smoothingTimeConstant=.8;
      ctx.createMediaElementSource(audio).connect(analyser);analyser.connect(ctx.destination);
    }
    await ctx.resume();
    if(token!==generation)return;
    if(!audio.getAttribute('src')){
      if(track.id){
        const file=await library('get',track.id);
        if(token!==generation)return;
        if(!file)throw new Error('File missing');
        blob=URL.createObjectURL(file);
      }
      if(track.src){
        // Chromium's internal URL scheme supports local XHR resources.
        const bytes=await new Promise((resolve,reject)=>{
          const xhr=new XMLHttpRequest();
          xhr.open('GET',track.src);xhr.responseType='arraybuffer';
          xhr.onload=()=>xhr.status===200?resolve(xhr.response):reject(Error('Track unavailable'));
          xhr.onerror=()=>reject(Error('Track unavailable'));
          xhr.send();
        });
        if(token!==generation)return;
        blob=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
      }
      audio.src=blob;
      if(state.seconds>0)audio.currentTime=state.seconds;
    }
    await audio.play();
    if(token!==generation)return;
    state.playing=true;
    navigator.mediaSession.metadata=new MediaMetadata({title:track.name,artist:track.id?'Local music':'ebb',artwork:[{src:'ebb128.png',sizes:'128x128',type:'image/png'}]});
    navigator.mediaSession.playbackState='playing';publish();
  }catch(e){
    if(token!==generation)return;
    reset();ctx?.suspend().catch(()=>{});publish();channel.postMessage({error:'Could not play this track. Try MP3, WAV, Ogg or FLAC.'});
  }
}
function select(i){
  reset();state.index=(i+state.queue.length)%state.queue.length;publish();return play();
}
async function command(action,value){
  switch(action){
    case 'play':if(state.playing)stop();else await play();return;
    case 'skip':return select(state.index+1);
    case 'previous':return select(state.index-1);
    case 'choose':if(state.queue[value])return select(value);break;
    case 'seek':{
      const target=(current().duration||0)*value/1000;
      if(audio.getAttribute('src'))audio.currentTime=target;
      state.seconds=target;break;
    }
    case 'repeat':state.loop=!state.loop;break;
    case 'silence':if(!state.volume){state.volume=52;state.muted=false}else state.muted=!state.muted;setVolume();break;
    case 'volume':state.muted=false;state.volume=value;setVolume();break;
    case 'append':{
      const at=state.queue.length;state.queue.push(...value);return select(at);
    }
    case 'remove':{
      const i=state.queue.findIndex(t=>t.id===value);
      if(i<0)return;
      const next=i===state.index && state.playing;
      if(i===state.index)reset();
      state.queue.splice(i,1);
      if(state.index>i)state.index--;
      state.index%=state.queue.length;
      publish();await library('delete',value);
      if(next)return play();break;
    }
  }
  publish();
}
audio.onloadedmetadata=()=>{
  if(Number.isFinite(audio.duration)){current().duration=audio.duration;publish()}
};
audio.ontimeupdate=()=>{
  if(!state.playing||!Number.isFinite(audio.duration))return;
  state.seconds=audio.currentTime;
  const now=performance.now();
  if(now-lastSync>3000){publish();lastSync=now}
  else if(now<subscribed)channel.postMessage({seconds:state.seconds});
};
audio.onended=()=>select(state.loop?state.index:state.index+1);
for(const [key,fn] of Object.entries({play,pause:stop,previoustrack:()=>select(state.index-1),nexttrack:()=>select(state.index+1)})){
  navigator.mediaSession.setActionHandler(key,fn);
}

publish(false);
await new Promise(()=>{});
});
