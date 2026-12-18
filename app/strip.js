'use strict';

// Keep the same elements across title, loading and audio changes. In
// particular, a tab update must not interrupt a drag or move keyboard focus.
function createTabStrip(onAction, onError, onHold) {
  const strip=$('tabStrip'), left=$('scrollLeft'), right=$('scrollRight');
  const items=new Map();
  let activeId, drag, skipClick=false, frame=0, pending=null;
  // Toolbar gaps initiate a native move. Buttons and the address input
  // keep their ordinary click and selection behavior.
  $('controls').addEventListener('mousedown',e=>{
    if(!e.isTrusted||e.button!==0||e.target.closest('button,input,select,textarea,a'))return;
    e.preventDefault();
    request('moveWindow').catch(onError);
  });
  // A vertical pull on the address moves the window. Ordinary clicks and
  // horizontal selections stay with the input, including keyboard modifiers.
  const field=$('url');
  // Do not let Chromium start a second native drag of selected URL text.
  field.addEventListener('dragstart',e=>e.preventDefault());
  let pull=null;
  field.addEventListener('pointerdown',e=>{
    pull=e.isTrusted&&e.isPrimary&&e.button===0&&e.pointerType==='mouse'&&
      !e.shiftKey&&!e.altKey&&!e.ctrlKey?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  });
  window.addEventListener('pointermove',e=>{
    if(!pull||pull.id!==e.pointerId)return;
    const x=Math.abs(e.clientX-pull.x),y=Math.abs(e.clientY-pull.y);
    if(!(e.buttons&1)||(x>=6&&x>=y)){pull=null;return}
    if(y<8||y<=x)return;
    pull=null;
    request('moveWindow').catch(onError);
  });
  const endPull=()=>{pull=null};
  window.addEventListener('pointerup',endPull);
  window.addEventListener('pointercancel',endPull);
  window.addEventListener('blur',endPull);

  function reveal(el){
    el?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  function updateArrows(){
    const max=strip.scrollWidth-strip.clientWidth;
    left.disabled=strip.scrollLeft<1;
    right.disabled=strip.scrollLeft>=max-1;
  }
  function layout(){
    // Measure without the scroll buttons to avoid a dead zone on resize.
    const overflow=strip.scrollWidth>strip.clientWidth+(left.hidden?0:54)+1;
    left.hidden=right.hidden=!overflow;
    updateArrows();
  }
  function scrollPage(dir){
    strip.scrollBy({left:dir*Math.max(90,strip.clientWidth*.78),
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  setIcon(left,'back');setIcon(right,'forward');
  left.onclick=()=>scrollPage(-1);right.onclick=()=>scrollPage(1);
  strip.addEventListener('scroll',updateArrows);
  strip.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||left.hidden)return;
    e.preventDefault();
    strip.scrollLeft+=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?strip.clientWidth:1);
  },{passive:false});
  let width=0;
  new ResizeObserver(([entry])=>{
    if(entry.contentRect.width===width)return;
    width=entry.contentRect.width;layout();reveal(items.get(activeId)?.el);
  }).observe($('tabRow'));
  window.addEventListener('ebbsettings',e=>{
    if(e.detail.tabWidth!==prefs.tabWidth||e.detail.tabAlign!==prefs.tabAlign){
      layout();reveal(items.get(activeId)?.el);updateArrows();
    }
  });

  function act(action,id,to){
    return onAction(action,to===undefined?{id}:{id,to}).catch(onError);
  }
  function makeTab(id){
    const el=document.createElement('div');
    el.className='stripTab';el.dataset.id=id;
    const pick=document.createElement('button');
    pick.className='pickTab';
    const image=document.createElement('span'), label=document.createElement('span');
    image.className='tabIcon';label.className='tabLabel';label.dir='auto';
    pick.append(image,label);
    const close=button('','x','Close tab'), sound=button('','volume','Mute tab');
    close.className='closeTab';sound.className='soundTab';
    el.append(pick,sound,close);
    pick.onclick=e=>{if(!skipClick||e.detail===0)act('select',id)};
    close.onclick=()=>act('close',id);
    sound.onclick=()=>act('mute',id);
    el.onmousedown=e=>{if(e.button===1)e.preventDefault()};
    el.onauxclick=e=>{if(e.button===1){e.preventDefault();act('close',id)}};
    pick.onkeydown=e=>{
      const first=strip.firstElementChild,last=strip.lastElementChild;
      const next=({ArrowLeft:el.previousElementSibling||last,
        ArrowRight:el.nextElementSibling||first,Home:first,End:last})[e.key];
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='Delete'){e.preventDefault();act('close',id);return}
      if(!(next instanceof Element))return;
      e.preventDefault();
      const nextId=Number(next.dataset.id);
      if(e.shiftKey)act('move',id,nextId);
      else{items.get(nextId).pick.focus();reveal(next);act('select',nextId)}
    };
    pick.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||e.pointerType==='touch')return;
      skipClick=false;
      drag={id,el,pointer:e.pointerId,start:e.clientX,y:e.clientY,x:e.clientX};
      pick.setPointerCapture(e.pointerId);
    };
    pick.onpointermove=e=>{
      if(!drag||drag.pointer!==e.pointerId)return;
      drag.x=e.clientX;
      const dx=Math.abs(drag.x-drag.start),dy=Math.abs(e.clientY-drag.y);
      if(!drag.moving&&e.isTrusted&&Math.max(dx,dy)>6&&(items.size===1||dy>dx)){
        finishDrag(false);
        pick.releasePointerCapture(e.pointerId);
        request('moveWindow').catch(onError);
        return;
      }
      if(!drag.moving&&dx>6){
        drag.moving=true;el.classList.add('dragged');onHold();updateDrop();
      }
    };
    pick.onpointerup=e=>{
      if(drag?.pointer!==e.pointerId)return;
      if(drag.moving){
        drag.x=e.clientX;cancelAnimationFrame(frame);updateDrop();
      }
      finishDrag(true);
    };
    pick.onlostpointercapture=()=>finishDrag(false);
    return {el,pick,image,label,close,sound};
  }
  function updateDrop(){
    const bounds=strip.getBoundingClientRect();
    const x=drag.x;
    if(x<bounds.left+23)strip.scrollLeft-=10;
    else if(x>bounds.right-23)strip.scrollLeft+=10;
    const index=Math.max(0,Math.min(strip.childElementCount-1,
      Math.floor((x-bounds.left+strip.scrollLeft)/(drag.el.getBoundingClientRect().width+4))));
    const target=strip.children[index];
    if(target!==drag.target){
      drag.target?.classList.remove('before','after');
      drag.target=target;
      if(target&&target!==drag.el)
        target.classList.add(target.offsetLeft<drag.el.offsetLeft?'before':'after');
    }
    frame=requestAnimationFrame(updateDrop);
  }
  function finishDrag(commit){
    if(!drag)return;
    cancelAnimationFrame(frame);
    const {moving,el,target,id}=drag;
    drag=null;
    el.classList.remove('dragged');target?.classList.remove('before','after');
    if(moving){
      if(!document.hidden)onHold();
      skipClick=true;setTimeout(()=>{skipClick=false},0);
      if(commit&&target&&target!==el)act('move',id,Number(target.dataset.id));
    }
    if(pending){const tabs=pending;pending=null;render(tabs)}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finishDrag(false)});

  function updateImage(item,t){
    const home=isHome(t.url), loading=t.status==='loading';
    const key=home?'home':t.iconKey||(loading?'loading':'default');
    if(item.key===key)return;
    item.key=key;
    const fallback=()=>item.image.replaceChildren(icon('globe'));
    if(key==='loading'){item.image.replaceChildren();return}
    const setImage=src=>{
      if(item.key!==key)return;
      if(!src){fallback();return}
      const img=new Image(16,16);img.alt='';img.draggable=false;
      img.onerror=()=>{if(item.key===key)fallback()};
      img.src=src;item.image.replaceChildren(img);
    };
    if(home)setImage('ebb32.png');
    else{
      fallback();
      if(t.iconKey)request('favicon',{id:t.id}).then(setImage,()=>setImage(null));
    }
  }
  function render(tabs,reset=false){
    if(drag){pending=tabs;return}
    if(tabs.length!==items.size)strip.style.setProperty('--tab-count',String(tabs.length));
    const ids=new Set(tabs.map(t=>t.id));
    const focus=document.activeElement.closest('.stripTab');
    const oldActive=activeId;
    for(const [id,item] of items){
      if(!ids.has(id)){item.el.remove();items.delete(id)}
    }
    tabs.forEach((t,index)=>{
      if(!items.has(t.id))items.set(t.id,makeTab(t.id));
      const item=items.get(t.id);
      const {el,pick,label,sound,close}=item;
      if(strip.children[index]!==el)strip.insertBefore(el,strip.children[index]||null);
      if(t.active)activeId=t.id;
      el.classList.toggle('selected',t.active);
      el.classList.toggle('loading',t.status==='loading');
      const name=tabTitle(t);
      label.textContent=name;pick.title=name+(webUrl(t.url)?'\n'+t.url:'');
      pick.setAttribute('aria-label',name);
      pick.setAttribute('aria-current',t.active?'page':'false');
      pick.tabIndex=t.active?0:-1;
      close.title='Close '+name;close.setAttribute('aria-label',close.title);
      sound.hidden=!t.muted&&!t.audible;
      if(!sound.hidden)setIcon(sound,t.muted?'mute':'volume',(t.muted?'Unmute ':'Mute ')+name);
      updateImage(item,t);
    });
    layout();
    if(reset||oldActive!==activeId)reveal(items.get(activeId)?.el);
    if(focus&&!focus.isConnected)items.get(activeId)?.pick.focus({preventScroll:true});
    updateArrows();
  }
  function focus(){
    const selected=items.get(activeId)?.pick;
    if(selected){reveal(selected);selected.focus({preventScroll:true,focusVisible:true})}
  }
  return {render,focus,dragging:()=>!!drag?.moving};
}
