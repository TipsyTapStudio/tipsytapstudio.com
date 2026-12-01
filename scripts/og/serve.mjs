// Minimal static file server for the OG render harness (scripts/og/out).
// Used only by the headless-browser rasterizer; not part of the site build.
// Also accepts POST /save/<name>.png with a base64 PNG body so the headless
// browser can hand its canvas export back to disk.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, basename } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, 'out');
const PORT = 4399;

const types = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/save/')) {
    const name = basename(req.url.slice('/save/'.length).split('?')[0]);
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const b64 = Buffer.concat(chunks).toString('utf8');
    await writeFile(join(root, name), Buffer.from(b64, 'base64'));
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('saved ' + name);
    return;
  }
  try {
    const url = req.url === '/' ? '/hub.html' : req.url.split('?')[0];
    const buf = await readFile(join(root, url));
    res.writeHead(200, { 'content-type': types[extname(url)] ?? 'application/octet-stream' });
    res.end(buf);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}).listen(PORT, () => console.log(`og harness on http://localhost:${PORT}`));
