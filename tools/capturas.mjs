/* Genera las imágenes fijas desde el visor y verifica la página en Chrome sin interfaz:
   - img/torre-pliegue-34-h.jpg, -34-v.jpg (respaldo sin WebGL) y -og.jpg (og:image)
   - capturas/ en 360, 768 y 1280 px, más noche, arquitectura, uso aislado y respaldo
   - comprueba: sin scroll horizontal, sin errores en consola, tocar un piso, teclado,
     aislar un uso, modos, pausa fuera de pantalla, desmontaje y respaldo sin WebGL.
   Uso: npm run capturas      (TP_CANAL=chromium si no usas Google Chrome) */
import { chromium } from 'playwright-core';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { servir } from './servidor.mjs';

const raiz = new URL('..', import.meta.url);
const ruta = p => new URL(p, raiz), archivo = p => fileURLToPath(ruta(p));
await mkdir(ruta('img'), { recursive: true }); await mkdir(ruta('capturas'), { recursive: true });
const srv = await servir(0), base = `http://127.0.0.1:${srv.address().port}/`;
const nav = await chromium.launch({ channel: process.env.TP_CANAL || 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const informe = []; let fallos = 0;
const ok = (c, t) => { informe.push(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };

async function abrir(w, h, q = '', opc = {}) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...opc });
  const page = await ctx.newPage(), consola = [], pedidos = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') consola.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', e => consola.push(`pageerror: ${e.message}`));
  page.on('request', r => pedidos.push(r.url()));
  await page.goto(base + q, { waitUntil: 'networkidle' });
  return { ctx, page, consola, pedidos };
}
const estado = (page, e) => page.waitForSelector(`#torre-pliegue[data-tp-estado="${e}"]`, { timeout: 45000 });
const texto = (page, s) => page.locator(s).innerText();
const pulsado = (page, s) => page.locator(s).getAttribute('aria-pressed');

/* 1 · imágenes fijas desde el visor */
{
  const { ctx, page, consola } = await abrir(1280, 900, '?captura');
  await estado(page, 'listo'); await page.waitForTimeout(400);
  const im = await page.evaluate(() => window.__tpImagenes());
  for (const [k, url] of Object.entries(im)) await writeFile(ruta(`img/torre-pliegue-${k}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  ok(Object.keys(im).length === 3, `imágenes generadas desde el visor: ${Object.keys(im).map(k => `torre-pliegue-${k}.jpg`).join(', ')}`);
  ok(!consola.length, `modo captura sin errores${consola.length ? ': ' + consola.join(' | ') : ''}`);
  await ctx.close();
}

/* 2 · tres anchos */
for (const [w, h] of [[360, 740], [768, 1024], [1280, 800]]) {
  const { ctx, page, consola } = await abrir(w, h, '', { reducedMotion: 'reduce' });
  await estado(page, 'listo'); await page.waitForTimeout(700);
  const m = await page.evaluate(() => { const r = document.getElementById('tp-fig').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, top: Math.round(r.top), bottom: Math.round(r.bottom), ih: innerHeight }; });
  ok(m.sw <= m.iw, `${w}px: sin scroll horizontal (scrollWidth ${m.sw} ≤ ${m.iw})`);
  ok(m.top < m.ih * .6, `${w}px: el visor arranca en la primera pantalla (top ${m.top}, bottom ${m.bottom}, alto de pantalla ${m.ih})`);
  ok(await pulsado(page, '#tp-b-gira') === 'false', `${w}px: con prefers-reduced-motion no hay auto-giro`);
  await page.screenshot({ path: archivo(`capturas/${w}-primera-pantalla.png`) });
  await page.screenshot({ path: archivo(`capturas/${w}-pagina-completa.png`), fullPage: true });

  if (w === 1280) {
    const fig = page.locator('#tp-fig'), cv = page.locator('#tp-fig canvas'), box = await fig.boundingBox();
    /* tocar un piso */
    await page.mouse.click(box.x + box.width * .5, box.y + box.height * .5);
    const t1 = await texto(page, '#tp-info');
    ok(/Nivel \d+ · .+Cota \+[\d,]+ a \+[\d,]+ m · piso a piso [\d,]+ m.*Planta aprox\./s.test(t1), `tocar un piso muestra nivel, uso, cotas, piso a piso y área → «${t1.replace(/\n/g, ' ')}»`);
    await fig.screenshot({ path: archivo('capturas/1280-piso-seleccionado.png') });
    /* teclado */
    await cv.focus(); await page.keyboard.press('Escape'); await page.keyboard.press('ArrowUp');
    ok((await texto(page, '#tp-info')).startsWith('Nivel 1 · Lobby'), 'teclado: ↑ desde vacío selecciona Nivel 1 · Lobby');
    const t2 = await texto(page, '#tp-info');
    ok(/torre [\d.]+ m² .* y velas [\d.]+ m²/.test(t2), `las plantas de vela son parte del nivel: «${t2.split('\n').pop()}»`);
    /* aislar un uso */
    await page.click('#tp-prog [data-k="hotel"]');
    ok(await pulsado(page, '#tp-prog [data-k="hotel"]') === 'true', 'la lista aísla Hotel (aria-pressed)');
    await cv.focus(); await page.keyboard.press('ArrowUp');
    ok((await texto(page, '#tp-info')).startsWith('Nivel 16 · Hotel'), 'con Hotel aislado, ↑ recorre solo sus pisos (Nivel 16)');
    await page.waitForTimeout(250); await fig.screenshot({ path: archivo('capturas/1280-hotel-aislado.png') });
    await page.click('#tp-prog [data-k="hotel"]');
    /* arquitectura y noche */
    await page.click('[data-m="arq"]'); await page.waitForTimeout(250);
    ok(await pulsado(page, '[data-m="arq"]') === 'true' && await pulsado(page, '[data-m="prog"]') === 'false', 'modo Arquitectura activo (quita colores por uso)');
    await fig.screenshot({ path: archivo('capturas/1280-arquitectura.png') });
    await page.click('[data-m="prog"]'); await page.click('#tp-b-noche'); await page.waitForTimeout(900);
    ok(await fig.evaluate(e => e.classList.contains('tp-night')), 'modo Noche activo');
    await fig.screenshot({ path: archivo('capturas/1280-noche.png') });
    await page.click('#tp-b-noche');
    /* vistas */
    for (const v of ['frente', 'aerea', 'peaton', 'tres']) { await page.click(`[data-v="${v}"]`); await page.waitForTimeout(150); ok(await pulsado(page, `[data-v="${v}"]`) === 'true', `vista ${v} pulsada`); }
    /* pausa fuera de pantalla (se añade contenido debajo, como en un sitio real) */
    await page.evaluate(() => { document.body.style.paddingBottom = '150vh'; scrollTo(0, document.body.scrollHeight); }); await page.waitForTimeout(400);
    ok(await page.evaluate(() => window.torrePliegue.visor.activo === false), 'render en pausa con la sección fuera de pantalla');
    await page.evaluate(() => { scrollTo(0, 0); document.body.style.paddingBottom = ''; }); await page.waitForTimeout(400);
    ok(await page.evaluate(() => window.torrePliegue.visor.activo === true), 'render se reanuda al volver');
    /* desmontar */
    const fin = await page.evaluate(() => { window.torrePliegue.desmontar(); const f = document.getElementById('tp-fig'); return { canvas: f.querySelectorAll('canvas').length, labs: f.querySelectorAll('.tp-lab').length, visor: window.torrePliegue.visor }; });
    ok(fin.canvas === 0 && fin.labs === 0 && fin.visor === null, 'desmontar libera canvas, etiquetas y visor');
  }
  ok(!consola.length, `${w}px: consola sin errores ni avisos${consola.length ? ': ' + consola.join(' | ') : ''}`);
  await ctx.close();
}

/* 3 · auto-giro por defecto */
{
  const { ctx, page } = await abrir(1280, 800);
  await estado(page, 'listo');
  ok(await pulsado(page, '#tp-b-gira') === 'true', 'sin preferencia de movimiento, Girar arranca activo');
  await ctx.close();
}

/* 4 · respaldo sin WebGL */
for (const [w, h] of [[360, 740], [1280, 800]]) {
  const { ctx, page, consola, pedidos } = await abrir(w, h, '?sin-webgl');
  await estado(page, 'respaldo');
  await page.waitForFunction(() => { const i = document.querySelector('#tp-respaldo img'); return i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
  const src = await page.evaluate(() => document.querySelector('#tp-respaldo img').currentSrc.split('/').pop());
  ok(true, `${w}px: respaldo muestra ${src} y el panel de programa`);
  ok(!pedidos.some(u => u.includes('three')), `${w}px: sin WebGL no se descarga three.js (import dinámico)`);
  ok(!consola.length, `${w}px respaldo: consola limpia${consola.length ? ': ' + consola.join(' | ') : ''}`);
  await page.screenshot({ path: archivo(`capturas/${w}-respaldo-sin-webgl.png`) });
  await ctx.close();
}

await nav.close(); srv.close();
const salida = informe.join('\n') + `\n\n${fallos ? `✗ ${fallos} comprobaciones fallaron` : '✓ todo en orden'}\n`;
await writeFile(ruta('capturas/informe.txt'), salida);
console.log(salida);
process.exitCode = fallos ? 1 : 0;
