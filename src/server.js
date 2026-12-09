import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTrace, criticalPath, serviceGraph, bottlenecks, counterfactual, compareTraces, anomalyDetection, demoTrace, percentiles } from './trace/engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC = path.resolve(__dirname, '..', 'static');

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 10_000_000) reject(new Error('too large')); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function serveStatic(req, res) {
  let url = req.url.split('?')[0];
  if (url === '/') url = '/index.html';
  const filePath = path.join(STATIC, url);
  if (!filePath.startsWith(STATIC)) { send(res, 403, 'forbidden', 'text/plain'); return; }
  fs.readFile(filePath, (err, buf) => {
    if (err) { send(res, 404, 'not found', 'text/plain'); return; }
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(buf);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = req.url.split('?')[0];
    try {
      if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (url === '/api/health' && req.method === 'GET') return send(res, 200, { status: 'ok', version: '1.0.0' });
      if (url === '/api/demo' && req.method === 'GET') return send(res, 200, demoTrace());
      if (url === '/api/parse' && req.method === 'POST') {
        const b = await readBody(req);
        return send(res, 200, parseTrace(b.trace || b.text || b));
      }
      if (url === '/api/criticalpath' && req.method === 'POST') {
        const b = await readBody(req);
        const p = parseTrace(b.trace || b.text || b);
        if (p.error) return send(res, 200, p);
        const t = p.traces[0];
        return send(res, 200, { traceId: t.traceId, ...criticalPath(t.spans) });
      }
      if (url === '/api/servicegraph' && req.method === 'POST') {
        const b = await readBody(req);
        const p = parseTrace(b.trace || b.text || b);
        if (p.error) return send(res, 200, p);
        return send(res, 200, serviceGraph(p.traces[0].spans));
      }
      if (url === '/api/bottlenecks' && req.method === 'POST') {
        const b = await readBody(req);
        const p = parseTrace(b.trace || b.text || b);
        if (p.error) return send(res, 200, p);
        return send(res, 200, { items: bottlenecks(p.traces[0].spans, b.topN || 10) });
      }
      if (url === '/api/counterfactual' && req.method === 'POST') {
        const b = await readBody(req);
        const p = parseTrace(b.trace || b.text || b);
        if (p.error) return send(res, 200, p);
        return send(res, 200, counterfactual(p.traces[0].spans, b.spanId, b.newDuration));
      }
      if (url === '/api/compare' && req.method === 'POST') {
        const b = await readBody(req);
        const pa = parseTrace(b.traceA || b.a);
        const pb = parseTrace(b.traceB || b.b);
        if (pa.error) return send(res, 200, pa);
        if (pb.error) return send(res, 200, pb);
        return send(res, 200, compareTraces(pa.traces[0], pb.traces[0]));
      }
      if (url === '/api/percentiles' && req.method === 'POST') {
        const b = await readBody(req);
        const traces = [];
        const input = b.traces || (b.trace ? [b.trace] : []);
        for (const t of input) { const p = parseTrace(t); if (!p.error) traces.push(p.traces[0]); }
        if (traces.length === 0) return send(res, 200, { error: 'no traces' });
        return send(res, 200, percentiles(traces));
      }
      if (url === '/api/anomaly' && req.method === 'POST') {
        const b = await readBody(req);
        const traces = [];
        for (const t of (b.traces || [])) {
          const p = parseTrace(t);
          if (!p.error) traces.push(p.traces[0]);
        }
        if (traces.length < 2) return send(res, 200, { error: 'need at least 2 traces' });
        return send(res, 200, anomalyDetection(traces));
      }
      return serveStatic(req, res);
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  });
}
export function start(port = 8090, host = '127.0.0.1') {
  const server = createServer();
  server.listen(port, host, () => console.log(`TraceWeave listening on http://${host}:${port}`));
  return server;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = parseInt(process.env.PORT || '', 10) || 8090;
  start(port);
}
