'use strict';
// Shared by the start page, the website bar and the music sidebar.
function suggestionsOpen(){return !!document.querySelector('#suggestList:not([hidden])')}
function hideSuggestions(){document.getElementById('suggestList')?.closeList()}
document.addEventListener('DOMContentLoaded',()=>{
  const overlay=document.body.classList.contains('overlay');
  const sidebar=document.body.classList.contains('side');
  const box=document.createElement('div');
  box.id='suggestList';box.hidden=true;
  box.setAttribute('role','listbox');box.setAttribute('aria-label','Suggestions');
  document.body.append(box);
  const sites=[
    ['YouTube','www.youtube.com'],['YouMate'],['YouTube Music','music.youtube.com'],
    ['YouTube TV','tv.youtube.com'],['YouTube Kids','www.youtubekids.com'],
    ['Google','www.google.com'],['Google Maps','maps.google.com'],['Gmail','mail.google.com'],
    ['Google Drive','drive.google.com'],['Google Docs','docs.google.com'],
    ['Google Translate','translate.google.com'],['Google Flights','www.google.com/travel/flights'],
    ['GitHub','github.com'],['GitLab','gitlab.com'],['Giphy','giphy.com'],
    ['ChatGPT','chatgpt.com'],['Claude','claude.ai'],['Canva','www.canva.com'],
    ['Amazon','www.amazon.com'],['Apple','www.apple.com'],['Adobe','www.adobe.com'],
    ['Netflix','www.netflix.com'],['Notion','www.notion.so'],['NVIDIA','www.nvidia.com'],
    ['Reddit','www.reddit.com'],['Spotify','open.spotify.com'],['SoundCloud','soundcloud.com'],
    ['Stack Overflow','stackoverflow.com'],['Instagram','www.instagram.com'],['IMDb','www.imdb.com'],
    ['Facebook','www.facebook.com'],['Figma','www.figma.com'],['LinkedIn','www.linkedin.com'],
    ['WhatsApp','web.whatsapp.com'],['Wikipedia','www.wikipedia.org'],['X','x.com'],
    ['Microsoft','www.microsoft.com'],['Outlook','outlook.live.com'],['OpenAI','openai.com'],
    ['Pinterest','www.pinterest.com'],['PayPal','www.paypal.com'],['Prime Video','www.primevideo.com'],
    ['Discord','discord.com'],['DuckDuckGo','duckduckgo.com'],['Dropbox','www.dropbox.com'],
    ['Twitch','www.twitch.tv'],['TikTok','www.tiktok.com'],['Tubi','tubitv.com'],
    ['eBay','www.ebay.com'],['Yahoo','www.yahoo.com'],['Zoom','zoom.us'],
    ['weather today'],['weather tomorrow'],['news today'],['YouTube Studio','studio.youtube.com'],
    ['YouTube Shorts','www.youtube.com/shorts/'],['YouTube videos'],['YouTube live'],
    ['your local weather'],['how to take a screenshot'],['how to tie a tie']
  ];
  let owner=null,serial=0,timer,rows=[],selected=-1,cache=null,expires=0,activeId;
  // Recheck permission when queued work runs, including changes from other tabs.
  let intent;
  function warmSite(index,hover){
    clearTimeout(intent);
    const item=rows[index];
    if(!item||item.id!=null||prefs.zeroNetwork||speed.private!==false||!speed.hints||speed.mode==='eco'||
       (hover&&speed.mode!=='performance')||!item.display||!item.url?.startsWith('https://'))return;
    const warm=()=>{
      if(!box.hidden&&rows[index]===item&&!document.hidden&&!readPreferences().zeroNetwork)
        request('hint',{url:new URL(item.url).origin,hover}).catch(()=>{});
    };
    if(hover)intent=setTimeout(warm,95);else warm();
  }
  function close(){
    clearTimeout(intent);
    clearTimeout(timer);serial++;
    if(owner){
      owner.setAttribute('aria-expanded','false');owner.removeAttribute('aria-activedescendant');
    }
    owner=null;selected=-1;rows=[];
    const visible=!box.hidden;
    box.hidden=true;box.replaceChildren();
    if(visible&&overlay)resize();
  }
  box.closeList=close;
  function place(){
    if(!owner||box.hidden)return;
    const r=owner.form.getBoundingClientRect(),vw=innerWidth;
    const toolbar=owner.id==='url';
    const top=toolbar?$('controls').getBoundingClientRect().bottom+7:r.bottom+9;
    const width=Math.min(vw-12,Math.max(r.width,Math.min(330,vw-12)));
    const left=Math.max(6,Math.min(vw-width-6,r.left+(r.width-width)/2));
    box.classList.toggle('compact',width<380);
    Object.assign(box.style,{left:left+'px',top:top+'px',width:width+'px',maxHeight:Math.max(0,innerHeight-top-9)+'px'});
  }
  function highlight(index){
    if(selected>=0)box.children[selected]?.setAttribute('aria-selected','false');
    selected=index;
    warmSite(index,true);
    if(selected<0){owner.removeAttribute('aria-activedescendant');return}
    const el=box.children[selected];
    el.setAttribute('aria-selected','true');
    owner.setAttribute('aria-activedescendant',el.id);
    el.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function paint(next,q){
    if(selected>=0)return; // Do not move keyboard choices when results arrive.
    rows=next.slice(0,7);
    const frag=document.createDocumentFragment();
    rows.forEach((item,n)=>{
      const row=document.createElement('div');
      row.className='suggestRow';row.id='suggestion-'+n;row.dataset.index=n;
      row.setAttribute('role','option');row.setAttribute('aria-selected','false');
      if(item.kind==='globe'&&/^https:\/\/(www|music)\.youtube\.com(\/|$)/.test(item.url)){
        const badge=document.createElement('span');
        badge.className='videoSite'+(item.url.startsWith('https://music.')?' musicSite':'');
        row.append(badge);
      }else row.append(icon(item.kind));
      const label=document.createElement('span');label.className='suggestText';label.dir='auto';
      const at=item.title.toLowerCase().indexOf(q);
      if(at<0)label.textContent=item.title;
      else{
        const bold=document.createElement('strong');bold.textContent=item.title.slice(at,at+q.length);
        label.append(item.title.slice(0,at),bold,item.title.slice(at+q.length));
      }
      const detail=document.createElement('span');detail.className='suggestDetail';
      detail.textContent=item.display||'';
      const hint=document.createElement('small');hint.textContent=item.hint;
      const arrow=icon('forward');arrow.classList.add('pickHint');
      row.append(label,detail,hint,arrow);
      frag.append(row);
    });
    box.replaceChildren(frag);
    box.hidden=!rows.length;
    owner.setAttribute('aria-expanded',String(!box.hidden));
    if(overlay)resize();
    place();
  }
  async function choose(index){
    const item=rows[index],input=owner;
    if(!item||!input)return;
    const id=activeId;
    close();
    if(item.id!=null){
      if(overlay)dismiss();
      await request('select',{id:item.id});
      return;
    }
    const url=item.url||searchTarget(item.title);
    if(!url)return;
    input.value=item.url||item.title;
    if(sidebar){input.value='';await request('new',{url});return}
    if(overlay){if(tab?.id!==id)return;dismiss()}
    await request('go',id==null?{url}:{id,url});
  }
  let cacheKey;
  function localData(){
    const sources=[prefs.tabSuggestions&&'tabs',prefs.bookmarkSuggestions&&'bookmarks',
      prefs.historySuggestions&&speed.private===false&&'history'];
    const key=sources.join(',');
    if(!cache||key!==cacheKey||performance.now()>=expires){
      cacheKey=key;
      expires=performance.now()+12000;
      cache=Promise.all(sources.map(action=>action?request(action).catch(()=>[]):[]))
        .then(([tabs,marks,history])=>{
          // Parse each URL once per snapshot and reuse the index as the user types.
          const entries=[];
          for(const [list,kind,hint] of [[tabs,'tabs','Switch to tab'],[marks,'star','Bookmark'],[history,'clock','History']]){
            for(const entry of list||[]){
              if(entry.active||!webUrl(entry.url))continue;
              let u;try{u=new URL(entry.url)}catch{continue}
              if(u.username||u.password)continue;
              const host=u.host.replace(/^www\./,''),title=(entry.title||host).trim().slice(0,120);
              entries.push({kind,title,hint,display:host,url:u.href,id:kind==='tabs'?entry.id:undefined,
                lower:title.toLowerCase(),search:(host+' '+title+' '+u.pathname).toLowerCase()});
            }
          }
          return entries;
        });
    }
    return cache;
  }
  function refresh(input){
    clearTimeout(timer);
    const raw=input.value.trim(),q=raw.toLowerCase();
    if(!prefs.suggestions||!q||q.length>180||document.hidden||document.activeElement!==input){close();return}
    const token=++serial;
    owner=input;selected=-1;activeId=overlay?tab?.id:undefined;
    owner.removeAttribute('aria-activedescendant');
    let known=[],live=[];
    const current=()=>serial===token&&owner===input&&document.activeElement===input&&input.value.trim()===raw;
    function render(){
      if(!current())return;
      const merged=[],keys=new Set();
      function add(item){
        const key=item.title.toLowerCase(),urlKey=item.url?.replace(/^https?:\/\/(www\.)?/i,'').replace(/\/$/,'');
        if(!key||keys.has(key)||(urlKey&&keys.has(urlKey)))return;
        keys.add(key);if(urlKey)keys.add(urlKey);merged.push(item);
      }
      const local=known.filter(x=>x.prefix);
      const popular=prefs.popularSuggestions?sites.filter(([name,host])=>name.toLowerCase().startsWith(q)||host?.replace(/^www\./,'').startsWith(q)):[];
      const quick=([name,host])=>({kind:host?'globe':'search',title:name,url:host?'https://'+host:undefined,
        display:host?.replace(/^www\./,''),hint:host?'Visit':prefs.engine});
      const fits=popular.slice(0,2).map(quick);
      for(const s of fits)add(local.find(x=>s.url&&x.url.replace(/\/$/,'')===s.url)||s);
      for(const item of local.slice(0,2))add(item);
      for(const title of live.slice(0,4))add({kind:'search',title,hint:prefs.engine});
      for(const item of known.slice(0,5))add(item);
      for(const item of popular)add(quick(item));
      const target=addressTarget(raw);
      if(target&&/^https?:\/\//i.test(target)&&!keys.has(q)){
        const web=/^(?:https?:\/\/|localhost\b)|^[^\s/]+\.[^\s]+/i.test(raw);
        add({kind:web?'globe':'search',title:raw,url:target,hint:web?'Visit':'Search '+prefs.engine});
      }
      paint(merged,q);
    }
    render();
    localData().then(entries=>{
      if(!current())return;
      const matches=[];
      for(const item of entries){
        const prefix=item.display.startsWith(q)||item.lower.startsWith(q);
        if(prefix)known.push({...item,prefix:true});
        else if(q.length>=2&&matches.length<5&&item.search.includes(q))matches.push(item);
        if(known.length===7)break;
      }
      known.push(...matches);
      render();
    });
    if(speed.private===false&&prefs.onlineSuggestions&&raw.length>=2&&raw.length<=100&&
       /^[\p{L}\p{M}\p{N} '\u2019-]+$/u.test(raw)&&/\p{L}/u.test(raw)&&!/^localhost\b/i.test(raw)){
      timer=setTimeout(async()=>{
        if(!current())return;
        try{
          const latest=readPreferences();
          if(!latest.onlineSuggestions||latest.engine!==prefs.engine||speed.private!==false)return;
          const data=await request('suggest',{query:raw,engine:latest.engine});
          if(!current()||!Array.isArray(data))return;
          live=data.filter(s=>typeof s==='string'&&s.length<=110&&s.toLowerCase()!==q);
          render();
        }catch{}
      },180);
    }
  }
  for(const input of [$('query'),$('url')].filter(Boolean)){
    input.setAttribute('role','combobox');input.setAttribute('aria-controls',box.id);
    input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');
    input.addEventListener('input',e=>{if(!e.isComposing)refresh(input)});
    input.addEventListener('compositionstart',close);
    input.addEventListener('compositionend',()=>refresh(input));
    input.addEventListener('blur',()=>{if(owner===input)close()});
    input.addEventListener('keydown',e=>{
      if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='ArrowDown'&&box.hidden&&input.value)refresh(input);
      if(owner!==input||box.hidden)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();e.stopPropagation();
        highlight(e.key==='ArrowDown'?(selected+1)%rows.length:selected<=0?rows.length-1:selected-1);
      }else if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation();close();
      }else if(e.key==='Enter'&&selected>=0){
        e.preventDefault();e.stopPropagation();choose(selected).catch(reportIssue);
      }
    });
    input.form.addEventListener('submit',close,true);
  }
  box.addEventListener('pointerover',e=>{
    const row=e.target.closest('.suggestRow');
    if(row&&!row.contains(e.relatedTarget))warmSite(Number(row.dataset.index),true);
  });
  box.addEventListener('pointerleave',()=>clearTimeout(intent));
  box.addEventListener('pointerdown',e=>{
    const row=e.target.closest('.suggestRow');
    if(row&&e.button===0)warmSite(Number(row.dataset.index),false);
  });
  box.addEventListener('mousedown',e=>e.preventDefault());
  box.addEventListener('click',e=>{
    const row=e.target.closest('.suggestRow');
    if(row){e.stopPropagation();choose(Number(row.dataset.index)).catch(reportIssue)}
  });
  document.addEventListener('pointerdown',e=>{if(owner&&e.target!==owner&&!box.contains(e.target))close()},true);
  window.addEventListener('resize',place);
  const reset=()=>{cache=null;close()};
  window.addEventListener('ebbsettings',reset);
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('pagehide',reset);
});
