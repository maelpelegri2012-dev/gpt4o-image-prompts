// Rend les visuels de profil (SVG -> PNG 1080x1080). Usage : node profil_render.cjs a b c
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:1080,height:1080},deviceScaleFactor:1});
 for(const k of process.argv.slice(2)){await p.goto('file://'+path.join(__dirname,'profil','design.html')+'#'+k);await p.waitForTimeout(250);
  await p.screenshot({path:path.join(__dirname,'profil',`photo_${k}.png`),clip:{x:0,y:0,width:1080,height:1080}});console.log('ok',k)}
 await b.close()})();
