const assert=require('node:assert/strict');
module.exports=async({api,attach,list,wait})=>{
const {cmd,run,snap}=api;
const type=async(p,word)=>{for(const k of word){
const key={key:k,code:'Key'+k.toUpperCase(),windowsVirtualKeyCode:k.toUpperCase().charCodeAt(0),nativeVirtualKeyCode:k.toUpperCase().charCodeAt(0)};
await p.cmd('Input.dispatchKeyEvent',{...key,type:'keyDown',text:k,unmodifiedText:k});
await p.cmd('Input.dispatchKeyEvent',{...key,type:'keyUp'})}}
const verify=async(p,word)=>{await type(p,word);await wait(250);const info=await p.run("[document.hasFocus(),document.activeElement.id,$('query').value,suggestionsOpen()]");console.log(word,info);assert.equal(info[2],word)};
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
await run("savePreferences({tabWidth:'compact',theme:'light'})");await wait(800);
await snap('light19');
const layout=await run("[$('tabStrip').clientWidth,$('newTab').offsetLeft,getComputedStyle($('sky')).backgroundImage,getComputedStyle($('timebox')).color]");
console.log(layout);assert.ok(layout[0]>1100&&layout[2].includes('Dawn.png'));
await verify(api,'you');
await run("document.activeElement.blur()");await verify(api,'clear');
await run("savePreferences({showSearch:false});document.activeElement.blur()");await wait(100);
await verify(api,'hidden');
await run("savePreferences({showSearch:true,theme:'dark'});document.activeElement.blur()");
assert.ok(await run("getComputedStyle($('sky')).backgroundImage.includes('Dusk.png')"));
await run("savePreferences({theme:'light'});request('new')");await wait(850);
const target=(await list()).find(t=>t.type==='page'&&t.targetId!==api.target.targetId&&t.url.startsWith('chrome://newtab'));
const other=await attach(target);
console.log('before typing',await other.run("[document.hasFocus(),document.activeElement.id]"));
await verify(other,'fresh');
await other.run("savePreferences({background:'sunset',theme:'light'})");assert.ok(await other.run("getComputedStyle($('sky')).backgroundImage.includes('Dusk.png')"));
console.log('PASS all');}
