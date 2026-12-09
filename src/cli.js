#!/usr/bin/env node
import { start } from './server.js';
import { parseTrace, criticalPath, demoTrace } from './trace/engine.js';
const args = process.argv.slice(2);
const cmd = args[0];
if (cmd === 'serve') {
  const port = parseInt(args.find((a, i) => args[i - 1] === '--port') || '8090', 10);
  const host = args.find((a, i) => args[i - 1] === '--host') || '127.0.0.1';
  start(port, host);
} else if (cmd === 'demo') {
  const t = demoTrace();
  console.log(JSON.stringify(criticalPath(t.spans).path));
} else {
  console.log('TraceWeave CLI');
  console.log('  traceweave serve [--port 8090]');
  console.log('  traceweave demo');
}
