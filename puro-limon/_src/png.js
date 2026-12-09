const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const L = path.resolve(__dirname, '../logos');
const jobs = [["isotipo.svg",512,512],["propuesta-a-corte.svg",1200,382],["propuesta-a-corte-positivo.svg",1200,382],["propuesta-b-caracter.svg",900,780],["propuesta-c-sello.svg",800,800],["isotipo.svg",96,96,"firma-isotipo-96.png"],["propuesta-a-corte-positivo.svg",440,140,"firma-logo-440.png"]];
(async () => { const b = await chromium.launch(); const tmp = path.join(L, '_p.html');
  for (const [f,w,h,out] of jobs) { const p = await b.newPage({ viewport:{width:w,height:h} });
    fs.writeFileSync(tmp, `<body style="margin:0"><img src="${f}" style="width:100vw;height:100vh;object-fit:contain;display:block">`);
    await p.goto('file://' + tmp); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(L, 'png', out || f.replace('.svg', '.png')), omitBackground:true }); await p.close(); }
  fs.unlinkSync(tmp); await b.close(); })();
