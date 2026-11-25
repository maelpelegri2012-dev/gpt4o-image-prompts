const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text().slice(0,300))});
 await p.goto('http://localhost:8765/index.html');await p.waitForFunction('window.ready===true',null,{timeout:120000});
 const tl=await p.evaluate(()=>window.timeline());
 const frac=+(process.argv[2]||.6); const only=process.argv[3]?process.argv[3].split(',').map(Number):null;
 for(let i=0;i<tl.shots.length;i++){ if(only&&!only.includes(i))continue; const s=tl.shots[i]; const t=s.t0+(s.t1-s.t0)*frac;
  const b64=await p.evaluate(t=>window.frameAt(t),t);fs.writeFileSync(`/tmp/claude-0/t3/s_${String(i).padStart(2,'0')}.jpg`,Buffer.from(b64,'base64'));}
 console.log('ok',tl.shots.map((s,i)=>`${i}:${s.z[0]}${(s.t1-s.t0).toFixed(1)}`).join(' '));
 await b.close()})();
