// Static server for the e2e tests. Two ports = two real origins.
// Extra routes: /slow (answers after 8 s) and /xfo (refuses to be framed).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

function serve(port) {
  createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/slow') {
      setTimeout(() => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('late'); }, 8000);
      return;
    }
    if (url.pathname === '/xfo') {
      res.writeHead(200, { 'Content-Type': 'text/html', 'X-Frame-Options': 'DENY' });
      res.end('<script src="/matframe.js"></script><script>MatFrame.child.init()</script>blocked');
      return;
    }
    const file = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  }).listen(port, '127.0.0.1');
}

serve(4173); // parent origin
serve(4174); // child origin
console.log('test servers on 4173 and 4174');
