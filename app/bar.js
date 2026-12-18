'use strict';
const address=$('url'), nav=$('bar');
const destinations={downloads:'chrome://downloads/',extensions:'chrome://extensions/',
  settings:'chrome://settings/',store:'https://chromewebstore.google.com/',
  allHistory:'chrome://history/',allBookmarks:'chrome://bookmarks/'};
let tab=null, mode='', panel='', opening=0, lastState='', pinned=false, timer, refreshTimer;
const maxButton=button('max','max','Maximize');
document.querySelector('.frameBtns').append(button('min','min','Minimize'),maxButton,button('quit','x','Close window'));
let stripBusy=0;
const strip=createTabStrip(async(action,params)=>{
  ++stripBusy;
  try{
    showPanel();
    await request(action,params);
    await refreshTabs();
  }finally{--stripBusy}
},alertAction,resize);

function signal(value){
  if(lastState===value&&location.hash==='#'+value)return;
  lastState=value;
  history.replaceState(null,'','#'+value);
}
function resize(){
  const keyboard=document.hasFocus()&&document.activeElement.matches('#controls button:focus-visible');
  signal(panel||!$('note').hidden||suggestionsOpen()?'panel':document.activeElement===address?'editing':
    keyboard||strip.dragging()?'strip':'idle');
}
function dismiss(reason='dismiss'){
  hideSuggestions();
  clearTimeout(timer);clearTimeout(refreshTimer);
  if(document.activeElement===address)address.blur();
  $('note').hidden=true;$('panel').hidden=true;panel='';
  opening++;signal(reason);
}
function flash(message){
  clearTimeout(timer);$('note').textContent=message;$('note').hidden=false;resize();
  timer=setTimeout(()=>{$('note').hidden=true;resize()},1500);
}
function alertAction(e){flash(e.message||'Action unavailable')}
function updateIcon(){
  $('star').classList.toggle('active',pinned);
  setIcon($('star'),'star',pinned?'Remove bookmark · Ctrl D':'Bookmark · Ctrl D');
}
async function updateStar(){
  $('star').disabled=!webUrl(tab?.url);
  pinned=!!(await request('saved'));updateIcon();
}
async function toggleStar(){
  if(!webUrl(tab?.url))return;
  pinned=!!(await request('bookmark'));updateIcon();
  flash(pinned?'Bookmark saved':'Bookmark removed');
  if(panel==='library'&&collection==='bookmarks')await refreshTabs();
}
async function refreshWindow(){
  mode=(await getWindow()).state;
  const restore=mode==='maximized'||mode==='fullscreen';
  setIcon(maxButton,restore?'restore':'max',restore?'Restore window':'Maximize');
}
async function refreshTabs(reset=false) {
  const current=opening;
  const tabs=await request('tabs')||[];
  if(current!==opening)return;
  const selected=tabs.find(t=>t.active);
  if(!selected)return;
  const changed=selected.url!==tab?.url;
  tab=selected;
  strip.render(tabs,reset);
  nav.querySelector('[data-action=back]').disabled=!tab.back;$('forward').disabled=!tab.forward;
  if(reset||document.activeElement!==address){
    address.value=isHome(tab.url)?'':tab.url||'';
    address.scrollLeft=0;
  }
  setIcon($('site'),tab.url?.startsWith('https://')?'tune':'globe','Site permissions and Chromium controls');
  const busy=tab.status==='loading';
  setIcon($('reload'),busy?'x':'reload',busy?'Stop loading':'Reload · Ctrl R');
  $('reload').dataset.action=busy?'stop':'reload';
  if(changed||reset)updateStar().catch(alertAction);
  if(panel==='library')await renderCollection(tabs,dismiss);
}
function later(){
  if(document.hidden)return;
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(()=>refreshTabs().catch(alertAction),55);
}
window.ebbTabsChanged=later;
window.ebbTabChanged=()=>refreshTabs().catch(alertAction);
document.addEventListener('focusin',()=>{if(!document.hidden)resize()});
window.addEventListener('resize',()=>{if(!document.hidden)refreshWindow().catch(alertAction)});

function buildMenu(){
  const muted=tab?.muted;
  const list=[
    ['new','plus','New tab','Ctrl T'],['private','moon','New private window','Ctrl Shift N'],['reopen','clock','Reopen closed tab','Ctrl Shift T'],
    ['mute',muted?'volume':'mute',muted?'Unmute tab':'Mute tab'],null,
    ['bookmarks','star','Bookmarks','Ctrl Shift O'],['history','clock','History','Ctrl H'],
    ['downloads','download','Downloads','Ctrl J'],null,
    ['music','music','Music sidebar','Ctrl M'],['full',mode==='fullscreen'?'exit':'full',mode==='fullscreen'?'Exit full screen':'Full screen','F11'],
    ['customize','tune','Customize ebb'],['openSpeed','gauge','Performance',speed.mode[0].toUpperCase()+speed.mode.slice(1)],['extensions','extension','Manage extensions'],['native','tune','Chromium controls'],['settings','globe','Browser settings'],null,
    ['quit','x','Close window','Alt F4']
  ];
  if(speed.block&&speed.host&&speed.host===hostFor(tab?.url||''))
    list.splice(4,0,['siteBlock','shield',speed.excepted?'Block ads and trackers here':'Allow ads and trackers here']);
  const menu=$('menu');menu.replaceChildren();
  for(const row of list){
    if(!row){menu.append(document.createElement('hr'));continue}
    const [id,key,label,keys]=row;
    const b=button(id,key,label);b.append(label);
    if(keys){const k=document.createElement('kbd');k.textContent=keys;b.append(k)}
    menu.append(b);
  }
}
window.addEventListener('ebbspeed',()=>{if(panel==='menu')buildMenu()});
function showPanel(which=''){
  if(which)hideSuggestions();
  panel=which;
  $('panel').hidden=!panel;
  $('panel').className='panel right'+(which==='library'?' library':'');
  $('menu').hidden=panel!=='menu';$('library').hidden=panel!=='library';
  nav.querySelector('[data-action=menu]').setAttribute('aria-expanded',String(panel==='menu'));
  if(panel==='menu'){buildMenu();syncSpeed().catch(alertAction)}
  if(panel==='library')refreshTabs().catch(alertAction);
  $('panel').scrollTop=0;resize();
}
async function act(a,fromSwitch=false){
  if(a==='tabs'){
    showPanel();
    strip.focus();
    resize();
    return;
  }
  if(collectionNames.includes(a)){
    const close=panel==='library'&&a===collection&&!fromSwitch;
    collection=a;showPanel(close?'':'library');return;
  }
  if(destinations[a]){
    await request('new',{url:destinations[a]});dismiss();return;
  }
  switch(a){
    case 'menu':showPanel(panel==='menu'?'':'menu');return;
    case 'native':dismiss('native');return;
    case 'siteBlock':{
      const block=speed.excepted;
      await syncSpeed('siteBlock',{id:tab.id,host:speed.host,block});
      showPanel();
      flash(speed.excepted===block?'Exception list full. Remove a site in Performance.':'Saved. Reload to update the page.');
      return;
    }
    case 'max':await request(mode==='normal'?'max':'restore');break;
    case 'openSpeed':case 'customize':case 'private':case 'new':case 'min':case 'quit':case 'full':case 'music':case 'mute':
    case 'back':case 'forward':case 'reload':case 'stop':case 'reopen':
      await request(a,{id:tab.id});break;
    case 'star':await toggleStar();return;
    default:return;
  }
  dismiss();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');
  if(b){act(b.dataset.action,!!b.closest('.switch')).catch(alertAction);return}
  if(!e.target.closest('#controls,#panel'))dismiss();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();if(panel)showPanel();else dismiss();return}
  if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='a'){e.preventDefault();act('tabs');return}
  if(e.ctrlKey&&e.key.toLowerCase()==='m'){e.preventDefault();act('music');return}
  if(e.ctrlKey&&e.key.toLowerCase()==='l'){e.preventDefault();address.focus();address.select()}
});
address.addEventListener('focus',()=>{showPanel();address.select();resize()});
address.addEventListener('blur',()=>{if(tab){address.value=isHome(tab.url)?'':tab.url;address.scrollLeft=0}resize()});
window.addEventListener('blur',()=>{if(!stripBusy&&!document.hidden&&lastState!=='native'&&lastState!=='reopen')dismiss()});
$('omnibox').onsubmit=async e=>{
  e.preventDefault();
  const value=address.value.trim();
  const url=addressTarget(value);
  if(!url||!tab){address.focus();return}
  try{
    if(e.submitter?.dataset.action==='star')return;
    await request('go',{id:tab.id,url});dismiss();
  }catch(err){alertAction(err)}
};
async function present(intent){
  const session=++opening;
  clearTimeout(timer);$('note').hidden=true;
  lastState='';panel='';$('panel').hidden=true;
  if(document.activeElement===address)address.blur();
  await Promise.all([refreshWindow(),refreshTabs(true)]);
  if(session!==opening)return;
  if(intent==='address'){address.focus();address.select()}
  else if(intent==='tabs'||intent==='menu'||collectionNames.includes(intent))await act(intent);
  else if(intent==='save')await toggleStar();
  else showPanel();
  resize();
}
window.ebbPresent=intent=>present(intent).catch(alertAction);
window.ebbPresent(location.hash.slice(1));
