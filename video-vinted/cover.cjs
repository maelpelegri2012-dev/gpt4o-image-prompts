const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('http://localhost:8765/index.html');await p.waitForFunction('window.ready===true',null,{timeout:120000});
 const t=+(process.argv[2]||5.6);const b64=await p.evaluate(t=>window.coverAt(t),t);fs.writeFileSync(process.argv[3]||'miniature.png',Buffer.from(b64,'base64'));await b.close()})();
