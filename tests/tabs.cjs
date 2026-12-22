const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async({list,wait,attach,api})=>{
  const {cmd,run}=api;
  const ok=(v,title)=>{assert.ok(v,title);console.log('PASS',title)};
  const until=async f=>{for(let i=0;i<50;i++){const v=await f();if(v)return v;await wait(100)}};
  const check=async(q,msg)=>ok(await until(()=>run(q)),msg);
  const names=['Field Notes','Music Library','Travel Journal','Studio Calendar','Reading List'];
  const colors=['#63b9ff','#e085ae','#89e7bf','#fac270','#ceb1ff'];
  const server=require('node:http').createServer((req,res)=>{
    const n=parseInt(req.url.slice(1))||0;
    if(req.url.endsWith('.svg')){
      res.writeHead(200,{'Content-Type':'image/svg+xml'});
      return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="1" y="1" width="30" height="30" rx="8" fill="'+colors[n%5]+'"/><path d="'+['M10 23V9H22M11 16H20','M12 22V11L23 8V19M11 21L8 23M22 18L19 20','M6 23L14 9L19 17L22 13L27 23Z','M8 10H24V24H8ZM8 14H24M12 7V11M20 7V11','M9 9H23M9 16H23M9 23H18'][n%5]+'" fill="none" stroke="#122440" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    }
    res.writeHead(200,{'Content-Type':'text/html'});
    res.end('<!doctype html><title>'+(names[n]||('Page '+n))+'</title><link rel="icon" type="image/svg+xml" href="/'+n+'.svg">');
  });
  server.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));server.unref();
  const base='http://127.0.0.1:'+server.address().port+'/';
  const add=n=>run("request('new',{url:"+JSON.stringify(base+n)+",active:false})");
  const resize=async(width,height)=>{
    await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await wait(350);
  };
  const header=async(name,width)=>fs.writeFileSync('work/tabs-'+name+'.png',Buffer.from((await cmd('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width,height:90,scale:1}})).data,'base64'));
  const mouse=async(type,point,button='left')=>cmd('Input.dispatchMouseEvent',{type,...point,button,buttons:type==='mouseReleased'?0:button==='left'?1:4,clickCount:type==='mouseMoved'?0:1});
  const pos=sel=>run("(()=>{const r=document.querySelector("+JSON.stringify(sel)+").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
  const click=async(sel,button='left')=>{const pt=await pos(sel);await mouse('mousePressed',pt,button);await mouse('mouseReleased',pt,button)};
  const clear="(()=>{const b=e=>e.getBoundingClientRect(),row=b($('tabRow')),plus=b($('newTab')),before=b($('scrollRight').hidden?$('tabStrip').lastElementChild:$('scrollRight'));return all('header [data-action=new]').length===1&&$('tabRow').lastElementChild===$('newTab')&&plus.left>=before.right-.5&&plus.left-before.right<=6&&plus.right<=row.right+.5&&plus.width>=30&&row.top>=b($('bar')).bottom-.5&&b(document.querySelector('.frameBtns')).right<=innerWidth&&row.height>=31})()";
  await resize(1440,900);
  await check("document.activeElement===$('query')&&all('header .stripTab').length===1&&document.querySelector('.selected .tabLabel').textContent==='New tab'",'Start page shows its tab without hovering and keeps search focus');
  await header('single',1440);
  await check(clear,'Plus follows the last tab below the address field');
  await add(0);
  await check("all('.stripTab').length===2",'Second tab opened');
  for(const width of ['compact','wide','normal']){
    await run("savePreferences({tabWidth:'"+width+"',tabAlign:'center'})");
    await check("$('tabStrip').clientWidth>1100&&all('.stripTab').every(t=>t.clientWidth>540)&&$('newTab').offsetLeft>1100",
      'Two tabs fill the row in '+width);
    await check(clear,'Plus follows both tabs in '+width);
  }
  for(let n=1;n<4;n++)await add(n);
  await check("all('header .stripTab').length===5&&all('.tabLabel').at(-1).textContent==='Studio Calendar'",'Background tabs appear in the header');
  await check("all('.tabIcon img').filter(i=>i.complete&&i.naturalWidth>0).length===5","All five tabs show icons");
  await check(clear,'Tab row fits below the navigation controls');
  await check("$('scrollLeft').hidden&&$('scrollRight').hidden&&$('tabStrip').scrollWidth===$('tabStrip').clientWidth",'All five titles fit without scrolling');
  await header('wide',1440);await api.snap('home-wide');
  await resize(2048,1228);await header('large',2048);
  await check(clear,'Wide-screen layout');
  await resize(504,740);
  await check(clear,'Compact layout keeps the whole frame accessible');
  await check("!$('scrollRight').hidden&&!$('scrollRight').disabled",'Compact tabs scroll');
  await header('small',504);
  await click('#scrollRight');
  await check("$('tabStrip').scrollLeft>10",'Compact scroll button responds');
  await check(clear,'Plus stays visible to the right while the row scrolls');
  await resize(1440,900);
  const from=await pos('.stripTab:first-child .pickTab'),to=await pos('.stripTab:nth-child(4) .pickTab');
  await mouse('mousePressed',from);await mouse('mouseMoved',to);await wait(120);await mouse('mouseReleased',to);
  await check("request('tabs').then(ts=>ts[3].active&&all('.stripTab')[3].classList.contains('selected'))",'Reorder active tab through start-page header');
  await click('.stripTab:nth-child(3) .closeTab');
  await check("all('.stripTab').length===4&&!$('tabStrip').textContent.includes('Travel Journal')",'Header close button removes the right tab');
  await click('.stripTab:nth-child(4) .pickTab','middle');
  await check("all('.stripTab').length===3&&!$('tabStrip').textContent.includes('Studio Calendar')",'Middle-click closes a tab');
  await check(clear,'Plus follows the last tab after closing tabs');
  await click('.stripTab:nth-child(1) .pickTab');
  await check('document.hidden','Header click switches to website');
  const first=await attach((await list()).find(t=>t.url===base+'0'));
  await first.run("document.title='Updated field notes'");
  await first.cmd('Page.bringToFront');await wait(250);
  await cmd('Page.bringToFront');
  await check("!document.hidden&&$('tabStrip').textContent.includes('Updated field notes')&&all('.stripTab')[2].classList.contains('selected')",'Titles refresh when returning from a website');
  const focusTest=async()=>{for(const type of ['rawKeyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'A',code:'KeyA',modifiers:10,windowsVirtualKeyCode:65,nativeVirtualKeyCode:65})};
  await focusTest();await wait(600);
  await check("document.hasFocus()&&document.activeElement.matches('header .selected .pickTab')",'Ctrl+Shift+A focuses the header');
  const popup=(await list()).find(t=>t.url.includes('/bar.html?'));
  ok(!popup||await (await attach(popup)).run('document.hidden'),'No visible duplicate floating bar on the start page');
  for(let n=4;n<16;n++)await add(n);
  await check("all('.stripTab').length===15&&!$('scrollRight').hidden",'Many tabs remain reachable');
  await check(clear,'Plus remains available when tabs overflow');
  await click('#newTab');
  await check("request('tabs').then(ts=>ts.length===16&&ts.at(-1).active&&isHome(ts.at(-1).url))",'Clicking the plus beside overflow opens a new active tab');
  server.close();
};
