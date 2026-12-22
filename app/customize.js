'use strict';
// The same preferences drive the live WebUI and the controls in this panel.
let openCustomization=function buildCustomization(){
  const ui=$('settings'), options=$('options');
  let section='style', page;
  const controls=new Map();
  function make(tag,parent,cls='',text=''){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    parent.append(el);
    return el;
  }
  function group(key,title){
    const b=make('button',$('sections'),'',title);
    b.dataset.section=key;
    b.setAttribute('aria-controls',key+'Page');
    b.onclick=()=>choosePage(key);
    page=make('div',options,'prefPage');
    page.id=key+'Page';
    page.hidden=true;
  }
  function choosePage(key){
    section=key;
    for(const b of $('sections').children){
      const active=b.dataset.section===key;
      b.setAttribute('aria-pressed',String(active));
      $(b.dataset.section+'Page').hidden=!active;
    }
    $('preview').hidden=!['style','tabs'].includes(key);
    options.scrollTop=0;
    confirmReset(false);
    window.ebbRefreshMusic?.();
  }
  function heading(title){make('h3',page,'',title)}
  function row(name){
    const el=make('label',page,'prefRow');
    make('span',el,'',name);
    return el;
  }
  function control(key,name,labels){
    const el=row(name);
    const field=make(labels?'select':'input',el);
    field.id=key;
    if(labels){
      choices[key].forEach((value,i)=>{make('option',field,'',labels[i]||value).value=value});
    }else{
      field.type='checkbox';
      field.setAttribute('role','switch');
    }
    field.onchange=()=>savePreferences({[key]:labels?field.value:field.checked});
    controls.set(key,()=>{if(labels)field.value=prefs[key];else field.checked=prefs[key]});
  }
  function slider(key,name,min,max,unit){
    const el=row(name);
    const field=make('input',el);
    Object.assign(field,{id:key,type:'range',min,max,step:1});
    field.setAttribute('aria-label',name);
    const value=make('output',el);
    value.htmlFor.add(key);
    field.oninput=()=>savePreferences({[key]:Number(field.value)});
    controls.set(key,()=>{
      field.value=prefs[key];
      value.textContent=prefs[key]+unit;
      progress(field);
    });
  }
  function buttons(key,labels,cls='segments',values=choices[key]){
    const group=make('div',page,cls);
    group.id=key+'Choices';
    group.setAttribute('role','group');
    group.setAttribute('aria-label',group.previousElementSibling.textContent);
    const list=values.map((value,i)=>{
      const b=make('button',group,'',cls==='segments'?labels[i]:'');
      b.dataset.value=value;
      b.title=labels[i];
      b.setAttribute('aria-label',b.title);
      b.onclick=()=>savePreferences({[key]:value});
      if(key==='accent')b.style.setProperty('--color',value);
      if(key==='background')b.style.backgroundImage='var(--'+value+')';
      return b;
    });
    controls.set(key,()=>list.forEach(b=>b.setAttribute('aria-pressed',String(prefs[key]===b.dataset.value))));
    return group;
  }

  group('style','Style');
  heading('Theme');
  buttons('theme',['Dark','Light','System']);
  heading('Accent color');
  const palette=buttons('accent',['Sky','Mint','Lilac','Rose','Peach','Honey'],'swatches',
    ['#92b9ff','#64d7b0','#b19afa','#ff90ae','#ffa379','#f3ce67']);
  const custom=make('input',palette,'customColor');
  Object.assign(custom,{id:'accent',type:'color',title:'Choose a custom accent color'});
  custom.setAttribute('aria-label',custom.title);
  custom.oninput=()=>savePreferences({accent:custom.value});
  heading('Corners');
  buttons('shape',['Soft','Round','Square']);
  heading('Wallpaper');
  buttons('background',['Follow theme','Daylight','Sunset','Lagoon','Bloom','Midnight','My photo'],'papers');
  const upload=make('button',page,'chooseFile');
  upload.append(icon('photo'),'Choose an image');
  upload.onclick=()=>$('wallFile').click();
  slider('light','Brightness',30,110,'%');
  slider('blur','Blur',0,24,'px');
  control('motion','Twinkling stars');

  group('home','Home');
  heading('Clock and date');
  control('showClock','Show clock');
  control('showDate','Show date');
  control('military','24-hour time');
  control('clockFont','Clock style',['Classic','Serif','Monospace']);
  control('clockSize','Clock size',['Small','Medium','Large']);
  heading('Search');
  control('showSearch','Show search field');
  control('engine','Search engine',choices.engine);
  make('p',page,'hint','Used for searches on the start page, in the floating address bar and in the music sidebar.');
  control('suggestions','Search suggestions');
  control('tabSuggestions','Open tabs');
  control('bookmarkSuggestions','Bookmarks');
  control('historySuggestions','Browsing history');
  control('popularSuggestions','Built-in popular sites');
  make('p',page,'hint','These matches stay on this device.');
  control('zeroNetwork','Zero-network typing');
  make('p',page,'hint','Keep typing and highlighting suggestions offline until you submit a search or open a result. Turn this off to allow online options.');
  control('onlineSuggestions','Live search suggestions');
  const disclosure=make('p',page,'hint');
  disclosure.id='liveDisclosure';
  $('onlineSuggestions').setAttribute('aria-describedby',disclosure.id);
  const consent=make('div',page);
  const actions=make('div',consent,'segments');
  const cancel=make('button',actions,'','Cancel');
  const allow=make('button',actions,'','Allow live suggestions');
  allow.id='allowSuggestions';
  cancel.id='cancelSuggestions';
  let pendingProvider;
  $('onlineSuggestions').onchange=()=>{
    if(!$('onlineSuggestions').checked)return savePreferences({onlineSuggestions:false});
    $('onlineSuggestions').checked=false;
    pendingProvider=prefs.engine;
    consent.hidden=false;
    cancel.focus();
  };
  cancel.onclick=()=>{consent.hidden=true;pendingProvider=null;$('onlineSuggestions').focus()};
  allow.onclick=()=>{
    const latest=readPreferences();
    if(!consent.hidden&&speed.private===false&&latest.suggestions&&!latest.zeroNetwork&&latest.engine===pendingProvider)
      savePreferences({onlineSuggestions:true,suggestionProvider:pendingProvider});
    cancel.click();
  };
  function syncSearch(){
    consent.hidden=true;
    pendingProvider=null;
    for(const name of ['tabSuggestions','bookmarkSuggestions','historySuggestions','popularSuggestions'])
      $(name).disabled=!prefs.suggestions;
    $('historySuggestions').disabled=!prefs.suggestions||speed.private;
    $('historySuggestions').checked=!speed.private&&prefs.historySuggestions;
    $('zeroNetwork').checked=!!speed.private||prefs.zeroNetwork;
    $('zeroNetwork').disabled=!!speed.private;
    $('onlineSuggestions').disabled=speed.private!==false||!prefs.suggestions||prefs.zeroNetwork;
    $('onlineSuggestions').checked=!$('onlineSuggestions').disabled&&prefs.onlineSuggestions;
    disclosure.textContent=speed.private?'Private windows keep suggestions offline and skip browsing history.':
      'Live suggestions send partial search text to '+prefs.engine+' as you type, before you press Enter. Changing search engines requires fresh permission.';
  }
  heading('Clock and search position');
  buttons('position',['Raised','Center','Lower']);
  make('p',page,'hint','Ctrl+L opens the address bar even when the search field is hidden.');

  const about=make('details',page,'releaseInfo');
  make('summary',about,'','About ebb');
  make('strong',about,'','ebb 1.0 | Release candidate 1');
  make('p',about,'hint','Windows x64 | Chromium 160.0.8195.45');
  make('p',about,'hint','This preview has no live update service. Use a maintained browser for sensitive activity.');
  make('p',about,'hint','Private windows clear temporary site data when the last private window closes. Downloads and bookmarks remain.');
  make('p',about,'hint','Privacy questions and security reports');
  make('span',about,'contact','dakshhqapps@gmail.com');
  make('p',about,'hint','Leave passwords and browsing data out of reports. See PRIVACY.md in the package for details.');

  group('tabs','Tabs');
  heading('Tab width');
  buttons('tabWidth',['Compact','Standard','Wide']);
  control('tabAlign','Start page alignment',['Left','Center']);
  control('tabPlace','Tab position',['Below address','Above address']);
  control('closeMode','Close buttons',['Active & hover','Always','On hover']);
  control('tabIcons','Show site icons');
  heading('Address bar buttons');
  control('forwardButton','Forward');
  control('bookmarkButton','Bookmark');
  control('musicButton','Music');
  make('p',page,'hint','Narrow windows hide buttons when space runs out. Keyboard shortcuts still work.');

  group('music','Music');
  const demo=make('canvas',page);
  Object.assign(demo,{id:'musicSample',width:672,height:208});
  demo.setAttribute('aria-label','Visualizer preview');
  heading('Visualizer');
  buttons('visual',['Spectrum','Waveform']);
  control('waveColor','Color palette',['Sunset','Aurora','Ice','Accent color']);
  heading('Start page');
  control('mini','Show mini player');
  control('miniWave','Mini player animation');
  make('p',page,'hint','Press Ctrl+M to open the music sidebar on any page. Ctrl+Shift+Space plays or pauses the current track.');

  group('speed','Speed');
  heading('Performance mode');
  const modes=make('div',page,'speedModes');
  modes.setAttribute('role','group');
  modes.setAttribute('aria-label','Performance mode');
  for(const [key,glyph,title,summary] of [
    ['performance','bolt','Performance','Favor the active tab. Keep recent tabs ready.'],
    ['balanced','gauge','Balanced','Save memory while you browse.'],
    ['eco','leaf','Eco','Limit background work and animations.']
  ]){
    const b=make('button',modes,'modeOption');
    b.dataset.mode=key;
    const mark=make('i',b);mark.append(icon(glyph));
    const label=make('span',b);
    make('strong',label,'',title);
    make('small',label,'',summary);
    make('i',b,'choiceDot');
    b.onclick=()=>syncSpeed('setSpeed',{mode:key}).catch(reportIssue);
  }
  heading('Page loading');
  function speedSwitch(key,title){
    const input=make('input',row(title));
    input.id='speed-'+key;input.type='checkbox';input.setAttribute('role','switch');
    input.onchange=()=>syncSpeed('setSpeed',{[key]:input.checked}).catch(e=>{refreshSpeed();reportIssue(e)});
    return input;
  }
  const hints=speedSwitch('hints','Predict connections');
  const hintText=make('p',page,'hint speedHint');
  const blocks=speedSwitch('block','Block ads and trackers');
  make('p',page,'hint speedHint','Blocks known ad and tracking requests, hides ad slots and filters YouTube player ads. Use a site’s ⋯ menu to allow it, then reload.');
  const sites=make('div',page,'speedSites');
  const advanced=make('button',page,'speedAdvanced','Chromium performance settings');
  advanced.append(icon('forward'));
  advanced.onclick=()=>dispatch('performance').catch(reportIssue);
  function refreshSpeed(){
    for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.mode===speed.mode));
    syncSearch();
    hints.disabled=speed.private||speed.mode==='eco'||speed.preloading===0;
    hints.checked=!hints.disabled&&speed.hints;
    hintText.textContent=speed.private?'Private windows skip predictive connections and live suggestions.':
      speed.mode==='eco'?'Eco skips predictive connections.':
      speed.preloading===0?'Preloading is off in Chromium settings.':
      speed.mode==='performance'?'Highlighting a site suggestion or hovering over a saved page can start a connection before you click.':
      'Start connecting when you press a saved page or site suggestion.';
    blocks.checked=speed.block;
    sites.replaceChildren();
    if(speed.allow.length){
      make('h3',sites,'','Allowed sites');
      for(const host of speed.allow){
        const allowed=make('div',sites,'siteRow');
        const name=make('span',allowed,'clip',host);name.title=host;
        const del=button('','x','Remove exception for '+host);
        del.onclick=()=>syncSpeed('removeSite',{host}).catch(reportIssue);
        allowed.append(del);
      }
    }
  }
  window.addEventListener('ebbspeed',refreshSpeed);
  refreshSpeed();

  function syncFields(){
    controls.forEach(update=>update());
    custom.value=prefs.accent;
    custom.classList.toggle('chosen',!palette.querySelector('[aria-pressed=true]'));
    for(const name of ['military','clockSize','clockFont','showDate'])$(name).disabled=!prefs.showClock;
    $('miniWave').disabled=!prefs.mini;
    syncSearch();
    $('motion').disabled=skyEdited;
    $('motion').parentElement.title=skyEdited?'Stars are available with built-in wallpapers':'';
  }
  function confirmReset(show){
    $('prefFoot').hidden=show;
    $('confirmPrefs').hidden=!show;
    if(show)$('keepPrefs').focus();
  }
  $('resetPrefs').onclick=()=>confirmReset(true);
  $('keepPrefs').onclick=()=>{confirmReset(false);$('resetPrefs').focus()};
  $('applyReset').onclick=()=>{
    savePreferences(defaultSettings);
    syncSpeed('setSpeed',{reset:true}).catch(reportIssue);
    choosePage('style');
    $('donePrefs').focus();
  };
  window.addEventListener('ebbsettings',syncFields);
  openCustomization=()=>{
    syncFields();choosePage(section);
    $('sections').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  openCustomization();
};
if(location.hash==='#customize'||location.hash==='#speed'){
  const openSpeed=location.hash==='#speed';
  history.replaceState(null,'','/');
  showPanel('settings');
  if(openSpeed)focusSpeed();
}
function focusSpeed(){
  const target=document.querySelector('[data-section=speed]');
  target.click();target.focus({preventScroll:true});
}
