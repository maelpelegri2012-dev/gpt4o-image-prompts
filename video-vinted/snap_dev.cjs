const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const p=await b.newPage({viewport:{width:540,height:960}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('CON',m.text().slice(0,200))});
 await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForFunction('window.ready===true',null,{timeout:90000});
 for(const m of process.argv.slice(3)){const ms=await p.evaluate(m=>window.shot(m),m);console.log(m,Math.round(ms),'ms');fs.writeFileSync(`/tmp/claude-0/t3/dev_${m}.png`,await p.screenshot())}
 await b.close()})();
