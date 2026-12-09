// Kit Propuesta A «Corte»: SVG (con fondo y transparente), PDF vectorial y PNG.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), L = path.join(ROOT, 'logos'), K = path.join(ROOT, 'kit-propuesta-a');
const items = [
  // [archivo origen, nombre en kit, carpeta, ¿tiene fondo?]
  ['propuesta-a-corte.svg',            'puro-limon-logo-electrico-sobre-verde', 'logo', true],
  ['propuesta-a-corte-positivo.svg',   'puro-limon-logo-verde-sobre-crema',     'logo', true],
  ['propuesta-a-corte-mono-crema.svg', 'puro-limon-logo-crema-sobre-verde',     'logo', true],
  ['propuesta-a-corte-mono-oscuro.svg','puro-limon-logo-mono-verde-oscuro',     'logo', false],
  ['propuesta-a-corte-mono-negro.svg', 'puro-limon-logo-mono-negro',            'logo', false],
  ['isotipo.svg',                      'puro-limon-isotipo-app',                'isotipo', true],
  ['isotipo-mono-oscuro.svg',          'puro-limon-isotipo-mono-verde-oscuro',  'isotipo', false],
  ['isotipo-mono-negro.svg',           'puro-limon-isotipo-mono-negro',         'isotipo', false],
  ['isotipo-mono-crema.svg',           'puro-limon-isotipo-mono-crema',         'isotipo', false],
];
const strip = s => s.replace(/(<svg[^>]*>(?:\s*<title>[^<]*<\/title>)?)\s*<rect x="-40" y="-60" width="910" height="250" fill="#[0-9A-Fa-f]+"\/>/, '$1');
const strip2 = s => s.replace(/<rect width="200" height="200" rx="44" fill="#102B20"\/>/, '');
(async () => {
  const b = await chromium.launch();
  for (const d of ['svg','pdf','png','png-transparente']) fs.mkdirSync(path.join(K, d), { recursive: true });
  const variants = [];
  for (const [src, name, kind, bg] of items) {
    const svg = fs.readFileSync(path.join(L, src), 'utf8');
    fs.writeFileSync(path.join(K, 'svg', name + '.svg'), svg);
    variants.push([name, svg, kind, !bg]);
    if (bg) { const t = kind === 'logo' ? strip(svg) : strip2(svg);
      if (t !== svg) { fs.writeFileSync(path.join(K, 'svg', name + '-transparente.svg'), t); variants.push([name + '-transparente', t, kind, true]); } }
  }
  for (const [name, svg, kind, transp] of variants) {
    const vb = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number); const ar = vb[2] / vb[3];
    const W = kind === 'logo' ? 4000 : 2048, H = Math.round(W / ar);
    const html = `<html><head><style>@page{size:${W/10}px ${H/10}px;margin:0}html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style></head><body>${svg}</body></html>`;
    const p = await b.newPage({ viewport: { width: W/4, height: Math.round(H/4) }, deviceScaleFactor: 4 });
    await p.setContent(html);
    await p.screenshot({ path: path.join(K, transp ? 'png-transparente' : 'png', name + '.png'), omitBackground: true });
    await p.pdf({ path: path.join(K, 'pdf', name + '.pdf'), width: (W/10)+'px', height: (H/10)+'px', printBackground: true, pageRanges: '1' });
    await p.close();
  }
  await b.close();
})();
