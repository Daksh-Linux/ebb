// The local offline synthesizer used to generate the three included tracks.
// To re-render a track in a browser, call renderTrack(0), (1) or (2) for a WAV blob.
'use strict';
// Original, locally rendered instrumental arrangements. Rendered locally.
const songs=[
  {name:'Low Tide',bpm:76,root:[38,33,35,31,38,33,35,31],
    chords:[[54,57,61,64],[52,57,59,61],[50,54,57,61],[50,54,57,59]],
    hook:[76,73,69,66,64,69,73,71,69,66,64,61,66,69,71,73]},
  {name:'Glass Harbor',bpm:92,root:[33,36,31,38,33,36,31,38],
    chords:[[48,55,59,64],[52,55,59,62],[50,55,57,59],[50,54,57,64]],
    hook:[72,76,79,76,71,67,64,62,67,69,71,74,76,74,69,66]},
  {name:'After Hours',bpm:64,root:[29,33,36,31,29,33,36,31],
    chords:[[48,52,55,57],[48,52,55,59],[48,52,55,62],[47,50,55,57]],
    hook:[69,72,76,79,76,74,72,71,67,64,62,60,64,67,71,74]}
];
songs.forEach(s=>s.duration=64*60/s.bpm+5);
async function renderTrack(index) {
  const song=songs[index],step=60/song.bpm,rate=32000;
  const off=new OfflineAudioContext(2,Math.ceil(song.duration*rate),rate);
  const master=off.createGain(),delay=off.createDelay(2),echo=off.createGain(),feedback=off.createGain();
  const compressor=off.createDynamicsCompressor();
  compressor.threshold.value=-16;compressor.ratio.value=3;compressor.attack.value=.005;
  master.connect(compressor);compressor.connect(off.destination);
  master.gain.setValueAtTime(.92,0);master.gain.setValueAtTime(.92,song.duration-6);
  master.gain.linearRampToValueAtTime(0,song.duration-.1);
  delay.delayTime.value=step*.75;feedback.gain.value=.34;echo.gain.value=.22;
  delay.connect(feedback);feedback.connect(delay);delay.connect(echo);echo.connect(master);
  let seed=407;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const noise=off.createBuffer(1,rate,rate);
  let samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
  function tone(midi,t,life,amp,attack,pan=0,wet=true,kind='sine',detune=0) {
    const o=off.createOscillator(),g=off.createGain(),p=off.createStereoPanner();
    o.frequency.value=440*2**((midi-69)/12);
    o.type=kind;o.detune.value=detune;
    p.pan.value=pan;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(amp,t+attack);
    g.gain.exponentialRampToValueAtTime(.00004,t+life);
    o.connect(g);g.connect(p);p.connect(master);if(wet)p.connect(delay);
    o.start(t);o.stop(t+life+.01);
  }
  function piano(n,t,v,p){
    tone(n,t,3.7,v,.009,p);tone(n+12,t,1.8,v*.31,.011,p,true,'sine',2);
    tone(n+19,t,.65,v*.09,.004,p);tone(n+24,t,.26,v*.14,.002,p);
  }
  function drum(t,v){
    const o=off.createOscillator(),g=off.createGain();
    o.frequency.setValueAtTime(124,t);o.frequency.exponentialRampToValueAtTime(47,t+.11);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);
    g.gain.exponentialRampToValueAtTime(.0001,t+.55);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+.6);
  }
  function brush(t,v,hz,len){
    let source=off.createBufferSource(),filter=off.createBiquadFilter(),g=off.createGain();
    source.buffer=noise;filter.type='highpass';filter.frequency.value=hz;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.00001,t+len);
    source.connect(filter);filter.connect(g);g.connect(master);
    source.start(t,random()*.35);source.stop(t+len);
  }
  for(let b=0;b<16;b++){
    const base=step*4*b+.04, chord=song.chords[b%4],root=song.root[b%8];
    for(let n=0;n<4;n++){
      const k=chord[n],pan=(n-1.5)*.28;
      piano(k,base+n*.025,.066,pan);
      tone(k,base,step*10,.032,step*.85,pan,false,'sine',-5);
      tone(k,base,step*9,.023,step*1.15,-pan,false,'sine',5);
    }
    tone(root,base,step*5,.19,.05,0,false);
    tone(root+12,base,step*4,.05,.025,0,false,'triangle');
    if(b!==15)tone(root+7,base+step*2.5,step*2,.085,.03,0,false);
    const beats=index===1?[.5,1.25,2,2.75,3.5]:index===2?[.75,2,3.5]:[.5,1.5,2.25,3.5];
    beats.forEach((pos,i)=>{
      if((b+i)%5===4 || (b===15&&i>0))return;
      const k=song.hook[(b*4+i+(b>=8?2:0))%16];
      piano(k,base+pos*step,.085+random()*.026,random()*.7-.35);
    });
    if(b>1&&b<15&&b!==8&&index!==2){
      drum(base,.25);drum(base+step*(index===1?2:2.5),.18);
      if(index===1)drum(base+step*3.5,.11);
      for(let n=0;n<8;n++){
        const t=base+step*n*.5+(n%2?.016:0);
        brush(t,n%2?.031:.016,7200,.105);
        if(n===2||n===6){brush(t,.06,1700,.26);tone(52,t,.17,.055,.002,0,false)}
      }
    }
  }
  const buffer=await off.startRendering();
  // Encode a short PCM WAV so original tracks and imported files use the same transport.
  let l=buffer.getChannelData(0),r=buffer.getChannelData(1),size=l.length*4;
  const data=new ArrayBuffer(44+size),w=new DataView(data);
  const str=(pos,s)=>[...s].forEach((a,i)=>w.setUint8(pos+i,a.charCodeAt(0)));
  const u16=(pos,n)=>w.setUint16(pos,n,true),u32=(pos,n)=>w.setUint32(pos,n,true);
  str(0,'RIFF');u32(4,36+size);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,2);
  u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);str(36,'data');u32(40,size);
  for(let i=0;i<l.length;i++){
    w.setInt16(44+i*4,Math.tanh(l[i]*1.65)*32000,true);
    w.setInt16(46+i*4,Math.tanh(r[i]*1.65)*32000,true);
  }
  return new Blob([data],{type:'audio/wav'});
}

