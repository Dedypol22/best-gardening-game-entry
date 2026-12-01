// Tiny static server for game/ — Verdant Rows local play and screenshots.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const gameDir = join(rootDir, 'game');
const port = Number(process.env.PORT ?? 8097);

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function resolveGameFile(urlPath: string): string {
  const clean = urlPath.split('?')[0] ?? '/';
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\//, '');
  return join(gameDir, rel);
}

const server = createServer((req, res) => {
  const filePath = resolveGameFile(req.url ?? '/');
  if (!filePath.startsWith(gameDir) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': mimeTypes[extname(filePath)] ?? 'application/octet-stream' });
  res.end(readFileSync(filePath));
});

server.listen(port, () => {
  console.log('Verdant Rows at http://localhost:' + port + '/');
});
