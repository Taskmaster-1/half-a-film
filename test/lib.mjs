import {chromium} from 'playwright-core';import fs from 'fs';import {spawn} from 'child_process';
export const PORT=process.env.PORT||'5304',URL0=`http://localhost:${PORT}/`;
export const browser=()=>chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--mute-audio']});
export const serve=async(env={})=>{const p=spawn('bun',['server.js'],{cwd:new URL('..',import.meta.url).pathname,env:{...process.env,PORT,...env},stdio:['ignore','ignore','inherit']});process.on('exit',()=>p.kill());for(let i=0;i<50;i++){try{await fetch(URL0);break}catch{await new Promise(r=>setTimeout(r,100))}}return p};
export const save=(u,f)=>fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
