/* Torre Pliegue · visor 3D (three.js 0.160.0 + OrbitControls).
   Solo dibuja: la interfaz (botones, lista, tarjeta) vive en torre-pliegue.js y le pasa `estado`.
   crearVisor() devuelve { pintar, vista, girar, captura, destruir, activo }. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { plan, velaPlanta, puntaVela } from './programa.js';

const VISTAS = { tres: [[195, 115, 255], [0, 82, 0]], frente: [[0, 95, 360], [0, 88, 0]], aerea: [[260, 320, 230], [0, 60, 0]], peaton: [[64, 2, 150], [0, 100, 0]] };
const ARCH = '#3b4656';

export function crearVisor({ fig, datos, estado, reduce = false, girando = !reduce, vistaInicial = 'tres', alGirar = () => {}, alPiso = () => {} }) {
  const cfg = datos.config, pisos = datos.pisos, usos = datos.usos;

  /* renderer: si WebGL falla, lanza antes de tocar el DOM */
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const cv = R.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'application');
  cv.setAttribute('aria-label', 'Modelo 3D de la Torre Pliegue');
  cv.setAttribute('aria-describedby', 'tp-hint');
  fig.prepend(cv);

  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 1, 5000);
  const ctr = new OrbitControls(cam, cv);
  Object.assign(ctr, { enableDamping: true, enablePan: false, minDistance: 60, maxDistance: 1000, maxPolarAngle: Math.PI * .495, autoRotate: !!girando, autoRotateSpeed: .45 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9ab98, 1.6); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.4); sun.position.set(-190, 280, 210); sun.target.position.set(0, 60, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 200, bottom: -170, near: 50, far: 900 }); sun.shadow.bias = -.0005;
  S.add(sun, sun.target);

  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const texturas = [];
  function tex(w, h, draw, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texturas.push(t); return t; }
  const mullion = tex(64, 4, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 4); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, 4, 4); }, 1 / 1.6, 1);
  const lamas = tex(64, 4, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, 22, 4); }, 1 / 1.2, 1);
  const claro = hex => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), .42).getHexString();
  const words = 'plegar doblar habitar papel luz sombra arista hoja aire ciudad borde pliegue';
  const letters = tex(1024, 256, g => { g.fillStyle = '#efede9'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#3d3a37'; g.font = '700 64px Archivo, Arial, sans-serif'; const w = words.split(' '); for (let r = 0; r < 3; r++) { let s = ''; for (let i = 0; i < 8; i++) s += w[(r * 4 + i) % w.length] + ' '; g.fillText(s, -r * 70, 70 + r * 82); } }, 1 / 24, 1 / 5);
  const setUV = g => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) + p.getZ(i); uv[i * 2 + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); };
  function prism(pts, h) { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }
  const mats = {}; const reg = (k, m) => { (mats[k] = mats[k] || []).push(m); return m; };
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
  function add(geo, m, parent = S) { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; parent.add(x); return x; }
  function fold(pts, m) { const F = [[0, 2, 3], [2, 1, 3], [1, 0, 3], [0, 1, 2]], pos = []; F.forEach(f => f.forEach(i => pos.push(...pts[i]))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); setUV(g); return add(g, m); }

  /* torre: una losa y un anillo de vidrio por nivel */
  const picks = [];
  for (const f of pisos) {
    const p = f.p;
    if (!mats[p.id]) reg(p.id, std({ color: 0xf5f3ef }));
    add(prism(plan(f.a, f.b), cfg.losa), mats[p.id][0]).position.y = f.y0;
    const gm = reg(p.id, p.celosia ? std({ map: letters, color: 0xdedad4, roughness: .8 }) : std({ map: mullion, color: p.color, roughness: .32, metalness: .05 }));
    gm.userData = { prog: p.color, glow: p.luz, k: .3 + rnd() * .7, cel: !!p.celosia };
    const gl = add(prism(plan(f.a - cfg.retiro, f.b - cfg.retiro), f.h - cfg.losa), gm);
    gl.position.y = f.y0 + cfg.losa; gl.userData.f = f; picks.push(gl);
    /* plantas de vela del mismo nivel: misma losa, mismo vidrio, mismo uso */
    const mid = f.y0 + f.h / 2;
    let vm = gm;
    if (f.velas.length && !p.celosia) { vm = reg(p.id, std({ map: lamas, color: claro(p.color), roughness: .45, metalness: .05 })); vm.userData = { prog: claro(p.color), arq: '#667183', glow: p.luz, k: gm.userData.k }; }
    for (const x of f.velas) {
      add(prism(velaPlanta(x.v, mid, 0, cfg), cfg.losa), mats[p.id][0]).position.y = f.y0;
      const vg = add(prism(velaPlanta(x.v, mid, cfg.retiro, cfg), f.h - cfg.losa), vm);
      vg.position.y = f.y0 + cfg.losa; vg.userData.f = f; picks.push(vg);
    }
  }
  /* corona facetada */
  const cp = usos.find(p => p.corona), top = pisos[pisos.length - 1];
  if (cp && top) {
    const ring = plan(top.a, top.b), apex = [0, cp.tope, 1.2], pos = [];
    for (let i = 0; i < ring.length; i++) { const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length]; pos.push(a, cp.base, b, c, cp.base, d, ...apex); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); setUV(g);
    const cm = reg(cp.id, std({ map: letters, color: 0xe9e5df, side: THREE.DoubleSide })); cm.userData = { cel: true, crown: true }; add(g, cm);
  }
  /* velas habitables: arista estructural de la plaza a la torre y punta maciza sobre la última planta */
  const paper = reg('otros', std({ color: 0xf4f2ee, side: THREE.DoubleSide }));
  const estructura = reg('otros', std({ color: 0xf7f5f1, roughness: .7 }));
  function aguja(base, apex, m) {
    const pos = [];
    for (let i = 0; i < base.length; i++) pos.push(...base[i], ...base[(i + 1) % base.length], ...apex);
    for (let i = 1; i < base.length - 1; i++) pos.push(...base[0], ...base[i + 1], ...base[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); setUV(g); return add(g, m);
  }
  function barra(p0, p1, grosor, m) {
    const A = new THREE.Vector3(...p0), B = new THREE.Vector3(...p1), dir = B.clone().sub(A);
    const x = add(new THREE.BoxGeometry(grosor, dir.length(), grosor), m);
    x.position.copy(A).add(B).multiplyScalar(.5); x.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); return x;
  }
  for (const v of datos.velas) {
    const tip = puntaVela(v, cfg), y0 = v.tope || 0;
    aguja(velaPlanta(v, y0, 0, cfg).map(([x, z]) => [x, y0, z]), tip, paper);
    for (const k of [-1, 1]) {
      const [, o1, o2] = velaPlanta(v, 0, 0, cfg), base = k < 0 ? o1 : o2;
      barra([base[0], 0, base[1]], tip, 1.3, estructura);
    }
  }
  fold([[-12, 7.5, 4], [-10, 7.2, 22], [-12, 4.5, 13], [-90, .3, 42]], paper);
  fold([[12, 7.5, 6], [10, 7.2, 24], [12, 4.5, 15], [70, .3, 52]], paper);
  const plinth = [[-62, -42], [30, -50], [72, -14], [60, 42], [4, 58], [-58, 38]], plm = reg('otros', std({ color: 0xebe7e1 }));
  for (let i = 0; i < 3; i++) { const m = add(prism(plinth, .5), plm); const s = 1 - i * .1; m.scale.set(s, 1, s); m.rotation.y = (i % 2 ? 1 : -1) * .05 * (i + 1); m.position.y = -1.5 + i * .5; }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(320, 96), new THREE.MeshStandardMaterial({ color: 0xdcd6cd, roughness: .95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.5; ground.receiveShadow = true; S.add(ground);
  const treeM = reg('otros', std({ color: 0xfbfaf7 })), ball = new THREE.SphereGeometry(5, 16, 12);
  for (let c = 0, k = 0; c < 30 && k < 400; k++) { const t = rnd() * Math.PI * 2, r = 105 + rnd() * 60, x = Math.cos(t) * r, z = Math.sin(t) * r; if (x < -40 && z > -10 && z < 60) continue; const b = add(ball, treeM); const s = .7 + rnd() * .6; b.scale.setScalar(s); b.position.set(x, -1.5 + 4 + 5 * s, z); c++; }

  /* etiquetas de uso junto a la silueta (decorativas: la lista ya da la información) */
  const alcance = y => Math.max(cfg.semiancho(y), ...datos.velas.filter(v => y < (v.tope || 0)).map(v => Math.abs(velaPlanta(v, y, 0, cfg)[1][0])));
  const labs = usos.filter(p => (p.corona ? p.altura : p.niveles * p.ppp) >= 9).map(p => {
    const el = document.createElement('div'); el.className = 'tp-lab'; el.setAttribute('aria-hidden', 'true');
    const i = document.createElement('i'); i.style.background = p.color; el.append(i, p.nombre); fig.append(el);
    const mid = (p.base + p.tope) / 2; return { p, el, mid, a: p.corona ? 6 : alcance(mid) };
  });

  /* estado visual: aislar uso, programa/arquitectura, noche */
  let sel = null, nocheAnt = null;
  const edge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x2140e8 })); edge.visible = false; S.add(edge);
  function pintar() {
    const { cur, prog, noche } = estado;
    for (const k in mats) for (const m of mats[k]) {
      const u = m.userData, dim = cur && k !== cur;
      m.transparent = !!dim; m.opacity = dim ? .12 : 1; m.depthWrite = !dim;
      if (u.prog) m.color.set(prog ? u.prog : (u.cel ? '#dedad4' : (u.arq || ARCH)));
      m.emissive.set(noche && (u.glow || u.crown) ? (u.glow || '#ffcf8a') : '#000'); m.emissiveIntensity = u.crown ? .35 : (u.k || 1) * .8;
      if (u.cel && !u.crown) m.emissive.set('#000');
      m.needsUpdate = true;
    }
    labs.forEach(l => { l.el.style.opacity = cur && l.p.id !== cur ? .2 : 1; });
    if (noche !== nocheAnt) {
      hemi.intensity = noche ? .25 : 1.6; hemi.color.set(noche ? 0x8fa3d8 : 0xffffff);
      sun.intensity = noche ? .3 : 2.4; sun.color.set(noche ? 0x9fb2ff : 0xfff4e6); nocheAnt = noche;
    }
    if (cur && sel && sel.p.id !== cur) seleccionar(null);
  }

  /* selección de piso: puntero y teclado */
  function seleccionar(f) {
    sel = f || null;
    if (!sel) { edge.visible = false; alPiso(null); return; }
    const mid = sel.y0 + sel.h / 2, pos = [];
    for (const g of [prism(plan(sel.a + .3, sel.b + .3), sel.h), ...sel.velas.map(x => prism(velaPlanta(x.v, mid, -.3, cfg), sel.h))]) {
      const e = new THREE.EdgesGeometry(g); pos.push(...e.attributes.position.array); e.dispose(); g.dispose();
    }
    edge.geometry.dispose(); edge.geometry = new THREE.BufferGeometry(); edge.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    edge.position.y = sel.y0; edge.visible = true; alPiso(sel);
  }
  const candidatos = () => estado.cur ? pisos.filter(f => f.p.id === estado.cur) : pisos;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  const alBajar = e => { down = [e.clientX, e.clientY]; };
  const alSubir = e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(picks.filter(m => !estado.cur || m.userData.f.p.id === estado.cur))[0];
    seleccionar(hit ? hit.object.userData.f : null);
  };
  const alTeclear = e => {
    if (e.key === 'Escape') { if (sel) { seleccionar(null); e.preventDefault(); } return; }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const c = candidatos(); if (!c.length) return;
    const up = e.key === 'ArrowUp'; let i = sel ? c.indexOf(sel) : -1;
    i = i < 0 ? (up ? 0 : c.length - 1) : Math.max(0, Math.min(c.length - 1, i + (up ? 1 : -1)));
    seleccionar(c[i]);
  };
  cv.addEventListener('pointerdown', alBajar); cv.addEventListener('pointerup', alSubir); cv.addEventListener('keydown', alTeclear);

  /* vistas de cámara */
  function encuadre(nombre, asp) {
    const [p, t] = VISTAS[nombre] || VISTAS.tres;
    const k = nombre === 'peaton' ? 1 : asp < .8 ? 1.45 : asp < 1.1 ? 1.3 : asp < 1.4 ? 1.12 : 1;
    const T = new THREE.Vector3(...t);
    return [new THREE.Vector3(...p).sub(T).multiplyScalar(k).add(T), T];
  }
  let anim = null;
  function vista(nombre, ya = false) {
    const [P, T] = encuadre(nombre, fig.clientWidth / Math.max(1, fig.clientHeight));
    if (ya || reduce) { anim = null; cam.position.copy(P); ctr.target.copy(T); ctr.update(); return; }
    const a = cam.position.clone(), b = ctr.target.clone(); let s0 = null;
    anim = tm => { if (s0 === null) s0 = tm; let q = Math.min(1, (tm - s0) / 900); q = q < .5 ? 2 * q * q : 1 - ((-2 * q + 2) ** 2) / 2; cam.position.lerpVectors(a, P, q); ctr.target.lerpVectors(b, T, q); if (q >= 1) anim = null; };
  }
  const girar = on => { ctr.autoRotate = !!on; };
  const alEmpezar = () => { anim = null; if (ctr.autoRotate) { ctr.autoRotate = false; alGirar(false); } };
  ctr.addEventListener('start', alEmpezar);

  /* tamaño, visibilidad y bucle: el render se detiene fuera de pantalla o con la pestaña oculta */
  function medir() { const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(medir); ro.observe(fig);
  let raf = 0, visible = false, vivo = true;
  const v = new THREE.Vector3(), right = new THREE.Vector3();
  function etiquetas() {
    const W = fig.clientWidth, H = fig.clientHeight; right.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize();
    for (const l of labs) {
      v.set(0, l.mid, 0).addScaledVector(right, l.a + 4).project(cam);
      const off = v.z > 1; l.el.style.display = off ? 'none' : '';
      if (!off) { const x = Math.min(W - 130, (v.x + 1) / 2 * W), yy = Math.min(H - 24, Math.max(8, (1 - v.y) / 2 * H - 12)); l.el.style.transform = `translate(${x}px,${yy}px)`; }
    }
  }
  function cuadro(tm) { raf = requestAnimationFrame(cuadro); if (anim) anim(tm); ctr.update(); R.render(S, cam); etiquetas(); }
  function arrancar() { if (vivo && visible && !document.hidden && !raf) raf = requestAnimationFrame(cuadro); }
  function parar() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  const io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) arrancar(); else parar(); });
  io.observe(fig);
  const alOcultar = () => { if (document.hidden) parar(); else arrancar(); };
  document.addEventListener('visibilitychange', alOcultar);

  /* imagen fija del modelo (respaldo sin WebGL y og:image) */
  /* centroX: fracción del ancho donde queda el eje de la torre (0,5 = centrada) */
  function captura(w, h, { vista: nombre = 'tres', centroX = .5 } = {}) {
    const pr = R.getPixelRatio(), pos = cam.position.clone(), tgt = ctr.target.clone(), ev = edge.visible;
    const wv = centroX > .5 ? 2 * centroX * w : w;
    edge.visible = false; R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = wv / h;
    if (wv !== w) cam.setViewOffset(wv, h, 0, 0, w, h);
    cam.updateProjectionMatrix();
    const [P, T] = encuadre(nombre, wv / h); cam.position.copy(P); cam.lookAt(T);
    R.render(S, cam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0, w, h);
    cam.clearViewOffset(); edge.visible = ev; R.setPixelRatio(pr); medir();
    cam.position.copy(pos); ctr.target.copy(tgt); ctr.update(); R.render(S, cam);
    return c;
  }

  /* liberar todo: bucle, observers, eventos, controles, geometrías, materiales, texturas y renderer */
  function destruir() {
    if (!vivo) return; vivo = false; parar();
    io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', alOcultar);
    cv.removeEventListener('pointerdown', alBajar); cv.removeEventListener('pointerup', alSubir); cv.removeEventListener('keydown', alTeclear);
    ctr.removeEventListener('start', alEmpezar); ctr.dispose();
    const geos = new Set(), mts = new Set();
    S.traverse(o => { if (o.geometry) geos.add(o.geometry); if (o.material) [].concat(o.material).forEach(m => mts.add(m)); });
    geos.forEach(g => g.dispose()); mts.forEach(m => m.dispose()); texturas.forEach(t => t.dispose()); sun.dispose();
    S.clear(); R.renderLists.dispose(); R.dispose(); R.forceContextLoss();
    cv.remove(); labs.forEach(l => l.el.remove());
  }

  pintar(); medir(); vista(vistaInicial, true);
  return { pintar, vista, girar, captura, destruir, get activo() { return raf !== 0; } };
}
