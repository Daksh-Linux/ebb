'use strict';
// Only bookmarks and history use the list. Tabs live in the floating strip.
const collectionNames=['bookmarks','history'];
let collection='bookmarks', renderVersion=0;
function hostFor(url) {
  try { return new URL(url).hostname } catch {return ''}
}
function webUrl(url) {return /^https?:\/\//i.test(url||'')}
function tabTitle(t) {return isHome(t.url)?'New tab':t.title||hostFor(t.url)||'New tab'}
function reportIssue(e) {note(e.message||'Action unavailable')}
function listenButton(el,action) {
  el.onclick=e=>{e.stopPropagation();Promise.resolve(action(e)).catch(reportIssue)};
  return el;
}
async function renderCollection(tabs,done){
  const type=collection, version=++renderVersion;
  const rows=$('rows');
  for(const el of all('.switch [data-action]')){
    const active=el.dataset.action===type;
    el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));
  }
  if($('extra')){
    $('extra').textContent=type==='bookmarks'?'Open bookmark manager':'View all history';
    $('extra').dataset.action=type==='bookmarks'?'allBookmarks':'allHistory';
  }
  const entries=(await request(type)||[]).filter(t=>webUrl(t.url));
  if(version!==renderVersion||collection!==type)return;
  const content=document.createDocumentFragment();
  const activeTab=tabs.find(t=>t.active);
  for(const item of entries){
    const row=document.createElement('div');
    row.className='row';
    const title=tabTitle(item);
    const open=button('','globe',title);
    open.className='open';open.title=item.url||title;
    const name=document.createElement('span');name.textContent=title;
    {
      const sub=document.createElement('small');
      sub.textContent=hostFor(item.url)+(item.lastVisitTime?'  ·  '+new Date(item.lastVisitTime).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'');
      name.append(sub);
    }
    open.append(name);
    if(item.url.startsWith('https://')){
      let intent;
      const cancel=()=>clearTimeout(intent);
      const hint=hover=>{
        cancel();
        if(!open.isConnected||document.hidden||speed.mode==='eco'||!speed.hints)return;
        request('hint',{url:item.url,hover}).catch(()=>{});
      };
      open.onpointerenter=e=>{
        if(speed.mode==='performance'&&e.pointerType==='mouse')
          intent=setTimeout(()=>{if(open.matches(':hover'))hint(true)},180);
      };
      open.onpointerleave=cancel;
      open.onpointerdown=e=>{if(e.button<2)hint(false)};
      open.onpointercancel=cancel;
    }
    const go=async(e)=>{
      if(!activeTab||e.ctrlKey||e.button===1)await request('new',{url:item.url,active:e.button!==1});
      else await request('go',{id:activeTab.id,url:item.url});
      if(e.button!==1)done();
    };
    open.onauxclick=e=>{if(e.button===1){e.preventDefault();go(e).catch(reportIssue)}};
    row.append(listenButton(open,go));
    content.append(row);
  }
  if(!entries.length){
    const empty=document.createElement('div');empty.className='empty';
    empty.textContent=type==='bookmarks'?'Press Ctrl+D on a page to save it here.':speed.private?'Private browsing history is not saved.':'No recent pages';
    content.append(empty);
  }
  const pos=rows.scrollTop;
  rows.replaceChildren(content);rows.scrollTop=pos;
}
