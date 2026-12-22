const assert=require('node:assert/strict');
module.exports=async({api,call,attach,wait,list})=>{
  assert.equal(await api.run('prefs.onlineSuggestions'),false);
  await api.run("localStorage.setItem('ebb-test','regular')");
  async function isolated(){
    const before=new Set((await list()).map(t=>t.targetId));
    await api.run("request('private')");
    let target;
    for(let i=0;i<60&&!target;i++){
      await wait(100);
      target=(await list()).find(t=>!before.has(t.targetId)&&t.type==='page'&&/^chrome:\/\/(newtab|ebb)\//.test(t.url));
    }
    assert.ok(target,'Expected a new private page');
    assert.notEqual(target.browserContextId,api.target.browserContextId);
    const tab=await attach(target);
    for(let i=0;i<50&&!(await tab.run("typeof prefs!=='undefined'"));i++)await wait(100);
    assert.equal(await tab.run("typeof prefs"),'object');
    assert.equal(await tab.run("localStorage.getItem('ebb-test')"),null);
    await tab.run("showPanel('settings')");
    assert.equal(await tab.run("$('onlineSuggestions').disabled&&$('historySuggestions').disabled&&$('zeroNetwork').checked"),true);
    await tab.run("closePanel()");
    await tab.run("localStorage.setItem('ebb-test','private')");
    assert.equal(await api.run("localStorage.getItem('ebb-test')"),'regular');
    await call('Target.closeTarget',{targetId:target.targetId});
    await wait(1500);
  }
  await isolated(); await isolated();
  console.log('PASS Suggestions default to local and private storage is isolated and cleared on close');
};
