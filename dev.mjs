// Servidor local: sirve public/ y /api como en Vercel, con un Postgres en memoria si no hay DATABASE_URL.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!process.env.DATABASE_URL) {
  const { PGlite } = await import('@electric-sql/pglite'), { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');
  await new PGLiteSocketServer({ db: await PGlite.create(), port: 5499, host: '127.0.0.1' }).start();
  process.env.PG_MAX = '1'; // la base en memoria atiende una conexión
  process.env.DATABASE_URL = 'postgres://postgres:postgres@127.0.0.1:5499/postgres?sslmode=disable';
}
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const raiz = import.meta.dirname, puerto = +process.env.PORT || 3000;
const existe = f => stat(f).then(s => s.isFile(), () => false);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${puerto}`), ruta = normalize(decodeURIComponent(url.pathname));
  if (ruta.startsWith('/api/')) {
    const f = join(raiz, ruta + '.js'); if (!(await existe(f))) { res.writeHead(404).end(); return; }
    const fn = (await import(pathToFileURL(f)))[req.method]; if (!fn) { res.writeHead(405).end(); return; }
    const cuerpo = []; for await (const c of req) cuerpo.push(c);
    const r = await fn(new Request(url, { method: req.method, headers: req.headers, body: cuerpo.length ? Buffer.concat(cuerpo) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text()); return;
  }
  for (const f of [ruta, ruta + '.html', join(ruta, 'index.html')].map(x => join(raiz, 'public', x)))
    if (await existe(f)) { res.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream' }).end(await readFile(f)); return; }
  res.writeHead(404).end('No está');
}).listen(puerto, () => console.log(`http://localhost:${puerto}`));
