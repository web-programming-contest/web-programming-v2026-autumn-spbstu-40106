import http from 'node:http';
import process from 'node:process';
import {readFile} from 'node:fs/promises';
import {resolve, extname, dirname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

http
  .createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(
        new URL(req.url, 'http://localhost').pathname,
      );

      if (['/', '/login', '/catalog', '/cart'].includes(path)) {
        path = '/index.html';
      }

      const file = resolve(root, `.${path}`);

      if (!file.startsWith(root + sep) || !mime[extname(file)]) {
        throw Error();
      }

      const bytes = await readFile(file);

      res.setHeader('Content-Type', mime[extname(file)]);
      res.end(bytes);
    } catch {
      res.statusCode = 404;
      res.end('Not found');
    }
  })
  .listen(3000, 'localhost', () => {
    process.stdout.write('Frontend: http://localhost:3000\n');
  });
