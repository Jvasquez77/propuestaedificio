# Torre Pliegue · sección 3D

Torre de uso mixto de 175,0 m con 45 niveles, 43 de ellos ocupables. Tiene dos velas habitables y estructurales que amplían las plantas de los niveles bajos. Se puede explorar en 3D por usos y alturas.
Es **HTML estático sin bundler**: three.js 0.160.0 se carga desde jsDelivr con un `importmap`.

## Verla en local

Los módulos ES no cargan desde `file://`, así que hace falta un servidor:

```bash
npm run servir          # http://127.0.0.1:5173/
```

Cualquier servidor estático sirve (`python3 -m http.server`, Live Server, etc.).

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Página con `<section id="torre-pliegue">`. Las cifras, la lista y los metadatos ya vienen escritos (SEO y respaldo sin JS) |
| `css/torre-pliegue.css` | Estilos aislados con el prefijo `.tp` |
| `js/programa.js` | **CONFIG y PROGRAMA: única fuente de datos.** Derivación, formato y textos |
| `js/torre-pliegue.js` | Componente: controles, carga diferida del visor, respaldo y `desmontar()` |
| `js/visor.js` | Escena three.js: torre, plantas de vela, aristas, corona, marquesinas y plaza. Se encarga de pausar y liberar recursos |
| `js/captura.js` | Genera las imágenes fijas desde el visor (solo con `?captura`) |
| `img/torre-pliegue-34-h.jpg`, `-34-v.jpg` | Respaldo sin WebGL en vista 3/4 (horizontal y móvil) |
| `img/torre-pliegue-og.jpg` | og:image de 1200×630 |
| `tools/servidor.mjs` | Servidor estático mínimo |
| `tools/prerender.mjs` | Escribe en `index.html` las cifras y la lista derivadas de PROGRAMA |
| `tools/capturas.mjs` | Regenera las imágenes, toma capturas a 360, 768 y 1280 px y verifica la página |
| `capturas/` | Capturas e `informe.txt` de la última verificación |

Los archivos de referencia (`torre-pliegue-175.html`, `PROMPT_AGENTE_torre-pliegue.md`) no se tocaron.

## Cómo editar PROGRAMA

1. Abre `js/programa.js` y cambia `niveles`, `ppp` (piso a piso), `altura` (corona), `nota` o `color` de cada uso.
2. Ejecuta:
   ```bash
   npm run prerender   # actualiza cifras, lista y metadatos en index.html
   npm run capturas    # regenera imágenes de respaldo y og:image, y verifica todo
   ```
   `npm run verificar` hace las dos cosas.
3. Si la suma deja de dar 175,0 m, el navegador avisa en consola y `prerender` se detiene sin escribir.

En el navegador, la página recalcula todo desde PROGRAMA aunque no corras `prerender`: el 3D, los KPIs, la lista, los totales y las cifras del texto. `prerender` solo hace que el HTML servido coincida.

Las cifras del texto (54 m de ancho máximo, nivel 14, 9,1 m de corona, niveles y área de las velas…) están en elementos con `data-tp="clave"`. Las claves salen de `textos()` en `programa.js`. Ninguna cifra está escrita a mano.

## Velas habitables

Las velas se definen en `CONFIG.velas`. Cada una tiene `xBase` (arista a nivel de plaza), `punta` (cota donde toca la torre), `fondo`, `z` y `desfase`. Con `CONFIG.velaAnchoMin` fijas el ancho mínimo para que una planta de vela sea ocupable.

- **No suman niveles.** Cada planta de vela amplía el nivel de la torre a la misma cota y toma su uso, su color y su piso a piso.
- **Áreas.** Las de cada nivel y cada uso, y la total, ya incluyen las velas. La tarjeta de piso desglosa torre y vela.
- **Estructura.** Por encima de la última planta ocupable, la punta es estructural.

**Reglas que no se cambian sin aprobación:** 175,0 m totales, 45 niveles, 43 ocupables, la secuencia y el piso a piso de cada uso, la silueta de hoja, las velas habitables, las marquesinas, la corona facetada y los colores por uso.

## Marca

Para adaptar la marca, cambia solo las variables de `.tp` en `css/torre-pliegue.css`: `--bg`, `--ink`, `--mut`, `--line`, `--pan`, `--acc` y `--font`. Cambia también el `<link>` de Google Fonts.
Si la página que la recibe ya tiene un `h1`, cambia `<h1 id="tp-titulo">` por `<h2 id="tp-titulo">`. El CSS ya cubre ese caso.

## Integrar en otro sitio

- **HTML estático / WordPress:** copia la `<section id="torre-pliegue">`, `css/`, `js/`, `img/`, el `importmap` del `<head>` y el script de módulo del final.
- **React / Next.js:** instala `three@0.160.0`. `visor.js` importa `'three'` y funciona igual con bundler. Monta el componente en cliente:
  ```js
  useEffect(() => {
    let tp;
    import('./torre-pliegue/js/torre-pliegue.js').then(m => { tp = m.montarTorrePliegue(ref.current); });
    return () => tp?.desmontar();
  }, []);
  ```
  Renderiza el HTML de la sección en el servidor, que trae el texto, la lista y los supuestos. En Next, pon el visor dentro de un `dynamic(..., { ssr: false })`.
- **Webflow / Wix / Squarespace:** aloja la carpeta y usa un iframe de 100 % de ancho y unos 1.400 px de alto.

Para og:image con URL absoluta: `TP_URL=https://tudominio.com/torre/ npm run prerender`.

## Lo que hace el componente

- **Rendimiento:** three.js solo se descarga cuando el visor está a 600 px de la pantalla (IntersectionObserver e `import()`). El `pixelRatio` tiene un máximo de 2. El render se pausa fuera de pantalla y con la pestaña oculta. `desmontar()` cancela el rAF, desconecta los observers y libera geometrías, materiales, texturas, sombras, controles y renderer.
- **Accesibilidad:** los botones son reales y usan `aria-pressed`. La tarjeta de piso tiene `aria-live`. Con `prefers-reduced-motion` no hay auto-giro. El foco es visible y los objetivos miden 44 px. Con teclado se enfoca el modelo, ↑ y ↓ recorren los pisos (dentro del uso aislado) y Esc limpia la selección.
- **Respaldo:** sin WebGL, o si falla la carga de three.js, se ve la imagen 3/4 generada desde el visor y la lista completa. Sin JavaScript pasa lo mismo, con `<noscript>`. Para probarlo, abre `index.html?sin-webgl`.
- **Imágenes:** `index.html?captura` muestra un panel para generarlas y descargarlas a mano. `npm run capturas` las guarda solo.

## Verificación (última ejecución)

Corre `npm run capturas` y revisa `capturas/informe.txt`. Comprueba lo siguiente: no hay scroll horizontal en 360, 768 ni 1280 px, y el visor aparece en la primera pantalla. Tocar un piso muestra nivel, uso, cotas, piso a piso y área. El teclado recorre los pisos, la lista aísla usos y los modos Arquitectura y Noche funcionan, igual que las cuatro vistas. El render se pausa fuera de pantalla y se reanuda al volver. `desmontar()` libera los recursos. El respaldo sin WebGL no descarga three.js. No hay errores ni avisos en consola.
# propuestaedificio
