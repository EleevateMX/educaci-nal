// Exporta cada SVG de /imprenta a PDF vectorial al tamaño exacto (incluye sangrado).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, process.argv[2] || '../imprenta');
(async () => { const b = await chromium.launch();
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
    const svg = fs.readFileSync(path.join(dir, f), 'utf8');
    const w = svg.match(/width="([\d.]+)mm"/)[1], h = svg.match(/height="([\d.]+)mm"/)[1];
    const p = await b.newPage();
    await p.setContent(`<style>@page{size:${w}mm ${h}mm;margin:0}html,body{margin:0}svg{display:block}</style>${svg}`);
    await p.pdf({ path: path.join(dir, f.replace('.svg', '.pdf')), width: w + 'mm', height: h + 'mm', printBackground: true, pageRanges: '1' });
    await p.close(); }
  await b.close(); })();
