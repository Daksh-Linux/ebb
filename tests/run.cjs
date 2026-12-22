const cp=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]),mode=process.argv[3];
const native=true,bench=false,reopening=mode==='prefsRestart';
const screen=['--screen-info={2560x1600}'];
fs.mkdirSync('work',{recursive:true});
const profile=reopening?fs.readFileSync('work/testprefs-profile.txt','utf8'):fs.mkdtempSync(path.resolve('work/profile-'));
if(path.dirname(profile)!==path.resolve('work')||!/^profile-[a-z0-9]+$/i.test(path.basename(profile)))throw Error('Expected a test profile');
if(!reopening){
  fs.mkdirSync(path.join(profile,'Default'));
  fs.writeFileSync(path.join(profile,'Default','Preferences'),JSON.stringify({NewTabPage:{FooterVisible:false}}));
}
if(mode==='prefs')fs.writeFileSync('work/testprefs-profile.txt',profile);
const browser=cp.spawn(path.join(root,'engine/chrome.exe'),[
 ...(mode==='typing'?['--log-net-log='+path.join(profile,'typing-network.json')]:[]),
 '--remote-debugging-pipe',...(process.argv.includes('visible')?[]:['--headless=new']),...screen,...(process.argv.includes('states')?['--screen-info={1920x1080 workAreaBottom=48}']:[]),'--window-size=2048,1232','--mute-audio',
 '--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--ebb-edge','--disable-extensions',
 ...(mode==='newtab'?[]:['--start-fullscreen'])
],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:!process.argv.includes('visible')});
let seq=0,pending=new Map(),messages='',errors=[],traceEnd;

browser.stderr.on('data',d=>fs.appendFileSync(process.argv.includes('diag')?'work/diag.txt':'work/browser.log',d));
browser.on('exit',code=>{
  console.log('Close',code);
  if(code!==0)process.exit(1);
  if(mode==='typing'&&!errors.length){
    const log=JSON.parse(fs.readFileSync(path.join(profile,'typing-network.json'),'utf8'));
    require('./typing.cjs').checkNetwork(log);
  }
  process.exitCode=errors.length?1:0;
});
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data',d=>{
  const parts=(messages+d).split('\0');messages=parts.pop();
  for(const part of parts){const obj=JSON.parse(part);
    if(obj.id){const req=pending.get(obj.id);pending.delete(obj.id);if(!req)continue;if(obj.error)req.reject(Error(JSON.stringify(obj.error)));else req.resolve(obj.result)}
    else if(obj.method==='Runtime.exceptionThrown'){const err=obj.params.exceptionDetails;errors.push(err.text);console.log('JS',err.exception?.description||err.text);if(process.argv.includes('sitecheck'))console.log('Failed fetch source',err.url?.split('?')[0],err.stackTrace?.callFrames?.slice(0,2).map(f=>f.url.split('?')[0]))}
    else if(obj.method==='Runtime.consoleAPICalled'&&obj.params.type!=='debug')console.log('Console',obj.params.args.map(a=>a.value??a.description).join(' ').slice(0,200));
  }
});
const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});
  browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
  setTimeout(()=>{if(pending.delete(id))reject(Error('timeout '+method))},native&&method==='Browser.getVersion'?60000:15000).unref();
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const list=async()=> (await call('Target.getTargets')).targetInfos;
const show=async()=>console.log((await list()).map(t=>[t.type,t.title?.slice(0,40),t.url.slice(0,95)]));
async function attach(target){
  const session=(await call('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId;
  const cmd=(method,params)=>call(method,params,session);
  await cmd('Runtime.enable');
  const run=async expression=>{
    const v=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description??v.exceptionDetails.text);
    return v.result.value;
  };
  const snap=async name=>fs.writeFileSync('work/'+name+'.png',Buffer.from((await cmd('Page.captureScreenshot',{format:'png'})).data,'base64'));
  return {cmd,run,snap,session,target};
}
(async()=>{
  try{
    console.log('Engine',(await call('Browser.getVersion')).product);
    await wait(bench?1550:native?3000:1600);if(!bench)await show();
    let target=(await list()).find(t=>t.type==='page'&&['chrome://newtab/','chrome://ebb/'].includes(t.url));
    if(!target){throw Error('Start page not found')}
    const api=await attach(target),{run,cmd,snap}=api;
    const test = {prefs:'prefs',prefsRestart:'prefs',suggest:'suggest',hometabs:'tabs',newtab:'newtab',privacy:'privacy',typing:'typing',media:'media'}[mode];
    if(!test)throw Error('Unknown test');
    await require('./'+test+'.cjs')({call,list,show,wait,attach,api,profile,reopening});
    if(errors.length)throw Error('renderer errors');
  }catch(e){errors.push(e);console.error(e.stack)}
  finally{await call('Browser.close').catch(()=>{});setTimeout(()=>browser.kill(),2000).unref()}
})();

