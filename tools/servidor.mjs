/* Servidor estático mínimo (los módulos ES no cargan desde file://).
   Uso: npm run servir   →   http://127.0.0.1:5173/ */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

export function servir(puerto = 0) {
  const s = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = normalize(join(raiz, p));
      if (!f.startsWith(raiz) || f.split(sep).some(x => x === 'node_modules' || x.startsWith('.'))) throw 0;
      const b = await readFile(f);
      res.writeHead(200, { 'content-type': tipos[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(b);
    } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('No encontrado'); }
  });
  return new Promise(ok => s.listen(puerto, '127.0.0.1', () => ok(s)));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const s = await servir(Number(process.env.PORT) || 5173);
  console.log(`Torre Pliegue en http://127.0.0.1:${s.address().port}/`);
}
