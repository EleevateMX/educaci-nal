const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = path.resolve(process.argv[2]); const out = process.argv[3];
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  const html = `<body style="margin:0;background:#ddd;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;font:12px sans-serif">` +
    files.map(f => `<div style="background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px"><img src="${f}" style="width:100%;height:240px;object-fit:contain"><div>${f}</div></div>`).join('') + '</body>';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const hf=path.join(dir,'_sheet.html'); fs.writeFileSync(hf, html); await p.goto('file://'+hf); await p.waitForTimeout(500); fs.unlinkSync(hf);
  await p.screenshot({ path: out, fullPage: true }); await b.close();
})();
