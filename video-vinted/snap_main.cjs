const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text().slice(0,300))});
 await p.goto('http://localhost:8765/index.html');await p.waitForFunction('window.ready===true',null,{timeout:120000});
 const tl=await p.evaluate(()=>window.timeline());fs.writeFileSync('/tmp/claude-0/t3/timeline.json',JSON.stringify(tl));
 console.log('total',tl.total,'shots',tl.shots.length);
 const times=process.argv.slice(2).map(Number);
 for(const t of times){const t0=Date.now();const b64=await p.evaluate(t=>window.frameAt(t),t);fs.writeFileSync(`/tmp/claude-0/t3/f_${String(t).replace('.','_')}.jpg`,Buffer.from(b64,'base64'));console.log(t,Date.now()-t0,'ms')}
 await b.close()})();
