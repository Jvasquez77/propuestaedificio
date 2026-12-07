/* Torre Pliegue · FUENTE ÚNICA DE DATOS
   Edita CONFIG y PROGRAMA: el 3D, la lista, los KPIs, los totales y las cifras del texto
   se derivan de aquí. Después ejecuta `npm run prerender` para que el HTML que se sirve
   (SEO y respaldo sin JavaScript) muestre las mismas cifras.
   Este módulo no toca el DOM: lo usan el navegador y las herramientas de Node. */

export const CONFIG = {
  alturaTotal: 175,
  /* perfil de hoja: semiancho (m) según la altura h (m) */
  semiancho: h => { const t = h / 175; return t <= .3 ? 18 + 9 * Math.sin(Math.PI / 2 * t / .3) : 27 * Math.pow(Math.max(0, Math.cos(Math.PI / 2 * (t - .3) / .7)), .45); },
  /* semifondo (m): de 15 en la base a 12 arriba */
  semifondo: h => 15 - 3 * h / 175,
  losa: .45,
  retiro: .7
};

export const PROGRAMA = [
  { id: 'lobby', nombre: 'Lobby', niveles: 1, ppp: 7.5, ocupable: false, color: '#d9a441', luz: '#ffe2a8', nota: 'Doble altura: acceso y recepción' },
  { id: 'oficinas', nombre: 'Oficinas', niveles: 12, ppp: 4.0, ocupable: true, color: '#3d6ee0', luz: '#dfe9ff', nota: 'Falso techo profundo y piso técnico' },
  { id: 'tecnico', nombre: 'Piso técnico', niveles: 1, ppp: 5.0, ocupable: false, color: '#b3b6bc', luz: '#000000', celosia: true, nota: 'Climatización, bombas y transferencia' },
  { id: 'amenidades', nombre: 'Amenidades y piscina', niveles: 1, ppp: 5.0, ocupable: true, color: '#22a99a', luz: '#9ff3e8', nota: 'Piscina, gimnasio y áreas sociales' },
  { id: 'hotel', nombre: 'Hotel', niveles: 14, ppp: 3.4, ocupable: true, color: '#dd6a5c', luz: '#ffd3a0', nota: 'Habitaciones' },
  { id: 'apartamentos', nombre: 'Apartamentos', niveles: 16, ppp: 3.3, ocupable: true, color: '#7a5cc8', luz: '#ffe0b0', nota: 'Niveles con mejores vistas' },
  { id: 'corona', nombre: 'Máquinas y corona', niveles: 0, altura: 9.1, ocupable: false, color: '#c9c2b7', luz: '#fff1d6', corona: true, nota: 'Cuarto de ascensores y remate' }
];

/* ---------- geometría de planta ---------- */
export const plan = (a, b) => [[-a, 0], [-.5 * a, b], [0, 1.1 * b], [.5 * a, b], [a, 0], [.5 * a, -b], [0, -1.1 * b], [-.5 * a, -b]];
export const areaOf = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length]; s += a * d - c * b; } return Math.abs(s) / 2; };

/* ---------- formato es-CO: miles con punto, decimales con coma ---------- */
export const num = (v, d = 0) => { const s = v.toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return s.join(','); };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- derivar niveles, cotas, áreas y totales ---------- */
export function derivar(config = CONFIG, programa = PROGRAMA) {
  const usos = programa.map(p => ({ ...p }));
  const pisos = [];
  let y = 0, n = 1;
  for (const p of usos) {
    p.base = y; p.area = 0;
    if (p.corona) y += p.altura;
    else {
      p.desde = n;
      for (let i = 0; i < p.niveles; i++) {
        const mid = y + p.ppp / 2, a = config.semiancho(mid), b = config.semifondo(mid), area = areaOf(plan(a, b));
        pisos.push({ n, p, y0: y, h: p.ppp, a, b, area });
        p.area += area; y += p.ppp; n++;
      }
      p.hasta = n - 1;
    }
    p.tope = y;
  }
  let am = 0, hm = 0;
  for (let h = 0; h <= y + 1e-9; h += .5) { const a = config.semiancho(h); if (a > am + 1e-9) { am = a; hm = h; } }
  return {
    config, usos, pisos, total: y,
    niveles: pisos.length,
    ocupables: pisos.filter(f => f.p.ocupable).length,
    area: pisos.reduce((s, f) => s + f.area, 0),
    ok: Math.abs(y - config.alturaTotal) <= .05,
    anchoMax: 2 * am, cotaAnchoMax: hm,
    fondoBase: 2 * config.semifondo(0), fondoTope: 2 * config.semifondo(y)
  };
}

export const aviso = d => d.ok ? null : `Torre Pliegue: el programa suma ${d.total.toFixed(2)} m, no ${d.config.alturaTotal} m`;

/* ---------- textos derivados: cada clave llena los elementos [data-tp="clave"] ---------- */
export function textos(d) {
  const u = id => d.usos.find(p => p.id === id);
  const tec = u('tecnico'), amen = u('amenidades'), cor = d.usos.find(p => p.corona);
  const alto = p => p ? (p.corona ? p.altura : p.niveles * p.ppp) : 0;
  return {
    altura: `${num(d.total)} m`,
    niveles: `${d.niveles} niveles`,
    ocupables: `${d.ocupables} ocupables`,
    ocupablesN: `${d.ocupables}`,
    area: `≈ ${num(Math.round(d.area / 100) * 100)} m²`,
    total: `${num(d.total, 1)} m · ${d.niveles} niveles`,
    anchoMax: `${num(d.anchoMax)} m`,
    cotaAnchoMax: `${num(d.cotaAnchoMax, 1)} m`,
    nivelTecnico: tec?.desde ? `${tec.desde}` : '—',
    nivelAmenidades: amen?.desde ? `${amen.desde}` : '—',
    alturaCorona: `${num(alto(cor), 1)} m`,
    tecAmen: `${num(alto(tec) + alto(amen), 1)} m`,
    pppTecnico: `${num(tec?.ppp ?? 0, 1)} m`,
    pppAmenidades: `${num(amen?.ppp ?? 0, 1)} m`,
    fondoBase: num(d.fondoBase),
    fondoTope: num(d.fondoTope)
  };
}

/* ---------- lista "Programa por altura", de la corona al lobby ---------- */
export function listaHTML(d) {
  return [...d.usos].reverse().map(p => {
    const niv = p.corona ? 'sin niveles' : p.niveles === 1 ? `N${p.desde}` : `N${p.desde}–N${p.hasta}`;
    const alt = p.corona ? `${num(p.altura, 1)} m` : p.niveles === 1 ? `${num(p.ppp, 1)} m` : `${p.niveles} × ${num(p.ppp, 1)} m`;
    const area = p.area ? ` · ≈ ${num(Math.round(p.area / 50) * 50)} m²` : '';
    return `<li><button type="button" data-k="${esc(p.id)}" aria-pressed="false"><i style="background:${esc(p.color)}"></i><span class="n">${esc(p.nombre)}</span><span class="h">+${num(p.base, 1)} → +${num(p.tope, 1)}</span><span class="d">${esc(niv)} · ${esc(alt)}${area} · ${esc(p.nota)}</span></button></li>`;
  }).join('\n');
}

/* ---------- tarjeta de información de un piso ---------- */
export const fichaHTML = f => `<b>Nivel ${f.n} · ${esc(f.p.nombre)}</b>Cota +${num(f.y0, 1)} a +${num(f.y0 + f.h, 1)} m · piso a piso ${num(f.h, 1)} m<br>Planta aprox. ${num(Math.round(f.area / 10) * 10)} m² (${num(f.a * 2, 0)} × ${num(f.b * 2.2, 0)} m)`;
