import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

import { createDataStore, safeMediaPath } from './dataStore.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const rootDir = resolve(__dirname, '..');
const publicDir = join(rootDir, 'public');
const distDir = join(rootDir, 'dist');
const store = createDataStore(rootDir);
const port = Number(process.env.PORT || 5173);
const isProduction = process.env.NODE_ENV === 'production';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
};

const vite = isProduction
  ? null
  : await createViteServer({
    configFile: resolve(rootDir, 'vite.config.js'),
    root: publicDir,
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'spa',
  });

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    if (!response.headersSent) sendJson(response, 500, { error: error.message });
  });
});

async function handleRequest(request, response) {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(request, response, url);
      return;
    }
    if (url.pathname.startsWith('/media/')) {
      await serveMedia(request, response, decodeURIComponent(url.pathname.slice('/media/'.length)));
      return;
    }
    if (vite) {
      vite.middlewares.handle(request, response, (error) => {
        if (!error) return;
        vite.ssrFixStacktrace(error);
        if (!response.headersSent) sendJson(response, 500, { error: error.message });
      });
      return;
    }
    await serveStatic(response, url.pathname === '/' ? '/index.html' : url.pathname, distDir, publicDir);
  } catch (error) {
    if (!response.headersSent) sendJson(response, 500, { error: error.message });
  }
}

server.listen(port, () => {
  console.log(`Video labeling platform running at http://localhost:${port}`);
});

async function handleApi(request, response, url) {
  if (request.method === 'GET' && url.pathname === '/api/projects') {
    sendJson(response, 200, { projects: await store.listProjects() });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/labels') {
    sendJson(response, 200, await store.loadLabelConfig());
    return;
  }

  if (request.method === 'PUT' && url.pathname === '/api/labels') {
    sendJson(response, 200, await store.saveLabelConfig(await readJson(request)));
    return;
  }

  const videosMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/videos$/);
  if (request.method === 'GET' && videosMatch) {
    sendJson(response, 200, { videos: await store.listVideos(decodeURIComponent(videosMatch[1])) });
    return;
  }

  const projectLabelsMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/labels$/);
  if (request.method === 'GET' && projectLabelsMatch) {
    sendJson(response, 200, { rows: await store.readProjectRows(decodeURIComponent(projectLabelsMatch[1])) });
    return;
  }

  const saveMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/labels\/(.+)$/);
  if (request.method === 'PUT' && saveMatch) {
    const body = await readJson(request);
    const project = decodeURIComponent(saveMatch[1]);
    const relativePath = decodeURIComponent(saveMatch[2]);
    const result = await store.saveProjectLabels(project, relativePath, body.labels ?? {}, body.seriesNames ?? []);
    sendJson(response, 200, { row: result });
    return;
  }

  sendJson(response, 404, { error: 'Not found' });
}

async function serveStatic(response, pathname, staticDir, fallbackDir) {
  const filePath = resolve(staticDir, `.${decodeURIComponent(pathname)}`);
  if (!filePath.startsWith(staticDir)) {
    sendJson(response, 403, { error: 'Forbidden' });
    return;
  }
  await pipeFile(response, filePath, fallbackDir);
}

async function serveMedia(request, response, relativePath) {
  const filePath = safeMediaPath(store.dataDir, relativePath);
  const info = await stat(filePath);
  const range = request.headers.range;
  const mime = mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream';

  if (!range) {
    response.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': info.size,
      'Accept-Ranges': 'bytes',
    });
    createReadStream(filePath).pipe(response);
    return;
  }

  const [startText, endText] = range.replace('bytes=', '').split('-');
  const start = Number(startText);
  const end = endText ? Number(endText) : info.size - 1;
  response.writeHead(206, {
    'Content-Type': mime,
    'Content-Length': end - start + 1,
    'Content-Range': `bytes ${start}-${end}/${info.size}`,
    'Accept-Ranges': 'bytes',
  });
  createReadStream(filePath, { start, end }).pipe(response);
}

async function pipeFile(response, filePath, fallbackDir = publicDir) {
  try {
    await stat(filePath);
    response.writeHead(200, { 'Content-Type': mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream' });
    createReadStream(filePath).pipe(response);
  } catch (error) {
    if (error.code === 'ENOENT') {
      const fallbackPath = join(fallbackDir, 'index.html');
      response.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
      createReadStream(fallbackPath).pipe(response);
      return;
    }
    throw error;
  }
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': mimeTypes['.json'] });
  response.end(JSON.stringify(payload));
}
