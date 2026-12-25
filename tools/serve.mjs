// Tiny static server: npm start  ->  http://localhost:5173
import http from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const game = /^\/($|index\.html$|style\.css$|(src|vendor|assets)\/)/;
/** gameOnly: hand out just the game's own files, nothing else from the project folder */
export function serve(port = 0, gameOnly = false) {
  const s = http.createServer(async (q, r) => {
    if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); }
    try { const u = path.posix.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (gameOnly && !game.test(u)) throw 0; let p = path.join(root, u); if (p !== root && !p.startsWith(root + path.sep)) throw 0; if ((await stat(p)).isDirectory()) p = path.join(p, 'index.html');
      const b = await readFile(p); r.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end('not found'); } });
  return new Promise((ok) => s.listen(port, '127.0.0.1', () => ok(s)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const p = +(process.env.PORT ?? 5173); await serve(p, true); console.log(`Open http://localhost:${p}`); }
