let signalFrame=0;
window.ebbDraw=()=>{
  if(!document.hidden&&!signalFrame)signalFrame=requestAnimationFrame(drawSignal);
};
function signalColors(){
  return {sunset:['#a0d5ff','#eedbff','#ffb583'],aurora:['#66f4cb','#99cbff','#ce9cff'],
    ice:['#6cafff','#c1f4ff','#fafcff'],accent:[prefs.accent,'#ffffff',prefs.accent]}[prefs.waveColor];
}
function drawSignal(){
  signalFrame=0;
  if(document.hidden)return;
  const sample=panel==='settings'&&$('musicSample')&&!$('musicPage').hidden;
  if(sample)paintSignal($('musicSample'),false);
  if(player==='mini'&&prefs.miniWave)paintSignal($('signal'),true);
  if(player==='expanded')paintSignal($('spectrum'),false);
}
function paintSignal(canvas,small){
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  
  g.clearRect(0,0,w,h);
  const ramp=g.createLinearGradient(0,0,w,0);
  signalColors().forEach((color,i)=>ramp.addColorStop(i/2,color));
  g.fillStyle=ramp;g.strokeStyle=ramp;g.lineCap='round';
  if(!small && visStyle){
    let peak=1;
    for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]-128));
    const gain=Math.min(8,(h*.40)/peak);
    
    for(let j=0;j<4;j++){
      g.beginPath();
      for(let i=0;i<w;i+=2){
        let n=playing?(samples[i*3+j*35]-128)*gain:Math.sin(i*.022+j*.8)*28;
        let y=h/2+n*Math.sin(i/w*Math.PI);
        if(i===0)g.moveTo(i,y);else g.lineTo(i,y);
      }
      g.globalAlpha=1-j*.24;g.lineWidth=3;g.stroke();
    }
    g.globalAlpha=1;
  }else{
    const count=small?20:68,step=w/count;
    for(let i=0;i<count;i++){
      let from=Math.floor(3*2**(i/count*7.6)),to=Math.max(from+1,Math.ceil(3*2**((i+1)/count*7.6)));
      let peak=0;
      for(let k=from;k<to;k++)peak=Math.max(peak,bins[k]);
      const idle=.12+.62*Math.pow(.5+.27*Math.sin(i*2.4)+.19*Math.sin(i*.74+1.3),1.2);
      const energy=playing?Math.min(.95,.04+Math.pow(peak/255,1.9)*.91):idle;
      let length=Math.max(4,energy*h*.92);
      g.beginPath();g.roundRect(i*step+1.4,(h-length)/2,step-3,length,4);g.fill();
    }
  }
}
window.ebbDraw();
