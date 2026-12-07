/* Torre Pliegue · imágenes fijas generadas desde el propio visor.
   Se activa con index.html?captura. Produce:
   - img/torre-pliegue-34-h.jpg (1200×900) y img/torre-pliegue-34-v.jpg (720×1000): respaldo sin WebGL
   - img/torre-pliegue-og.jpg (1200×630): og:image
   `npm run capturas` las guarda solas; también se pueden descargar desde el panel. */
import { textos } from './programa.js';

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fondo(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e6ebf1'); gr.addColorStop(.74, '#f8f6f2'); gr.addColorStop(1, '#f8f6f2'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }

export async function imagenes(visor, d) {
  if (document.fonts) await Promise.all(['800 76px Archivo', '500 26px Archivo', '400 18px Archivo'].map(f => document.fonts.load(f).catch(() => {})));
  const out = {};
  for (const [k, w, h] of [['34-h', 1200, 900], ['34-v', 720, 1000]]) {
    const c = lienzo(w, h), g = c.getContext('2d'); fondo(g, w, h); g.drawImage(visor.captura(w, h), 0, 0);
    out[k] = c.toDataURL('image/jpeg', .86);
  }
  /* og:image: texto a la izquierda, modelo a la derecha, franja del programa por altura */
  const W = 1200, H = 630, c = lienzo(W, H), g = c.getContext('2d'), t = textos(d);
  fondo(g, W, H);
  g.drawImage(visor.captura(W, H, { centroX: .74 }), 0, 0);
  const velo = g.createLinearGradient(0, 0, 700, 0);
  velo.addColorStop(0, 'rgba(248,246,242,.94)'); velo.addColorStop(.78, 'rgba(248,246,242,.86)'); velo.addColorStop(1, 'rgba(248,246,242,0)');
  g.fillStyle = velo; g.fillRect(0, 0, 700, H);
  g.fillStyle = '#141414'; g.font = '800 76px Archivo, Arial, sans-serif'; g.fillText('Torre Pliegue', 64, 150);
  g.fillStyle = '#5c5955'; g.font = '500 26px Archivo, Arial, sans-serif';
  ['Rascacielos de uso mixto nacido de', 'una escultura de papel plegado'].forEach((s, i) => g.fillText(s, 66, 204 + i * 36));
  const kpis = [[t.altura, 'altura total'], [t.niveles, t.ocupables], [t.area, 'área bruta aprox.']];
  const anchoDe = ([a, b]) => { g.font = '800 34px Archivo, Arial, sans-serif'; const wa = g.measureText(a).width; g.font = '400 18px Archivo, Arial, sans-serif'; return Math.max(wa, g.measureText(b).width); };
  const anchos = kpis.map(anchoDe), ancho = Math.max(500, anchos.reduce((s, w) => s + w, 0) + 2 * 40);
  const hueco = (ancho - anchos.reduce((s, w) => s + w, 0)) / 2;
  g.fillStyle = '#141414'; g.fillRect(66, 312, ancho, 2);
  let kx = 66;
  kpis.forEach(([a, b], i) => {
    g.fillStyle = '#141414'; g.font = '800 34px Archivo, Arial, sans-serif'; g.fillText(a, kx, 366);
    g.fillStyle = '#5c5955'; g.font = '400 18px Archivo, Arial, sans-serif'; g.fillText(b, kx, 394);
    kx += anchos[i] + hueco;
  });
  let x = 66;
  for (const p of d.usos) { const w = ancho * (p.tope - p.base) / d.total; g.fillStyle = p.color; g.fillRect(x, 470, Math.max(1, w - 2), 14); x += w; }
  g.fillStyle = '#5c5955'; g.font = '400 18px Archivo, Arial, sans-serif'; g.fillText('Programa por altura: lobby → corona', 66, 516);
  out.og = c.toDataURL('image/jpeg', .88);
  return out;
}

export function panelCaptura(visor, d) {
  window.__tpImagenes = () => imagenes(visor, d);
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;right:12px;top:12px;z-index:9;display:flex;flex-wrap:wrap;gap:8px;max-width:calc(100% - 24px);padding:10px;border-radius:8px;background:#141414;color:#fff;font:14px/1.3 Archivo,system-ui,sans-serif';
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Generar imágenes';
  b.style.cssText = 'min-height:44px;padding:0 14px;border-radius:99px;border:0;font:inherit;cursor:pointer';
  b.addEventListener('click', async () => {
    b.disabled = true; b.textContent = 'Generando…';
    const im = await imagenes(visor, d);
    b.remove();
    for (const [k, url] of Object.entries(im)) {
      const a = document.createElement('a'); a.href = url; a.download = `torre-pliegue-${k}.jpg`; a.textContent = `torre-pliegue-${k}.jpg`;
      a.style.cssText = 'color:#fff;padding:12px 6px'; p.append(a);
    }
  });
  p.append(b); document.body.append(p);
}
