'use strict';
const side = document.body.classList.contains('side');
let currentWindow, player=side?'expanded':prefs.mini?'mini':'', panel='';
let mode='';
const pages={
  performance:'chrome://settings/performance',
  history:'chrome://history/',bookmarks:'chrome://bookmarks/',extensions:'chrome://extensions/',
  store:'https://chromewebstore.google.com/',downloads:'chrome://downloads/',browser:'chrome://settings/'
};
async function refreshWindow(){
  const w=await getWindow();
  currentWindow=w.id; mode=w.state;
  const full=mode==='fullscreen';
  if(!side){
    const restore=full||mode==='maximized';
    const maxButton=document.querySelector('[data-action=max]');
    if(maxButton)setIcon(maxButton,restore?'restore':'max',restore?'Restore window':'Maximize');
    if(mode!=='minimized'&&prefs.showSearch&&!panel&&!document.activeElement.matches('input,button,select')) $('query').focus();
  }
  for(const b of all('[data-action=full][data-icon]'))setIcon(b,full?'exit':'full',(full?'Exit full screen':'Full screen')+' · F11');
}
async function refreshLibrary(){
  if(!side&&panel==='library')await renderCollection(await request('tabs')||[],closePanel);
}
window.addEventListener('resize',refreshWindow);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshWindow();refreshLibrary()}});
$('search').onsubmit=e=>{
  e.preventDefault();
  const url=resolveTarget($('query').value);
  if(!url){$('query').focus();return}
  if(side){request('new',{url});$('query').value=''}
  else request('go',{url});
};
async function dispatch(a) {
  if(!a)return;
  if(!side&&collectionNames.includes(a)){
    collection=a;
    if(panel!=='library')showPanel('library');else await refreshLibrary();
    return;
  }
  if(a==='allHistory')a='history';
  if(a==='allBookmarks')a='bookmarks';
  if(pages[a]){await request('new',{url:pages[a]});if(!side)closePanel();return}
  switch(a){
    case 'private':if(!side)closePanel();await request('private');break;
    case 'new':case 'full':case 'min':case 'quit':case 'back':case 'forward':case 'reload':await request(a);break;
    case 'max':await request((await getWindow()).state==='normal'?'max':'restore');break;
    case 'dock':await request('music');if(!side){closePanel();showPlayer(prefs.mini?'mini':'')}break;
    case 'hidePlayer':if(side)await request('hidePlayer');else showPlayer('');break;
    case 'focusTabs':if(!side)closePanel();await request('focusTabs');break;
    case 'search':if(side)toggleSearch();break;
    case 'play':case 'skip':case 'previous':case 'repeat':case 'silence':case 'add':case 'visual':musicAction(a);break;
    default:if(!side)homeAction(a);
  }
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(action)dispatch(action).catch(error=>note(error.message));
});
document.addEventListener('keydown',e=>{
  if(side&&e.ctrlKey&&e.key.toLowerCase()==='m'){e.preventDefault();dispatch('hidePlayer');return}
  if(e.key==='Escape'){
    if(side) dispatch('hidePlayer');
    else if(panel)closePanel();
    else if(player==='expanded')showPlayer(prefs.mini?'mini':'');
    else document.activeElement.blur();
  }
});
refreshWindow();
