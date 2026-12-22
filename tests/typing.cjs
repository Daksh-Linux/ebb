const assert=require('node:assert/strict');
module.exports=async({api,wait,profile})=>{
  const {run,cmd}=api;
  console.log('Network log',profile);
  const check=async expr=>assert.ok(await run(expr),expr);
  await check('prefs.zeroNetwork&&!prefs.onlineSuggestions&&speed.private===false');
  await run(`window.ops=[];const nativeRequest=request;
    request=(op,d)=>{ops.push(op);return nativeRequest(op,d)};
    speed.mode='performance';speed.hints=true;`);
  async function type(id,text){
    await run("ops=[];$('"+id+"').focus();$('"+id+"').select()");
    await cmd('Input.insertText',{text});
    await wait(330);
  }
  for(const id of ['query','url']){
    await type(id,'you');
    await check("suggestionsOpen()&&$('suggestion-0').innerText.includes('YouTube')");
    await run(`$('suggestion-0').dispatchEvent(new PointerEvent('pointerover',{bubbles:true}))`);
    await wait(160);
    await run(`$('suggestion-0').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
    await check("!ops.includes('hint')&&!ops.includes('suggest')");
    await type(id,'ebbtypingcanary');
    await check("!ops.includes('suggest')");
  }
  for(const [flag,op] of [['tabSuggestions','tabs'],['bookmarkSuggestions','bookmarks'],['historySuggestions','history']]){
    await run("savePreferences({"+flag+":false})");
    await type('query','you');
    await check("!ops.includes('"+op+"')");
    await run("savePreferences({"+flag+":true})");
    await type('query','you');
    await check("ops.includes('"+op+"')");
  }
  await run("savePreferences({onlineSuggestions:true,zeroNetwork:false,popularSuggestions:false})");
  await type('url','you');
  await check("!prefs.onlineSuggestions&&!$('suggestList').innerText.includes('YouTube')");
  await run(`showPanel('settings');document.querySelector('[data-section=home]').click();$('onlineSuggestions').click()`);
  await check("!prefs.onlineSuggestions&&$('liveDisclosure').textContent.includes('before you press Enter')");
  await run("$('cancelSuggestions').click()");
  await check("!prefs.onlineSuggestions");
  await run("$('onlineSuggestions').click();$('allowSuggestions').click();closePanel()");
  await check("prefs.onlineSuggestions&&prefs.suggestionProvider===prefs.engine");
  // Stub only the opted-in provider so the suite never sends a partial query.
  await run("request=(op,d)=>{ops.push(op);return op==='suggest'?Promise.resolve(['example result']):nativeRequest(op,d)}");
  await type('query','example');
  await check("ops.includes('suggest')&&$('suggestList').innerText.includes('example result')");
  await run("savePreferences({engine:'Bing'})");
  await type('query','example');
  await check("!prefs.onlineSuggestions&&!ops.includes('suggest')");
  await run("savePreferences({onlineSuggestions:true,suggestionProvider:'Bing'});ops=[];$('query').select()");
  await cmd('Input.insertText',{text:'pending'});
  await run("savePreferences({zeroNetwork:true})");
  await wait(350);
  await check("!ops.includes('suggest')&&!readPreferences().onlineSuggestions");
  console.log('PASS offline typing, local sources, consent, engine change and revocation');
};

module.exports.checkNetwork=({events,constants})=>{
  assert.ok(events.length,'Expected a populated Chromium network log');
  const names=new Map(Object.entries(constants.logEventTypes).map(([key,id])=>[id,key]));
  for(const {params,type} of events){
    if(!params)continue;
    assert.doesNotMatch(JSON.stringify(params),/ebbtypingcanary/i);
    assert.doesNotMatch(params.url||'',/suggestqueries\.google\.com|google\.com\/complete\/|duckduckgo\.com\/ac\/|bing\.com\/osjson|brave\.com\/api\/suggest|ac\.ecosia\.org/i);
    if(/HOST_RESOLVER|PRECONNECT|CONNECT_JOB|URL_REQUEST/.test(names.get(type)))
      assert.doesNotMatch(JSON.stringify(params),/www\.youtube\.com/i);
  }
  console.log('PASS no test query, suggestion endpoint or YouTube connection in Chromium network log');
};
