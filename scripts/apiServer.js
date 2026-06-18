const http = require('http');
const path = require('path');
const { loadPropertiesFromJsonDir } = require('./propertyMapper');

const repoRoot = path.resolve(__dirname, '..', '..');
const scraperJsonDir = path.join(repoRoot, 'taxlienscraper', 'data', 'json');
const port = Number(process.env.PORT || 3001);

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload, null, 2));
}

function handleProperties(req, res) {
  const loaded = loadPropertiesFromJsonDir(scraperJsonDir);

  sendJson(res, 200, {
    metadata: {
      count: loaded.properties.length,
      source: 'taxlienscraper/data/json',
      sourceFiles: loaded.sourceFiles,
      latestSourceUpdatedAt: loaded.latestSourceUpdatedAt,
      servedAt: new Date().toISOString(),
    },
    data: loaded.properties,
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { ok: true, servedAt: new Date().toISOString() });
    return;
  }

  if (req.method === 'GET' && req.url === '/api/properties') {
    handleProperties(req, res);
    return;
  }

  sendJson(res, 404, {
    error: 'Not found',
    routes: ['/health', '/api/properties'],
  });
});

server.listen(port, () => {
  console.log(`PropRadar API listening on http://localhost:${port}`);
  console.log(`Reading scraper exports from ${scraperJsonDir}`);
});
