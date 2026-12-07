// Prix affichés (annonces observées) sur Vinted, filtre Très bon état : node videos/v12/prices.cjs
const { chromium } = require('playwright');
const Q = ['levis 501','pull ralph lauren','polaire columbia','doudoune the north face','veste carhartt','pull tommy hilfiger','sweat nike'];
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  for (const q of Q) {
    const p = await b.newPage({ viewport:{width:1280,height:900}, locale:'fr-FR' }); const url = `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(q)}&status_ids[]=2`;
    try { await p.goto(url, { waitUntil:'domcontentloaded', timeout:45000 }); await p.waitForTimeout(4500);
      for (let i=0;i<4;i++){ await p.mouse.wheel(0,4000); await p.waitForTimeout(700); }
      const t = await p.evaluate(() => document.body.innerText);
      const main = t.split('Vitrine')[0] + (t.split('Vitrine')[1]||'').split('\n').slice(0).join('\n');
      const pr = [...t.matchAll(/Très bon état\s+([\d\u00a0\u202f ]+,\d{2})[\s\u00a0\u202f]*€/g)].map(m => +m[1].replace(/[\s\u00a0\u202f]/g,'').replace(',','.')).sort((a,c)=>a-c);
      const n = pr.length, med = n ? (n%2 ? pr[(n-1)/2] : (pr[n/2-1]+pr[n/2])/2) : 0, q1 = pr[Math.floor(n*.25)], q3 = pr[Math.floor(n*.75)];
      const res = (t.match(/(\d+\+?) resultats|(\d+\+?) résultats/)||[])[0];
      console.log(JSON.stringify({ q, url, res, n, min: pr[0], q1, med, q3, max: pr[n-1] }));
    } catch(e) { console.log(q, 'ERREUR', e.message.slice(0,200)); }
    await p.close();
  }
  await b.close();
})();
