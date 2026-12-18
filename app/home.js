let clockTimer,skyTimer;
function clock() {
  clearTimeout(clockTimer);
  if(document.hidden||!prefs.showClock)return;
  let now=new Date();
  clockTimer=setTimeout(clock,60015-now.getTime()%60000);
  let minute=now.toDateString()+now.getHours()+'-'+now.getMinutes()+'-'+prefs.military;
  if(clockMinute===minute)return;
  clockMinute=minute;
  let hour=now.getHours();
  $('time').textContent=(prefs.military?String(hour).padStart(2,'0'):hour%12||12)+':'+String(now.getMinutes()).padStart(2,'0');
  $('period').textContent=prefs.military?'':hour>=12?'PM':'AM';
  $('date').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
}
const stars=Array.from({length:100},()=>[Math.random(),Math.random(),Math.random()*5,Math.random()*.95+.3]);
const sparkle=$('sparkles'), pen=sparkle.getContext('2d');
function paintSky(until=performance.now()+1250) {
  clearTimeout(skyTimer);
  if(document.hidden||!prefs.motion||skyEdited||speed.mode==='eco'){
    if(sparkle.width)sparkle.width=sparkle.height=0;
    return;
  }
  const ms=performance.now();
  const W=Math.min(1280,innerWidth),H=Math.ceil(innerHeight*.36*W/Math.max(innerWidth,1));
  if(sparkle.width!==W||sparkle.height!==H){sparkle.width=W;sparkle.height=H;}
  pen.clearRect(0,0,W,H);
  for(const [x,y,offset,size] of stars){
    const a=Math.sin(ms*.0007*(1+size)+offset)*.5+.5;
    pen.fillStyle='rgba(255,247,226,'+(a*a*.95)+')';
    pen.beginPath();pen.arc(x*W,y*H,size,0,Math.PI*2);pen.fill();
  }
  skyTimer=ms<until?setTimeout(()=>paintSky(until),125):0;
}
document.addEventListener('visibilitychange',()=>{clock();paintSky()});
window.addEventListener('ebbspeed',()=>paintSky());
window.addEventListener('resize',()=>paintSky());
document.addEventListener('pointerdown',()=>{if(!skyTimer)paintSky()},{passive:true});
function settings() {
  $('timebox').hidden=!prefs.showClock;
  $('date').hidden=!prefs.showDate;
  $('search').hidden=!prefs.showSearch;
  $('sky').style.filter=prefs.light===100&&!prefs.blur?'none':'brightness('+prefs.light+'%) blur('+prefs.blur+'px)';
  $('sky').style.inset=(-2*prefs.blur)+'px';
  clock();paintSky();
}
function applyWall(source) {
  const photo=typeof source==='string'&&/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(source);
  skyEdited=photo&&prefs.background==='photo';
  document.documentElement.style.setProperty('--photo',photo?'url("'+source+'")':'var(--sunset)');
  document.documentElement.classList.toggle('hasPhoto',photo);
}
applyWall(get('wall',null));
settings();
function readyForTyping(){
  if(document.hidden||panel||location.hash)return;
  if(document.activeElement===document.body&&prefs.showSearch)
    $('query').focus({preventScroll:true});
  if(!document.hasFocus())request('homeReady').catch(reportIssue);
}
document.addEventListener('DOMContentLoaded',readyForTyping,{once:true});
document.addEventListener('visibilitychange',readyForTyping);
// If the user clicked the wallpaper or a tab, deliver the first character
// directly. Leave composition and the remaining keystrokes to Chromium.
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||panel||document.hidden||e.metaKey||
     ((e.ctrlKey||e.altKey)&&!e.getModifierState('AltGraph')))return;
  if(e.target.isContentEditable||e.target.closest('input,select,textarea,[role=textbox]'))return;
  if(e.key===' '||(!['Dead','Process'].includes(e.key)&&Array.from(e.key).length!==1))return;
  if(player==='expanded')showPlayer(prefs.mini?'mini':'');
  $('search').hidden=false;
  const input=$('query');
  input.focus({preventScroll:true});
  input.select();
  if(e.key==='Dead'||e.key==='Process'||e.key==='Unidentified'||document.activeElement!==input)return;
  e.preventDefault();
  input.setRangeText(e.key,0,input.value.length,'end');
  input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:e.key}));
},true);
$('search').addEventListener('focusout',()=>setTimeout(()=>{
  if(!prefs.showSearch&&!$('search').contains(document.activeElement))$('search').hidden=true;
},0));
window.addEventListener('ebbsettings',({detail:before})=>{
  if(before.background!==prefs.background)skyEdited=prefs.background==='photo'&&document.documentElement.classList.contains('hasPhoto');
  if(before.mini!==prefs.mini&&player!=='expanded')showPlayer(prefs.mini?'mini':'');
  settings();
});
$('wallFile').onchange=async e=>{
  const file=e.target.files[0]; if(!file)return;
  e.target.value='';
  try{
    const img=await createImageBitmap(file);
    const scale=Math.min(1,2300/img.width,1600/img.height),c=document.createElement('canvas');
    c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
    const data=c.toDataURL('image/jpeg',.9);
    if(store('wall',data)){applyWall(data);savePreferences({background:'photo'})}
  }catch{note('Choose a PNG, JPEG or WebP image.')}
};

document.querySelector('.frameBtns').append(button('min','min','Minimize'),button('max','restore','Exit full screen'),button('quit','x','Close window'));
document.querySelector('.frameBtns').previousElementSibling.id='windowLine';
const homeStrip=createTabStrip(async(action,data)=>{
  closePanel();
  await request(action,data);
  if(!document.hidden)await refreshHomeTabs(false);
},reportIssue,()=>{});
async function refreshHomeTabs(reset=true){
  const tabs=await request('tabs');
  if(!tabs?.length||document.hidden)return;
  homeStrip.render(tabs,reset);
  const active=tabs.find(t=>t.active);
  document.querySelector('[data-action=back]').disabled=!active?.back;
  $('forward').disabled=!active?.forward;
}
window.ebbHomeCommand=action=>{
  closePanel();
  if(action==='address'){
    $('url').focus({preventScroll:true});
    $('url').select();
  }else dispatch(action).catch(reportIssue);
};
$('url').addEventListener('focus',()=>{closePanel();$('url').select()});
$('omnibox').onsubmit=e=>{
  e.preventDefault();
  const url=addressTarget($('url').value);
  if(url)request('go',{url}).catch(reportIssue);
};
window.ebbFocusTabs=()=>{
  closePanel();
  refreshHomeTabs().then(()=>homeStrip.focus()).catch(reportIssue);
};
window.ebbTabsChanged=()=>{if(!document.hidden)refreshHomeTabs(false).catch(reportIssue)};
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)refreshHomeTabs().catch(reportIssue);
});
refreshHomeTabs().catch(reportIssue);
function closePanel(){
  const wasSettings=panel==='settings';
  panel='';$('panel').hidden=true;
  if(wasSettings)subscribe();
  if(wasSettings)document.querySelector('footer [data-action=settings]').focus({preventScroll:true});
}
function showPanel(which){
  if(panel===which)return closePanel();
  hideSuggestions();
  panel=which;
  for(const child of $('panel').children)child.hidden=child.id!==which;
  $('panel').className='panel right '+which;
  $('panel').hidden=false;
  if(player==='expanded')showPlayer(prefs.mini?'mini':'');
  if(which==='library')refreshLibrary();
  if(which==='settings')openCustomization();
}
function showPlayer(mode){
  player=mode;
  $('player').hidden=mode!=='expanded';$('miniPlayer').hidden=mode!=='mini';$('showMini').hidden=!!mode;
  window.ebbRefreshMusic?.();
}
showPlayer(player);
function homeAction(name){
  switch(name){
    case 'speed':
      if(panel!=='settings')showPanel('settings');
      focusSpeed();break;
    case 'menu':case 'settings':showPanel(name);break;
    case 'dismiss':closePanel();break;
    case 'music':case 'expand':closePanel();showPlayer('expanded');break;
    case 'shrink':showPlayer('mini');break;
    case 'wall':$('wallFile').click();break;
  }
}
const menu=[
  ['new','plus','New tab','Ctrl T'],['private','moon','New private window','Ctrl Shift N'],['focusTabs','tabs','Focus active tab','Ctrl Shift A'],['dock','music','Music sidebar','Ctrl M'],null,
  ['history','clock','History','Ctrl H'],['bookmarks','star','Bookmarks','Ctrl Shift O'],['downloads','download','Downloads','Ctrl J'],null,
  ['settings','tune','Customize ebb'],['speed','gauge','Performance'],['extensions','extension','Extensions'],['store','globe','Chrome Web Store'],['browser','tune','Browser settings']
];
for(const row of menu){
  if(!row){$('menu').append(document.createElement('hr'));continue}
  const [action,key,title,keys]=row;
  const el=button(action,key,title);el.append(title);
  if(keys){const shortcut=document.createElement('kbd');shortcut.textContent=keys;el.append(shortcut)}
  $('menu').append(el);
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#panel,header,footer'))closePanel();
  if(player==='expanded'&&!e.target.closest('.player,header,footer'))showPlayer(prefs.mini?'mini':'');
});
window.addEventListener('storage',e=>{
  if(e.key==='wall'){applyWall(get('wall',null));paintSky()}
});
