const {chromium}=require('playwright');const fs=require('fs');const attach=require('./serve.cjs');
const SHOTS={
 a:{who:'ines',char:{ry:0,hy:0,hx:0,hz:.04,open:.22},cam:{p:[0,1.9,1.85],l:[0,1.86,0],f:30}},
 a2:{who:'ines',char:{ry:.35,hy:.3,hx:-.02,hz:.06,open:.2},cam:{p:[.15,1.9,1.85],l:[0,1.86,0],f:30}},
 b:{who:'ines',char:{ry:.1,jacket:true,hy:.05,hx:0},cam:{p:[-.08,1.78,3.3],l:[-.12,1.55,0],f:32}},
};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text().slice(0,200))});
 await attach(p);await p.goto('http://app.local/index.html?rs=2');await p.waitForFunction('window.ready===true',null,{timeout:120000});
 for(const k of (process.argv.slice(2).length?process.argv.slice(2):Object.keys(SHOTS))){const b64=await p.evaluate(c=>window.portrait(c),SHOTS[k]);fs.writeFileSync(`profil/brut_${k}.png`,Buffer.from(b64,'base64'));console.log('ok',k)}
 await b.close()})();
