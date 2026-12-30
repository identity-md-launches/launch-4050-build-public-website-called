import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

/** Serves a folder under a subpath, the way an IPFS gateway does. */
export function serve(folder, base = '/ipfs/example/') {
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (!path.startsWith(base)) return response.writeHead(404).end();
    const file = normalize(path.slice(base.length)) || '.';
    if (file.startsWith('..')) return response.writeHead(404).end();
    const name = file === '.' ? 'index.html' : file;
    try {
      const body = await readFile(join(folder, name));
      response.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const origin = `http://127.0.0.1:${server.address().port}`;
      resolve({ origin, url: origin + base, close: () => server.close() });
    });
  });
}

/** Playwright is not a dependency. IMD_PLAYWRIGHT can name its index.mjs. */
export async function loadPlaywright() {
  const path = process.env.IMD_PLAYWRIGHT;
  try {
    return await import(path ? pathToFileURL(path).href : 'playwright');
  } catch (error) {
    console.error('Playwright did not load. Install it outside this project, then set IMD_PLAYWRIGHT.');
    throw error;
  }
}
