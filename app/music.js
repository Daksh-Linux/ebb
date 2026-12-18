'use strict';
let visStyle=Number(prefs.visual==='wave'),playing=false,latest=lastState(),stamp='';
let bins=new Uint8Array(2048),samples=new Uint8Array(4096);
const fmt=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'Local';
function progress(e){e.style.setProperty('--progress',100*(e.value-e.min)/(e.max-e.min)+'%')}
for(const r of all('input[type=range]')){progress(r);r.addEventListener('input',()=>progress(r))}
// The audio owner lives in an on-demand WebView. Keep the first commands
// until the owner answers sync or publishes its initial state.
let playerRequested=side,ownerReady=false,subscribeTimer;
const pendingAudio=[];
function send(action,value){
  const message={command:action,value};
  if(playerRequested&&ownerReady){channel.postMessage(message);return}
  pendingAudio.push(message);
  if(pendingAudio.length!==1)return;
  if(side){channel.postMessage('sync');return}
  request('ensurePlayer').then(()=>{
    playerRequested=true;
    channel.postMessage('sync');
  }).catch(()=>{pendingAudio.length=0;note('Could not start the player.')});
}
function musicAction(action){
  if(action==='visual'){savePreferences({visual:visStyle?'bars':'wave'});return}
  if(action==='add'){$('files').click();return}
  send(action);
}
function updateTime(seconds){
  if($('seek').matches(':active'))return;
  $('seek').value=1000*seconds/(latest.queue[latest.index].duration||1);
  $('elapsed').textContent=fmt(seconds);progress($('seek'));
}
function queue(state){
  const signature=JSON.stringify([state.queue,state.index]);
  if(signature===stamp)return;
  stamp=signature;
  const list=$('queue');list.replaceChildren();
  state.queue.forEach((track,index)=>{
    const item=document.createElement('div');item.className='item';
    const b=button('',track.id?'music':'wave',track.name);
    b.classList.toggle('active',index===state.index);
    const name=document.createElement('span');name.textContent=track.name;name.className='clip';
    const length=document.createElement('small');length.textContent=fmt(track.duration);
    b.append(name,length);b.onclick=()=>send('choose',index);item.append(b);
    if(track.id){
      const remove=button('','x','Remove '+track.name+' from ebb');remove.className='remove';
      remove.onclick=()=>send('remove',track.id);item.append(remove);
    }
    list.append(item);
  });
}
function render(state){
  latest=state;playing=state.playing;
  const track=state.queue[state.index];
  for(const label of all('.track')){label.textContent=track.name;label.title=track.name}
  for(const b of all('.play'))setIcon(b,playing?'pause':'play',(playing?'Pause':'Play')+' · Ctrl Shift Space');
  $('duration').textContent=fmt(track.duration);
  if(!$('volume').matches(':active'))$('volume').value=state.muted?0:state.volume;
  progress($('volume'));updateTime(state.seconds);
  setIcon($('volumeIcon'),state.muted||!state.volume?'mute':'volume',state.muted?'Unmute music':'Mute music');
  $('repeat').classList.toggle('active',state.loop);
  $('repeat').setAttribute('aria-pressed',String(state.loop));queue(state);
  window.ebbRefreshMusic();
}
$('seek').oninput=()=>{$('elapsed').textContent=fmt($('seek').value/1000*(latest.queue[latest.index].duration||0))};
$('seek').onchange=()=>send('seek',+$('seek').value);
$('volume').oninput=()=>send('volume',+$('volume').value);
$('files').onchange=async e=>{
  const files=Array.from(e.target.files);e.target.value='';
  const tracks=[];
  for(const file of files){
    const id=crypto.randomUUID();
    try{
      await library('put',id,file);
      tracks.push({id,name:file.name.replace(/\.[^.]+$/,'')||file.name});
    }catch{note('Could not save this audio file in the local profile.');break}
  }
  if(tracks.length)send('append',tracks);
};
channel.onmessage=({data})=>{
  if(data.bins&&!document.hidden){bins=data.bins;samples=data.samples;window.ebbDraw?.()}
  if(data.state){
    ownerReady=true;
    if(playerRequested)for(const msg of pendingAudio.splice(0))channel.postMessage(msg);
    if(document.hidden){latest=data.state;playing=latest.playing}
    else render(data.state);
  }
  if(data.seconds!=null&&!document.hidden&&player==='expanded')updateTime(data.seconds);
  if(data.error)note(data.error);
};
function subscribe(){
  clearTimeout(subscribeTimer);
  if(document.hidden||!playing)return;
  const preview=panel==='settings'&&$('musicPage')&&!$('musicPage').hidden;
  if(player!=='expanded'&&!(player==='mini'&&prefs.miniWave)&&!preview)return;
  channel.postMessage('subscribe');
  subscribeTimer=setTimeout(subscribe,1200);
}
window.ebbRefreshMusic=()=>{subscribe();window.ebbDraw?.()};
function sync(){
  if(document.hidden){clearTimeout(subscribeTimer);return}
  render(latest);
  channel.postMessage('sync');
}
document.addEventListener('visibilitychange',sync);
window.addEventListener('ebbsettings',()=>{visStyle=Number(prefs.visual==='wave');window.ebbRefreshMusic()});
render(latest);channel.postMessage('sync');
