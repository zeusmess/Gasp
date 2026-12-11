// Deterministic frame renderer: node src/render.mjs --from 0 --to 54 --fps 30 --scale 1 --out renders/x.mp4 [--sheet] [--cols 6]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const a = Object.fromEntries(process.argv.slice(2).reduce((acc,v,i,arr)=>{ if(v.startsWith('--')) acc.push([v.slice(2), arr[i+1] && !arr[i+1].startsWith('--') ? arr[i+1] : true]); return acc; },[]));
const from=+(a.from??0), to=+(a.to??54), fps=+(a.fps??30), scale=+(a.scale??1), out=a.out??'renders/out.mp4';
const W=Math.round(1080*scale), H=Math.round(1920*scale);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport:{width:1080,height:1920}, deviceScaleFactor:scale });
page.on('pageerror', e=>console.error('PAGE ERROR', e.message));
await page.goto('file://'+path.resolve('src/index.html'));
await page.evaluate(()=>window.ready);
const n=Math.round((to-from)*fps);
fs.mkdirSync(path.dirname(out),{recursive:true});
let ff;
if(a.sheet){
  const cols=+(a.cols??6), rows=Math.ceil(n/cols);
  ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-i','-','-vf',`drawtext=text='%{pts\\:hms}':x=8:y=h-th-8:fontsize=${Math.round(28*scale*2)}:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rows}:padding=4`,'-frames:v','1','-q:v','3',out],{stdio:['pipe','inherit','inherit']});
} else {
  ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-r',String(fps),out],{stdio:['pipe','inherit','inherit']});
}
const t0=Date.now();
for(let i=0;i<n;i++){
  const t=from+i/fps;
  await page.evaluate(t=>window.seek(t), t);
  const buf=await page.screenshot({type:'jpeg',quality:a.sheet?80:95});
  if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
  if(i%150===0) console.log(`frame ${i}/${n} t=${t.toFixed(2)} ${((Date.now()-t0)/1000).toFixed(1)}s`);
}
ff.stdin.end();
await new Promise(r=>ff.on('close',r));
await browser.close();
console.log('done',out,((Date.now()-t0)/1000).toFixed(1)+'s');
