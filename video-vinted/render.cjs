// Rendu des images : node render.cjs [workers] [start] [end]  (images dans frames/f00000.jpg ...), reprend les images manquantes
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const FPS=30;const NW=+(process.argv[2]||3);const OUT=path.join(__dirname,'frames');fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const launch=()=>chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const b0=await launch();const p0=await b0.newPage({viewport:{width:1080,height:1920}});
 await p0.goto('http://localhost:8765/index.html');await p0.waitForFunction('window.ready===true',null,{timeout:180000});
 const tl=await p0.evaluate(()=>window.timeline());fs.writeFileSync(path.join(__dirname,'build','timeline.json'),JSON.stringify(tl));await b0.close();
 const N=Math.ceil(tl.total*FPS);const s=+(process.argv[3]||0),e=Math.min(N,+(process.argv[4]||N));
 const todo=[];for(let i=s;i<e;i++){if(!fs.existsSync(path.join(OUT,`f${String(i).padStart(5,'0')}.jpg`)))todo.push(i)}
 console.log('images au total',N,'à rendre',todo.length);let done=0;const t0=Date.now();
 await Promise.all([...Array(NW)].map(async(_,w)=>{
  const b=await launch();const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',er=>console.log('ERR',er.message));
  await p.goto('http://localhost:8765/index.html');await p.waitForFunction('window.ready===true',null,{timeout:180000});
  for(let k=w;k<todo.length;k+=NW){const i=todo[k];const b64=await p.evaluate(t=>window.frameAt(t),i/FPS);
   fs.writeFileSync(path.join(OUT,`f${String(i).padStart(5,'0')}.jpg`),Buffer.from(b64,'base64'));done++;
   if(done%100===0)console.log(done+'/'+todo.length,Math.round((Date.now()-t0)/1000)+'s',Math.round((Date.now()-t0)/done)+'ms/img')}
  await b.close()}));
 console.log('terminé en',Math.round((Date.now()-t0)/1000),'s')})();
