/* Torre Pliegue · componente.
   montarTorrePliegue(section) rellena cifras y lista desde PROGRAMA, conecta los controles y
   carga el visor 3D (three.js) solo cuando la sección se acerca a la pantalla.
   Devuelve { datos, visor, desmontar }. */
import { derivar, textos, listaHTML, aviso, fichaHTML, esc } from './programa.js';

const AYUDA = '<b>Toca un piso</b>para ver su nivel, cota, piso a piso y área.';

export function hidratar(root, d) {
  const t = textos(d);
  root.querySelectorAll('[data-tp]').forEach(el => { const v = t[el.dataset.tp]; if (v != null && el.textContent !== v) el.textContent = v; });
  const ul = root.querySelector('#tp-prog');
  if (ul) ul.innerHTML = listaHTML(d);
}

function hayWebGL() {
  try {
    const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl');
    if (!g) return false;
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

const fuenteLista = () => !document.fonts ? Promise.resolve() :
  Promise.race([document.fonts.load('700 64px Archivo').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);

export function montarTorrePliegue(root, { forzarRespaldo = false, captura = false } = {}) {
  if (!root) return null;
  const $ = s => root.querySelector(s);
  const d = derivar();
  const w = aviso(d); if (w) console.warn(w);
  hidratar(root, d);

  const fig = $('#tp-fig'), info = $('#tp-info'), lista = $('#tp-prog');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const estado = { cur: null, prog: true, noche: false };
  let visor = null, vivo = true, io = null;
  const quitar = [];
  const on = (el, ev, fn) => { el.addEventListener(ev, fn); quitar.push(() => el.removeEventListener(ev, fn)); };
  const marcar = (b, v) => b.setAttribute('aria-pressed', String(!!v));
  const marcado = b => b.getAttribute('aria-pressed') === 'true';

  const bg = $('#tp-b-gira'), bn = $('#tp-b-noche'), vistas = [...root.querySelectorAll('[data-v]')], modos = [...root.querySelectorAll('[data-m]')];
  marcar(bg, !reduce);
  const girar = v => { marcar(bg, v); visor?.girar(v); };
  const ficha = f => { info.innerHTML = f ? fichaHTML(f) : AYUDA; };

  on(lista, 'click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    estado.cur = estado.cur === b.dataset.k ? null : b.dataset.k;
    lista.querySelectorAll('button').forEach(x => marcar(x, x.dataset.k === estado.cur));
    visor?.pintar();
    if (estado.cur && innerWidth < 960) fig.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  });
  modos.forEach(b => on(b, 'click', () => { estado.prog = b.dataset.m === 'prog'; modos.forEach(x => marcar(x, x === b)); visor?.pintar(); }));
  on(bn, 'click', () => { estado.noche = !estado.noche; marcar(bn, estado.noche); fig.classList.toggle('tp-night', estado.noche); visor?.pintar(); });
  on(bg, 'click', () => girar(!marcado(bg)));
  vistas.forEach(b => on(b, 'click', () => { girar(false); vistas.forEach(x => marcar(x, x === b)); visor?.vista(b.dataset.v); }));

  function respaldo(texto) {
    root.dataset.tpEstado = 'respaldo';
    $('#tp-msg')?.remove();
    $('#tp-respaldo').hidden = false;
    $('.tp-bar').hidden = true;
    $('#tp-hint').textContent = 'Vista fija en 3/4. La lista muestra el programa completo por altura.';
    lista.querySelectorAll('button').forEach(b => { b.disabled = true; });
    info.innerHTML = `<b>Vista estática</b>${esc(texto)}`;
  }

  async function cargar() {
    root.dataset.tpEstado = 'cargando';
    try {
      const [{ crearVisor }] = await Promise.all([import('./visor.js'), fuenteLista()]);
      if (!vivo) return;
      const v0 = vistas.find(marcado)?.dataset.v || 'tres';
      visor = crearVisor({ fig, datos: d, estado, reduce, girando: marcado(bg), vistaInicial: v0, alGirar: v => marcar(bg, v), alPiso: ficha });
      $('#tp-msg')?.remove();
      root.dataset.tpEstado = 'listo';
      if (captura) (await import('./captura.js')).panelCaptura(visor, d);
    } catch (e) {
      console.warn('Torre Pliegue: no se pudo iniciar el visor 3D.', e);
      if (vivo) respaldo('No se pudo cargar el modelo 3D.');
    }
  }

  if (forzarRespaldo || !hayWebGL()) respaldo('Este navegador no puede mostrar el modelo 3D.');
  else {
    root.dataset.tpEstado = 'espera';
    io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); cargar(); } }, { rootMargin: '600px 0px' });
    io.observe(fig);
  }

  function desmontar() {
    vivo = false; io?.disconnect(); quitar.splice(0).forEach(f => f());
    visor?.destruir(); visor = null;
  }
  return { datos: d, desmontar, get visor() { return visor; } };
}
