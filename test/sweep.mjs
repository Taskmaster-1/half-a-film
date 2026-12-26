// Every scene x every pair of actions, cycling through scripted and real sketches.
import {browser,serve,URL0} from './lib.mjs';import {sketches} from './sketches.mjs';import fs from 'fs';
const qd=(c,i)=>JSON.parse(fs.readFileSync(new URL(`./quickdraw/${c}.ndjson`,import.meta.url),'utf8').trim().split('\n')[i]).drawing.map(s=>s[0].map((x,j)=>[x*3+100,s[1][j]*3+100]));
const D={...sketches};for(const c of ['angel','yoga','cat','dog','bird','fish','car','face'])for(let i=0;i<5;i++)D[c+':'+i]=qd(c,i*7);
await serve();const b=await browser(),g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));await g.goto(URL0+'test.html');await g.waitForFunction('window.ready');
const r=await g.evaluate(async D=>{const names=Object.keys(D),rigs=names.map(n=>buildRig(D[n])),c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');let k=0,films=0,frames=0,ms=0,worst=0;const bad={nan:[],out:[],apart:[],face:[]};
 for(let s=0;s<6;s++)for(const p of ACTIONS)for(const q of ACTIONS){const i=k%names.length,j=(k*7+3)%names.length;k++;const f=makeFilm({a:{rig:rigs[i],action:p},b:{rig:rigs[j],action:q},scene:s,seed:k});films++;const id=[SCENES[s].id,names[i],p,names[j],q].join(' ');
  for(const t of [2.3,2.8,3.3,4.2,f.cues.hitB+.05,5.3,6,6.5,7,7.4,8,8.5,9,9.9]){const t0=performance.now();const o=f.frame(x,t);const d=performance.now()-t0;ms+=d;worst=Math.max(worst,d);frames++;const {SA:a,SB:b,view:v}=o;
   if(![...v,a.top,a.l,a.r,b.top,b.l,b.r,...a.eye,...b.eye].every(Number.isFinite)){bad.nan.push(id+' '+t);break}
   if(t===9.9){for(const S of [a,b]){const w=S.r-S.l,vis=Math.min(S.r,v[1])-Math.max(S.l,v[0]);if(vis<w*.93||S.top<v[2])bad.out.push(id)}const gap=Math.max(a.l,b.l)-Math.min(a.r,b.r);if(gap>12)bad.apart.push(id+' '+(gap|0));if(Math.hypot(a.eye[0]-b.eye[0],a.eye[1]-b.eye[1])<34)bad.face.push(id)}
  }if(films%24===0)await new Promise(r=>setTimeout(r))}
 return {films,frames,avg:ms/frames,worst,...bad}},D);
for(const k of ['nan','out','apart','face']){console.log(k,r[k].length,r[k].slice(0,6))}console.log('films',r.films,'frames',r.frames,'avg ms',r.avg.toFixed(1),'worst',r.worst.toFixed(0));await b.close();process.exit(r.nan.length||r.out.length||r.apart.length||r.films!==384?1:0);
