/* Escribe en index.html las cifras, la lista y los metadatos derivados de PROGRAMA,
   para que el HTML servido (SEO, vista previa, respaldo sin JavaScript) coincida con el 3D.
   Uso: npm run prerender            (TP_URL=https://midominio.com/torre/ para og:image absoluta) */
import { readFile, writeFile } from 'node:fs/promises';
import { derivar, textos, listaHTML, aviso, esc } from '../js/programa.js';

const archivo = new URL('../index.html', import.meta.url);
const d = derivar(), t = textos(d);
const problema = aviso(d);
if (problema) { console.error(`✗ ${problema}. No se escribió index.html.`); process.exit(1); }

const base = (process.env.TP_URL || '').replace(/\/?$/, process.env.TP_URL ? '/' : '');
const desc = `Concepto de rascacielos de uso mixto de ${t.altura}, ${t.niveles} (${t.ocupables}) y ${t.area} de área bruta, nacido de una escultura de papel plegado, con dos velas habitables y estructurales. Explora el modelo 3D por usos y alturas.`;
const head = [
  `<title>Torre Pliegue · ${esc(t.altura)}</title>`,
  `<meta name="description" content="${esc(desc)}">`,
  `<meta property="og:title" content="Torre Pliegue · ${esc(t.altura)}">`,
  `<meta property="og:description" content="${esc(desc)}">`,
  `<meta property="og:image" content="${esc(base)}img/torre-pliegue-og.jpg">`,
  `<meta property="og:image:width" content="1200">`,
  `<meta property="og:image:height" content="630">`,
  `<meta property="og:image:alt" content="Torre Pliegue en vista 3/4 con su programa por colores">`,
  `<meta name="twitter:card" content="summary_large_image">`
].join('\n');

let html = await readFile(archivo, 'utf8'), n = 0;
for (const [k, v] of Object.entries(t)) {
  const re = new RegExp(`(<([a-z0-9]+)\\b[^>]*\\sdata-tp="${k}"[^>]*>)[^<]*(</\\2>)`, 'g');
  html = html.replace(re, (_, a, _tag, b) => { n++; return a + esc(v) + b; });
}
html = html.replace(/(<ul\b[^>]*\bid="tp-prog"[^>]*>)[\s\S]*?(<\/ul>)/, (_, a, b) => `${a}\n${listaHTML(d)}\n${b}`);
html = html.replace(/<!--tp:head-->[\s\S]*?<!--\/tp:head-->/, `<!--tp:head-->\n${head}\n<!--/tp:head-->`);
await writeFile(archivo, html);
console.log(`✓ index.html: ${n} cifras, ${d.usos.length} usos en la lista. ${t.total} · ${t.ocupables} · ${t.area}`);
