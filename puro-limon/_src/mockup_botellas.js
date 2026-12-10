// Mockup: etiquetas 1 L y 500 mL montadas en botellas PET (vista frontal con sombreado cilíndrico).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '../imprenta/botellas');
const art = f => { const s = fs.readFileSync(path.join(dir, f), 'utf8');
  return s.replace(/^<svg[^>]*>/, '').replace(/<title>.*?<\/title>/, '').replace(/<\/svg>\s*$/, ''); };
// bottle(x, baseY, diam, height, labelY, labelH, artBody, crop[x0,w,h])
function bottle(id, x, base, d, H, ly, lh, body, crop) {
  const r = d / 2, cx = x + r, top = base - H, neck = d * 0.36, sh = top + H * 0.22;
  const p = `M${x} ${base - 8} Q${x} ${base} ${x + 8} ${base} H${x + d - 8} Q${x + d} ${base} ${x + d} ${base - 8}
    V${sh + d * 0.32} C${x + d} ${sh} ${cx + neck / 2 + 4} ${sh - 4} ${cx + neck / 2} ${top + 20} V${top + 8} H${cx - neck / 2} V${top + 20}
    C${cx - neck / 2 - 4} ${sh - 4} ${x} ${sh} ${x} ${sh + d * 0.32} Z`;
  return `<g>
  <ellipse cx="${cx}" cy="${base + 2}" rx="${r * 1.05}" ry="5" fill="#102B20" opacity=".18" filter="url(#bl)"/>
  <path d="${p}" fill="url(#juice)"/>
  <path d="${p}" fill="url(#frost)" opacity=".55"/>
  <rect x="${cx - neck / 2 - 2}" y="${top - 2}" width="${neck + 4}" height="6" rx="1.5" fill="#0B2018"/>
  <rect x="${cx - neck / 2 - 1}" y="${top - 18}" width="${neck + 2}" height="17" rx="2.5" fill="url(#cap)"/>
  ${[...Array(9)].map((_, i) => `<rect x="${cx - neck / 2 + 1 + i * (neck / 9)}" y="${top - 16}" width="0.8" height="13" fill="#000" opacity=".25"/>`).join('')}
  <clipPath id="c${id}"><rect x="${x}" y="${ly}" width="${d}" height="${lh}"/></clipPath>
  <g clip-path="url(#c${id})">
    <svg x="${x}" y="${ly}" width="${d}" height="${lh}" viewBox="${crop[0]} 0 ${crop[1]} ${crop[2]}" preserveAspectRatio="none">${body}</svg>
    <rect x="${x}" y="${ly}" width="${d}" height="${lh}" fill="url(#cyl)"/>
  </g>
  <path d="${p}" fill="url(#cyl2)"/>
  <rect x="${x + d * 0.16}" y="${sh + 6}" width="${d * 0.05}" height="${H * 0.62}" rx="${d * 0.025}" fill="#fff" opacity=".22"/>
  </g>`;
}
const b1 = art('etiqueta-1L-230x95.svg'), b5 = art('etiqueta-500mL-210x80.svg');
const W = 360, Hh = 330;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W * 6}" height="${Hh * 6}">
<defs>
 <radialGradient id="bg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#FFF9EC"/><stop offset="1" stop-color="#F3E7C8"/></radialGradient>
 <linearGradient id="juice" x1="0" x2="1"><stop offset="0" stop-color="#C9D98A"/><stop offset=".5" stop-color="#EEF6C4"/><stop offset="1" stop-color="#B9CB74"/></linearGradient>
 <linearGradient id="frost" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".3" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/></linearGradient>
 <linearGradient id="cap" x1="0" x2="1"><stop offset="0" stop-color="#8FB51A"/><stop offset=".45" stop-color="#D8FF5A"/><stop offset="1" stop-color="#7EA012"/></linearGradient>
 <linearGradient id="cyl" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".18" stop-color="#000" stop-opacity=".12"/>
   <stop offset=".34" stop-color="#fff" stop-opacity=".16"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
 <linearGradient id="cyl2" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
 <filter id="bl"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<rect width="${W}" height="${Hh}" fill="url(#bg)"/>
${bottle('a', 70, 292, 84, 250, 150, 95, b1, [75 - 2, 84, 95])}
${bottle('b', 212, 292, 72, 200, 172, 80, b5, [69 - 1, 72, 80])}
</svg>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W * 4, height: Hh * 4 } });
  await p.setContent(`<body style="margin:0">${svg.replace(`width="${W * 6}" height="${Hh * 6}"`, `width="${W * 4}" height="${Hh * 4}"`)}</body>`);
  await p.screenshot({ path: path.join(dir, 'mockup-botellas.png') }); await b.close(); })();
