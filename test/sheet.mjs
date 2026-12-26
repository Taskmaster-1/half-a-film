// contact sheets: node test/sheet.mjs out.jpg,scene,sketchA,actionA,sketchB,actionB[,t0,t1,n,cols,scale] / ...
import {browser,serve,save,URL0} from './lib.mjs';import {sketches} from './sketches.mjs';import fs from 'fs';
export const qd=(c,i)=>JSON.parse(fs.readFileSync(new URL(`./quickdraw/${c}.ndjson`,import.meta.url),'utf8').trim().split('\n')[i]).drawing.map(s=>s[0].map((x,j)=>[x*3+100,s[1][j]*3+100]));
const get=n=>n.includes(':')?qd(n.split(':')[0],+n.split(':')[1]):sketches[n];
const jobs=process.argv.slice(2).join(' ').split(' / ').map(j=>j.split(','));
await serve();const b=await browser(),g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));
try{await g.goto(URL0+'test.html');await g.waitForFunction('window.ready',null,{timeout:8000});
for(const [out,sc,a,x,c,y,t0=0.9,t1=9.9,n=20,cols=5,k=.3] of jobs){const T=Array.from({length:+n},(_,i)=>+t0+(t1-t0)*i/(n-1));const t=Date.now();save(await g.evaluate(([s,T,cols,k])=>sheet(s,T,cols,k),[{a:{strokes:get(a),action:x},b:{strokes:get(c),action:y},scene:+sc},T,+cols,+k]),out);console.log(out,Date.now()-t,'ms')}
}catch(e){console.log(e.message.slice(0,600))}
await b.close();process.exit(0)
