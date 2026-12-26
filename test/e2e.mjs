// Two separate browser contexts, drawing with real pointer events.
import {browser,serve,URL0} from './lib.mjs';import {sketches} from './sketches.mjs';import fs from 'fs';
const out=new URL('./out/',import.meta.url).pathname,shots=new URL('../shots/',import.meta.url).pathname;let fail=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fail++};
let sv=await serve({GRACE:'1500'});const b=await browser(),errs=[];
const person=async(o={})=>{const x=await b.newContext({viewport:{width:1280,height:860},...o}),g=await x.newPage();g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>m.type()==='error'&&errs.push(m.text()));return g};
const sketch=async(g,d)=>{const r=await g.locator('.sheet canvas').boundingBox();const P=p=>[r.x+Math.max(1,Math.min(999,p[0]))/1000*r.width,r.y+Math.max(1,Math.min(999,p[1]))/1000*r.height];for(const s of d){await g.mouse.move(...P(s[0]));await g.mouse.down();const k=Math.max(1,Math.ceil(s.length/40));for(let i=1;i<s.length;i+=k)await g.mouse.move(...P(s[i]));await g.mouse.move(...P(s.at(-1)));await g.mouse.up()}};
const pick=async(g,a,n)=>{await g.getByRole('radio',{name:a}).click();if(n)await g.locator('#name').fill(n);await g.locator('#ok').click()};
const start=async(A)=>{await A.goto(URL0);await A.click('#friend');await A.waitForFunction(()=>__half.S.room);return URL0+'with/'+await A.evaluate(()=>__half.S.room)};
const only=process.argv[2];
try{
if(!only||only==='pairs'){
const pairs=[['person','cat','trips','steals'],['scribble','dot','runs in','hides'],['letters','huge','flies','bows'],['tiny','car','dances','trips'],['fish','blob','steals','sneezes'],['bird','robot','sneezes','dances'],['line','spider','hides','flies'],['face','person','bows','runs in']];
for(const [i,[p,q,x,y]] of pairs.entries()){
 const A=await person(),B=await person(i%2?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{});const link=await start(A);await B.goto(link);if(i===1)await B.screenshot({path:out+'invited.png'});await B.click('text=Draw my half');
 await sketch(A,sketches[p]);await A.click('#done');await pick(A,x,i?'':'Oswald');
 await A.waitForFunction(()=>__half.S.sent);const leak=await B.evaluate(()=>JSON.stringify(__half.S).length);if(i===0){ok(leak<400,'the second person has received nothing of the first drawing ('+leak+' bytes of state)');await A.waitForSelector('text=drawing.');await A.screenshot({path:out+'waiting.png'})}
 await sketch(B,sketches[q]);if(i===1)await B.screenshot({path:out+'draw-phone.png'});await B.click('#done');if(i===1){await B.waitForTimeout(700);await B.screenshot({path:out+'choose-phone.png'})}await pick(B,y);
 await Promise.all([A,B].map(g=>g.waitForFunction(()=>__half.S.screen==='film',null,{timeout:6000})));const [fa,fb]=await Promise.all([A,B].map(g=>g.evaluate(()=>JSON.stringify(__half.S.film))));ok(fa===fb,`${p} ${x} + ${q} ${y}: both see the same film`);
 if(i<6){const c0=Date.now();await A.locator('.scenes button').nth(i).click();const c1=Date.now();await B.waitForFunction(i=>__half.S.film.scene===i,i,{timeout:20000}).catch(async e=>{console.log('stuck',await A.evaluate(()=>[__half.S.film.scene,__half.S.friend,__half.S.screen]),await B.evaluate(()=>[__half.S.film.scene,__half.S.friend,__half.S.screen]));throw e});console.log('     scene change: click',c1-c0,'ms, friend follows after',Date.now()-c1,'ms');
  const t=Date.now();await A.click('#save');await A.waitForFunction(()=>__half.S.file,null,{timeout:90000});const f=await A.evaluate(async()=>{const f=__half.S.file,u=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return [f.name,btoa(s)]});fs.writeFileSync(out+f[0],Buffer.from(f[1],'base64'));console.log('     exported',f[0],(fs.statSync(out+f[0]).size/1e6).toFixed(2),'MB in',((Date.now()-t)/1000).toFixed(1),'s');}
 if(i===0){await A.click('#again');await A.waitForTimeout(3300);await A.screenshot({path:out+'film.png'})}if(i===1){await B.waitForTimeout(5000);await B.screenshot({path:out+'film-phone.png'})}
 await A.context().close();await B.context().close();
}}
if(!only||only==='edges'){
 let A=await person();let link=await start(A);
 await A.evaluate(()=>{const n=performance.now.bind(performance);window.__skip=0;performance.now=()=>n()+window.__skip});
 // empty: put ink down, undo it, let the clock run out
 await sketch(A,sketches.dot);await A.click('#undo');await A.evaluate(()=>window.__skip=31000);await A.waitForSelector('text=nothing on the paper');ok(await A.locator('#done').isDisabled(),'empty paper at time-up: asks for another go, cannot continue');
 // server refuses an empty or malformed half
 ok(await A.evaluate(()=>new Promise(r=>{const w=new WebSocket('ws://'+location.host+'/ws');let n=0;w.onopen=()=>w.send('{"t":"make"}');w.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='seat'){for(const h of [{action:'trips',strokes:[]},{action:'trips',strokes:[[]]},{action:'explodes',strokes:[[[1,1]]]},{action:'trips',strokes:[[[null,1]]]}])w.send(JSON.stringify({t:'half',half:h}));w.send('junk')}if(m.t==='no'&&++n===4)r(true);if(m.t==='got')r(false)};setTimeout(()=>r(false),2000)})),'server refuses empty and malformed halves');
 // time-up with ink moves on by itself
 await sketch(A,sketches.person);await A.evaluate(()=>window.__skip+=31000);await A.waitForSelector('text=what does it do');ok(true,'time-up with a drawing moves on by itself');await pick(A,'bows');
 // friend joins, then leaves mid-drawing
 let B=await person();await B.goto(link);await B.click('text=Draw my half');await A.waitForSelector('text=drawing.');
 let C=await person();await C.goto(link);await C.waitForSelector('text=Somebody got here first');ok(true,'a third person is turned away');
 await B.context().close();await A.waitForSelector('text=gone quiet');await A.waitForSelector('text=They left.',{timeout:5000});ok(await A.locator('#self').isVisible(),'friend leaves: told so, offered the link again or to finish alone');await A.screenshot({path:out+'left.png'});
 await C.goto(link);await C.click('text=Draw my half');ok(true,'someone else can take the empty seat');await sketch(C,sketches.fish);await C.click('#done');await pick(C,'flies');await A.waitForFunction(()=>__half.S.screen==='film');ok(true,'and the film plays');
 await C.context().close();await A.waitForTimeout(300);await A.locator('.scenes button').nth(2).click();await A.waitForFunction(()=>__half.S.film.scene===2);ok(true,'friend leaves during the film: the other can still change scene');
 // reload while waiting keeps the seat
 A=await person();link=await start(A);await sketch(A,sketches.cat);await A.click('#done');await pick(A,'hides');await A.waitForFunction(()=>__half.S.sent);await A.reload();await A.waitForSelector('text=Your half is done');ok(true,'reload while waiting keeps your half');
 // slow line: every message takes 2.5 s each way, and the first connection dies while sending
 B=await person();let n=0;await B.routeWebSocket(/\/ws/,w=>{const k=n++;const s=w.connectToServer();w.onMessage(m=>{if(k===0&&String(m).includes('"half"'))return w.close();setTimeout(()=>s.send(m),2500)});s.onMessage(m=>setTimeout(()=>w.send(m),2500))});
 await B.goto(link);await B.click('text=Draw my half',{timeout:9000});await sketch(B,sketches.robot);await B.click('#done');await pick(B,'sneezes');await B.waitForSelector('text=Sending your half');await B.screenshot({path:out+'slow.png'});const t=Date.now();await Promise.all([A,B].map(g=>g.waitForFunction(()=>__half.S.screen==='film',null,{timeout:30000})));ok(n===2,`slow line that drops mid-send: reconnected (${n} connections), half resent, film played after ${((Date.now()-t)/1000).toFixed(1)} s`);
 // server gone: finish alone
 A=await person();await start(A);await sketch(A,sketches.blob);await A.click('#done');sv.kill();await A.waitForTimeout(300);await pick(A,'dances');await A.waitForSelector('text=Draw the other half myself');ok(true,'server dies: drawing kept, can finish alone');await A.click('#self');await sketch(A,sketches.dot);await A.click('#done');await pick(A,'trips');await A.waitForFunction(()=>__half.S.screen==='film');ok(true,'and does, with no server');sv=await serve();
 // same device, keyboard only
 A=await person();await A.goto(URL0);await A.focus('#here');await A.keyboard.press('Enter');for(const k of [0,1]){await A.focus('.sheet canvas');await A.keyboard.press('Space');for(const d of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'])for(let i=0;i<4;i++)await A.keyboard.press('Shift+'+d);await A.keyboard.press('Space');await A.focus('#done');await A.keyboard.press('Enter');await A.waitForSelector('.acts');await A.focus('.acts [aria-checked=true]');await A.keyboard.press('ArrowRight');await A.focus('#ok');await A.keyboard.press('Enter');if(!k){ok(!(await A.locator('.sheet').count()),'pass screen hides the first drawing');await A.focus('.mid button');await A.keyboard.press('Enter')}}await A.waitForFunction(()=>__half.S.screen==='film');ok(true,'whole thing done by keyboard on one device');
 // reduced motion
 A=await person({reducedMotion:'reduce'});await A.goto(URL0);await A.waitForTimeout(500);const h=()=>A.evaluate(()=>document.querySelector('canvas').toDataURL().length);const h1=await h();await A.waitForTimeout(700);ok(h1===await h(),'reduced motion: the sample holds still');
 for(const [w,hh] of [[360,640],[390,844],[1280,800]]){await A.setViewportSize({width:w,height:hh});ok(await A.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scroll at ${w}`)}
}
if(!only||only==='shots'){const A=await person();await A.goto(URL0);await A.waitForTimeout(5600);await A.screenshot({path:out+'home.png'});const B=await person({viewport:{width:390,height:844},deviceScaleFactor:2});await B.goto(URL0);await B.waitForTimeout(5600);await B.screenshot({path:out+'home-phone.png'})}
}catch(e){fail++;console.log('FAIL',e.message.slice(0,700))}
ok(!errs.filter(e=>!/WebSocket|ERR_CONNECTION/.test(e)).length,'no page errors '+[...new Set(errs)].slice(0,4).join(' | '));await b.close();sv.kill();console.log(fail?fail+' failed':'all passed');process.exit(fail?1:0)
