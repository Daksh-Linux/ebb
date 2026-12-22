'use strict';
const $ = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const paths = {
  moon:'M20.5 14.6A9 9 0 0 1 9.4 3.5 9 9 0 1 0 20.5 14.6Z',
  gauge:'M3 17a10 10 0 1 1 18 0H3ZM12 14l5-6M5 12h1m6-7v1m6 6h1',
  shield:'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM8.5 12l2.5 2.5 4.5-5',
  leaf:'M19 3C17 6 6 3 4 12a7 7 0 0 0 8 8c7-1 9-9 7-17ZM3 22l11-11',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  extension:'M9 4a3 3 0 0 1 6 0v1h5v5h1a2.5 2.5 0 1 1 0 5h-1v5h-6v-1a2.5 2.5 0 0 0-5 0v1H4v-6h1a2.5 2.5 0 1 0 0-5H4V5h5z',
  dock:'M3 4h18v16H3zM14 4v16',
  plus:'M5 12h14M12 5v14', x:'M5 5l14 14M19 5L5 19',
  max:'M5 5h14v14H5z',restore:'M8 8h12v12H8zM4 15V4h11',
  min:'M4 12h16',more:'M4 12h.1M12 12h.1M20 12h.1',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  back:'M20 12H4m7 7-7-7 7-7',forward:'M4 12h16m-7-7 7 7-7 7',
  reload:'M20 10a8 8 0 1 0-.8 6M20 4v6h-6',
  globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3C7 7 7 17 12 21C17 17 17 7 12 3Z',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  star:'M12 2.8l3 6.1 6.8 1-4.9 4.8 1.2 6.7-6.1-3.2-6.1 3.2 1.2-6.7-4.9-4.8 6.8-1z',
  music:'M9 17V5l11-2v12M9 9l11-2M9 17a3.4 2.8 0 1 1-6.8 0 3.4 2.8 0 0 1 6.8 0M20 15a3.4 2.8 0 1 1-6.8 0 3.4 2.8 0 0 1 6.8 0',
  play:'M7 4.5Q7 3 8.4 3.9L20 11.1Q21.4 12 20 12.9L8.4 20.1Q7 21 7 19.5Z',
  pause:'M6 5h3v14H6zM15 5h3v14h-3z',prev:'M5 5v14M19 5 8 12l11 7Z',
  next:'M19 5v14M5 5l11 7L5 19Z',
  repeat:'M17 2l3 3-3 3M20 5H8Q3 5 3 10v2M7 22l-3-3 3-3M4 19h12q5 0 5-5v-2',
  volume:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  tune:'M3 7h9m5 0h4M3 17h4m5 0h9M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M12 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  photo:'M3 4h18v16H3zM3 17l5-5 3 3 4-5 6 7M10 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  full:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',
  exit:'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',add:'M3 5h11M3 10h11M3 15h6M17 12v9m-4.5-4.5h9',
  clock:'M4 8a9 9 0 1 1 0 8M4 3v5h5M12 7v6l4 2',
  tabs:'M8 8h13v13H8zM3 16V3h13',
  download:'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4',
  wave:'M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4',
  home:'M3 10l9-8 9 8v10H3zM10 20v-7h4v7'
};
function icon(key) {
  const filled=['play','pause','prev','next'].includes(key);
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','icon');svg.setAttribute('aria-hidden','true');
  path.setAttribute('stroke-width',key==='more'?'3.5':filled?'1.9':'1.8');
  path.setAttribute('fill',filled?'currentColor':'none');path.setAttribute('d',paths[key]);svg.append(path);
  return svg;
}
function setIcon(el,key,title) {
  if(el.dataset.drawn!==key) { el.replaceChildren(icon(key));el.dataset.drawn=key; }
  if(title) el.title=title;
  if(el.title) el.setAttribute('aria-label',el.title);
}
function button(action,key,title) {
  const b=document.createElement('button'); b.dataset.action=action;
  setIcon(b,key,title); return b;
}
for(const el of all('[data-icon]')) setIcon(el,el.dataset.icon);
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
function store(key,v) {try{localStorage.setItem(key,JSON.stringify(v));return true}catch{note('Storage is full. Try a smaller file.');return false}}
const defaultSettings=Object.freeze({
  theme:'dark',accent:'#92b9ff',shape:'soft',
  background:'auto',wallpaperChosen:false,light:100,blur:0,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,
  showClock:true,showDate:true,military:false,clockFont:'classic',clockSize:'normal',
  showSearch:true,engine:'Google',position:'raised',suggestions:true,onlineSuggestions:false,
  zeroNetwork:true,suggestionProvider:'',tabSuggestions:true,bookmarkSuggestions:true,
  historySuggestions:true,popularSuggestions:true,
  tabWidth:'normal',tabAlign:'center',tabPlace:'below',closeMode:'active',tabIcons:true,
  musicButton:true,bookmarkButton:true,forwardButton:true,
  mini:true,miniWave:true,visual:'bars',waveColor:'sunset'
});
const choices={
  theme:['dark','light','system'],shape:['soft','round','square'],
  background:['auto','dawn','sunset','lagoon','bloom','midnight','photo'],
  clockFont:['classic','serif','mono'],clockSize:['small','normal','large'],
  engine:['Google','DuckDuckGo','Bing','Brave','Ecosia'],position:['raised','center','lower'],
  tabWidth:['compact','normal','wide'],tabAlign:['left','center'],tabPlace:['below','above'],
  closeMode:['active','always','hover'],visual:['bars','wave'],
  waveColor:['sunset','aurora','ice','accent']
};
function normalizeSuggestions(next){
  // Older profiles have no provider-specific consent. Never infer it.
  if(next.zeroNetwork||!next.suggestions||!next.onlineSuggestions||next.suggestionProvider!==next.engine){
    next.onlineSuggestions=false;
    next.suggestionProvider='';
  }
  return next;
}
function readPreferences(){
  const saved=get('settings',{}),next={...defaultSettings};
  for(const [key,value] of Object.entries(defaultSettings)){
    const v=saved[key];
    if(typeof v!==typeof value)continue;
    if(choices[key]&&!choices[key].includes(v))continue;
    if(key==='accent'&&!/^#[0-9a-f]{6}$/i.test(v))continue;
    if(key==='light'&&(v<30||v>110))continue;
    if(key==='blur'&&(v<0||v>24))continue;
    next[key]=v;
  }
  // Older profiles stored the default sunset even when only the theme changed.
  if(saved.background==='sunset'&&!saved.wallpaperChosen)next.background='auto';
  // Keep previous versions' wallpaper and visualizer selections.
  if(saved.visual===undefined&&get('visual',0)===1)next.visual='wave';
  if(saved.background===undefined&&localStorage.getItem('wall')?.startsWith('"data:image/'))next.background='photo';
  return normalizeSuggestions(next);
}
const systemLight=matchMedia('(prefers-color-scheme: light)');
let prefs=readPreferences();
function paintPreferences(){
  const root=document.documentElement;
  root.dataset.theme=prefs.theme==='system'?(systemLight.matches?'light':'dark'):prefs.theme;
  root.style.setProperty('--accent',prefs.accent);
  for(const key of ['shape','tabAlign','tabWidth','tabPlace','tabIcons','closeMode','musicButton','bookmarkButton','forwardButton','clockFont','clockSize','position','miniWave','background'])
    root.dataset[key]=prefs[key];
}
function applyPreferences(next){
  const before=prefs;prefs=next;
  paintPreferences();
  window.dispatchEvent(new CustomEvent('ebbsettings',{detail:before}));
}
function savePreferences(patch){
  const next=normalizeSuggestions({...readPreferences(),...patch});
  if(patch.background!==undefined)next.wallpaperChosen=patch.background!=='auto';
  if(store('settings',next))applyPreferences(next);
}
paintPreferences();
systemLight.addEventListener('change',paintPreferences);
window.addEventListener('storage',e=>{
  if(e.key==='settings'||e.key===null)applyPreferences(readPreferences());
});
let messageTimer,clockMinute='',skyEdited=false;
function note(text) {
  clearTimeout(messageTimer); $('note').textContent=text; $('note').hidden=false; ;
  messageTimer=setTimeout(()=>{$('note').hidden=true;},2100);
}
function addressTarget(value){
  const raw=value.trim();
  return /^chrome:\/\/(settings|history|bookmarks|extensions|downloads|version|credits|newtab)(\/|$)/i.test(raw)?raw:resolveTarget(raw);
}
function resolveTarget(input) {
  let s=input.trim();
  if(!s)return '';
  const explicit=/^https?:\/\//i.test(s);
  const local=/^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(:\d+)?([/?#]|$)/i.test(s);
  if(explicit||local||/^(?:[^\s./:@]+\.)+[^\s./:@]+(?::[0-9]+)?(?:[/?#]|$)/.test(s)||/^\[[:a-f0-9]+\]/i.test(s)) {
    try{
      const u=new URL(explicit?s:(local?'http://':'https://')+s);
      if(u.username||u.password)return '';
      return u.href;
    } catch {if(explicit) return '';}
  }
  return searchTarget(s);
}
function searchTarget(s){
  const prefix={Google:'https://www.google.com/search?q=',DuckDuckGo:'https://duckduckgo.com/?q=',Bing:'https://www.bing.com/search?q=',Brave:'https://search.brave.com/search?q=',Ecosia:'https://www.ecosia.org/search?q='};
  return prefix[prefs.engine]+encodeURIComponent(s);
}


// Native requests are bound by the controller of this chrome://ebb page.
// The browser determines the owning window and validates every destination.
const replies=new Map();
let seq=0;
window.ebbReply=(id,value)=>{const f=replies.get(id);if(f){replies.delete(id);f(value)}};
function request(action,params={}){
  return new Promise((resolve,reject)=>{
    const id=++seq;
    const timeout=setTimeout(()=>{replies.delete(id);reject(Error('Window unavailable'))},7000);
    replies.set(id,value=>{clearTimeout(timeout);resolve(value)});
    chrome.send('ebb',[id,action,params]);
  });
}
function isHome(url){return url==='chrome://newtab/'||url==='chrome://ebb/'}
async function getWindow(){
  for(let i=0;i<12;i++){
    const info=await request('window');
    if(info)return info;
    await new Promise(r=>setTimeout(r,80));
  }
  throw Error('Window unavailable');
}
// A native observer coalesces tab changes. Hidden views catch up on reveal.
window.ebbTabsChanged=()=>{};
const speedChannel=new BroadcastChannel('ebb-performance');
let speed={mode:'balanced',block:true,hints:true,allow:[],host:'',excepted:false};
let speedSequence=0;
async function syncSpeed(action='speed',data={}){
  const token=++speedSequence;
  const value=await request(action,data);
  if(!value){
    if(action!=='speed')throw Error('Page changed. Open the menu again.');
    return;
  }
  if(action!=='speed')speedChannel.postMessage('changed');
  if(token!==speedSequence)return;
  speed=value;
  if(speed.private&&!document.documentElement.hasAttribute('data-private')){
    document.documentElement.dataset.private='true';
    document.title='ebb · Private';
    const query=$('query');
    if(query)query.placeholder='Search privately or enter a web address';
    if($('omnibox')){
      const badge=document.createElement('span');
      badge.id='privateMark';badge.title='Private window · Bookmarks and downloads are kept';
      badge.setAttribute('aria-label','Private window');
      badge.append(icon('moon'),Object.assign(document.createElement('span'),{textContent:'Private'}));
      $('url').after(badge);
    }
  }
  document.documentElement.dataset.speed=speed.mode;
  window.dispatchEvent(new Event('ebbspeed'));
}
speedChannel.onmessage=()=>syncSpeed().catch(reportIssue);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncSpeed().catch(reportIssue)});
syncSpeed().catch(e=>note(e.message));
