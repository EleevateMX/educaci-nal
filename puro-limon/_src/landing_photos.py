p='landing/index.html'; s=open(p).read()
rep=[
('''  <div class="art" aria-hidden="true">
    <div class="slice">''','''  <div class="art" aria-hidden="true">
    <img class="photo" src="img/hero.jpg" alt="">
    <div class="slice">'''),
('.hero .art{position:relative;aspect-ratio:1}','.hero .art{position:relative;aspect-ratio:1}\n.hero .photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:28px 160px 28px 28px;box-shadow:0 40px 80px rgba(0,0,0,.4)}'),
('.slice{position:absolute;inset:0;margin:auto;width:88%;aspect-ratio:1;border-radius:50%;background:var(--g);animation:spin 60s linear infinite}','.slice{position:absolute;left:-7%;bottom:-6%;width:30%;aspect-ratio:1;border-radius:50%;background:var(--g);animation:spin 40s linear infinite;box-shadow:0 0 0 10px var(--d)}'),
('.leaf{position:absolute;right:2%;top:0;width:30%}','.leaf{position:absolute;left:17%;bottom:20%;width:9%}'),
('.card .ph{aspect-ratio:4/3;border-radius:12px;display:grid;place-items:center;background:var(--d)}','.card .ph{aspect-ratio:4/3;border-radius:12px;display:grid;place-items:center;background:var(--d);overflow:hidden;position:relative}\n.card .ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .5s}.card:hover .ph img{transform:scale(1.05)}'),
('<li><a href="#exportacion">Exportación</a></li>','<li><a href="#proceso">Proceso</a></li>'),
('<li><a href="#exportacion">Exportación</a></li><li><a href="../index.html">','<li><a href="#proceso">Proceso</a></li><li><a href="../index.html">'),
]
for a,b in rep:
    if a not in s: print("skip:", a[:50]); continue
    s=s.replace(a,b)
for pid,img in [("botella","barra"),("pouch","cocina"),("cubeta","familia"),("garrafa","proceso"),("granel","proceso"),("maquila","hero")]:
    s=s.replace('{id:"%s", name:'%pid,'{id:"%s", img:"%s.jpg", name:'%(pid,img))
s=s.replace('<article class="card"><div class="ph">${slice}</div>','<article class="card"><div class="ph"><img src="img/${p.img}" alt="" loading="lazy"></div>')
proc='''<section id="proceso" style="padding:0"><div class="split">
  <img src="img/proceso.jpg" alt="Máquina exprimiendo limones frescos">
  <div class="split-txt">
    <p class="eyebrow" style="color:var(--g)">Proceso</p>
    <h2 style="font-size:clamp(40px,5vw,68px);font-weight:900;text-transform:uppercase;margin:16px 0 22px">Exprimir.<br>Congelar.<br><span style="color:var(--g)">Nada más.</span></h2>
    <p style="opacity:.85;max-width:460px">Lavamos limón mexicano seleccionado, lo exprimimos a máquina y lo congelamos el mismo día a -18 °C. Sin agua, sin azúcar, sin conservadores. Así conserva el sabor del limón recién cortado durante meses.</p>
    <div class="chips"><span>Sin conservadores</span><span>Sin agua</span><span>Sin azúcar</span><span>Lote y caducidad en cada envase</span></div>
  </div>
</div>
<div class="uses">
  <figure><img src="img/barra.jpg" alt="Bartender usando jugo de limón" loading="lazy"><figcaption><b>Barra</b>Margaritas, micheladas y mixología sin exprimir en el servicio.</figcaption></figure>
  <figure><img src="img/cocina.jpg" alt="Ceviche con jugo de limón" loading="lazy"><figcaption><b>Cocina</b>Ceviches, aguachiles, marinados y aderezos con acidez constante.</figcaption></figure>
  <figure><img src="img/familia.jpg" alt="Jugo de limón congelado en distintas presentaciones" loading="lazy"><figcaption><b>Industria</b>Bebidas, salsas y repostería con ficha técnica por lote.</figcaption></figure>
</div></section>

<section id="mayoreo" class="dark">'''
s=s.replace('<section id="mayoreo" class="dark">',proc,1)
css='''.split{display:grid;grid-template-columns:1fr 1fr;background:var(--ink);color:var(--c)}
.split img{width:100%;height:100%;min-height:520px;object-fit:cover;display:block}
.split-txt{padding:80px 64px;align-self:center}
.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}.chips span{border:1px solid var(--g);color:var(--g);border-radius:99px;padding:8px 14px;font-size:13px;font-weight:600}
.uses{display:grid;grid-template-columns:repeat(3,1fr);background:var(--ink)}
.uses figure{position:relative;margin:0;aspect-ratio:4/5;overflow:hidden}
.uses img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s}.uses figure:hover img{transform:scale(1.05)}
.uses figcaption{position:absolute;left:0;right:0;bottom:0;padding:28px;color:var(--c);background:linear-gradient(transparent,rgba(11,31,23,.92));font-size:15px}
.uses figcaption b{display:block;font:900 30px/1 Archivo,sans-serif;font-stretch:115%;text-transform:uppercase;color:var(--g);margin-bottom:8px}
/* whatsapp flotante */'''
s=s.replace('/* whatsapp flotante */',css,1)
s=s.replace('  footer .wrap{grid-template-columns:1fr}\n}','  footer .wrap{grid-template-columns:1fr}\n  .split,.uses{grid-template-columns:1fr}.split img{min-height:300px}.split-txt{padding:48px 24px}.uses figure{aspect-ratio:4/3}\n}')
open(p,'w').write(s)
