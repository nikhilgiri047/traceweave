// src/trace/engine.js
// Distributed trace analysis: parse Jaeger/OTLP-style traces, compute critical
// path, service graph, bottleneck ranking, counterfactual what-if, comparison,
// and statistical anomaly detection. Pure functions, no dependencies.

export function parseTrace(input) {
  // Accepts object or JSON string. Supports Jaeger trace and OTLP-ish.
  let obj = input;
  if (typeof input === 'string') {
    try { obj = JSON.parse(input); } catch (e) { return { error: 'invalid JSON: ' + e.message }; }
  }
  if (!obj) return { error: 'empty input' };
  let traces = [];
  // Zipkin: array of spans with localEndpoint
  if (Array.isArray(obj) && obj[0] && obj[0].localEndpoint) {
    traces = [{ traceID: obj[0].traceId, spans: obj }];
    // normalize zipkin handled in normalizeSpans via format flag
  } else if (Array.isArray(obj.data)) traces = obj.data;
  else if (Array.isArray(obj) && obj[0] && (obj[0].spans || obj[0].traceID || obj[0].traceId)) traces = obj;
  else if (obj.traceID || obj.traceId || obj.spans) traces = [obj];
  else if (obj.resourceSpans) traces = flattenOtlp(obj);
  else if (obj.Traces) traces = flattenXRay(obj);
  else return { error: 'unrecognized trace format' };

  const out = [];
  for (const t of traces) {
    const spans = normalizeSpans(t);
    if (spans.length === 0) continue;
    out.push({ traceId: t.traceID || t.traceId || spans[0].traceId, spans });
  }
  if (out.length === 0) return { error: 'no spans found' };
  return { traces: out };
}

function flattenXRay(obj) {
  const out = [];
  for (const tr of obj.Traces || []) {
    const spans = [];
    for (const seg of tr.Segments || []) {
      let doc;
      try { doc = typeof seg.Document === 'string' ? JSON.parse(seg.Document) : seg.Document; } catch (e) { doc = {}; }
      flattenXRaySeg(doc, null, 'unknown', spans, tr.Id);
    }
    out.push({ traceID: tr.Id, spans });
  }
  return out;
}
function flattenXRaySeg(doc, parentId, defaultSvc, spans, traceId) {
  const id = doc.id || Math.random().toString(36).slice(2);
  const name = doc.name || 'segment';
  const svc = doc.origin || defaultSvc;
  const start = Math.round((doc.start_time || 0) * 1e6);
  const end = Math.round((doc.end_time || doc.start_time || 0) * 1e6);
  const dur = Math.max(0, end - start);
  const tags = {};
  if (doc.http) tags.http = doc.http;
  if (doc.annotations) Object.assign(tags, doc.annotations);
  if (doc.metadata) Object.assign(tags, doc.metadata);
  const status = doc.fault || doc.error ? 'error' : 'ok';
  spans.push({ __xray: true, id, traceId, name, serviceName: svc, parentId, startTime: start, duration: dur, tags, status });
  for (const sub of (doc.subsegments || [])) {
    flattenXRaySeg(sub, id, svc, spans, traceId);
  }
}

function flattenOtlp(obj) {
  const out = [];
  for (const rs of obj.resourceSpans || []) {
    const svc = (rs.resource?.attributes || []).find(a => a.key === 'service.name')?.value?.stringValue || 'unknown';
    for (const ss of rs.scopeSpans || []) {
      const spans = (ss.spans || []).map(s => ({ ...s, __svc: svc }));
      out.push({ traceID: spans[0]?.traceId, spans, __svc: svc });
    }
  }
  return out;
}

function normalizeSpans(t) {
  const raw = t.spans || [];
  const svcMap = new Map();
  // zipkin process map not present; use localEndpoint
  // Jaeger process map
  if (t.processes) {
    for (const [k, v] of Object.entries(t.processes)) {
      svcMap.set(k, v.serviceName);
    }
  }
  return raw.map(s => {
    // Zipkin
    if (s.localEndpoint) {
      return {
        traceId: s.traceId || t.traceID || t.traceId,
        spanId: s.id,
        parentSpanId: s.parentId || null,
        operationName: s.name || 'op',
        serviceName: s.localEndpoint.serviceName || 'unknown',
        startTime: Number(s.timestamp || 0),
        duration: Number(s.duration || 0),
        tags: s.tags || {},
        status: (s.tags && (s.tags.error || s.tags['otel.status_code'] === 'ERROR')) ? 'error' : 'ok',
      };
    }
    // X-Ray normalized (already microseconds)
    if (s.__xray) {
      return {
        traceId: s.traceId || t.traceID,
        spanId: s.id,
        parentSpanId: s.parentId || null,
        operationName: s.name || 'op',
        serviceName: s.serviceName || 'unknown',
        startTime: Number(s.startTime || 0),
        duration: Number(s.duration || 0),
        tags: s.tags || {},
        status: s.status || 'ok',
      };
    }
    const spanId = s.spanID || s.spanId || s.id;
    const parentSpanId = s.references?.find(r => r.refType === 'CHILD_OF')?.spanID
      || s.parentSpanId || s.parent_span_id || null;
    const startTime = Number(s.startTime || s.start_time_unix_nano / 1000 || s.startTimeUnixNano / 1000 || 0);
    let st = startTime;
    if (st > 1e15) st = st / 1000;
    let dur = Number(s.duration || s.duration_nano / 1000 || s.durationNanos / 1000 || 0);
    if (dur > 1e12) dur = dur / 1000;
    const serviceName = s.__svc || svcMap.get(s.processID) || s.serviceName || s['service.name'] || 'unknown';
    const operationName = s.operationName || s.name || s.displayName || 'op';
    let tags = s.tags || s.attributes || [];
    const tagObj = {};
    if (Array.isArray(tags)) {
      for (const tg of tags) {
        const k = tg.key || tg.name;
        const v = tg.value !== undefined ? tg.value : (tg.stringValue ?? tg.intValue ?? tg.boolValue);
        if (k) tagObj[k] = v;
      }
    } else if (tags && typeof tags === 'object') {
      for (const [k, v] of Object.entries(tags)) tagObj[k] = v;
    }
    return {
      traceId: s.traceID || s.traceId || t.traceID || t.traceId,
      spanId,
      parentSpanId: parentSpanId || null,
      operationName,
      serviceName,
      startTime: st,
      duration: dur,
      tags: tagObj,
      status: tagObj['otel.status_code'] || tagObj['error'] ? 'error' : 'ok',
    };
  });
}

export function buildTree(spans) {
  const byId = new Map(spans.map(s => [s.spanId, s]));
  const children = new Map();
  let root = null;
  for (const s of spans) {
    if (!s.parentSpanId || !byId.has(s.parentSpanId)) {
      if (!root) root = s;
    } else {
      if (!children.has(s.parentSpanId)) children.set(s.parentSpanId, []);
      children.get(s.parentSpanId).push(s);
    }
  }
  // if multiple roots, create virtual root
  const roots = spans.filter(s => !s.parentSpanId || !byId.has(s.parentSpanId));
  return { root: roots[0] || spans[0], roots, children, byId };
}

export function criticalPath(spans) {
  const { roots, children } = buildTree(spans);
  if (!roots.length) return { path: [], total: 0 };
  // compute for each root, pick the one with max total (usually one root)
  let bestRoot = roots[0];
  let bestTotal = -1;
  const cpForRoot = (r) => computeCP(r, children);
  for (const r of roots) {
    const c = cpForRoot(r);
    if (c.total > bestTotal) { bestTotal = c.total; bestRoot = r; }
  }
  const res = cpForRoot(bestRoot);
  return { path: res.path.map(s => s.spanId), spans: res.path, total: res.total, rootId: bestRoot.spanId };
}

function computeCP(span, children) {
  const kids = children.get(span.spanId) || [];
  if (kids.length === 0) return { total: span.duration, path: [span] };
  let best = null;
  for (const c of kids) {
    const sub = computeCP(c, children);
    const offset = c.startTime - span.startTime;
    const total = offset + sub.total;
    if (!best || total > best.total) best = { total, sub, child: c };
  }
  const cpTotal = Math.min(span.duration, Math.max(span.duration, best ? best.total : 0));
  // critical path length = span duration (span covers children); but bottleneck chain length = best.total+offset capped
  const pathLen = span.duration;
  return { total: pathLen, path: [span, ...(best ? best.sub.path : [])], bottleneckChild: best?.child?.spanId };
}

// Recompute total duration under a modified span duration (counterfactual)
export function counterfactual(spans, targetSpanId, newDuration) {
  const origCP = criticalPath(spans);
  const origTotal = spans.length ? (buildTree(spans).root?.duration || 0) : 0;
  const totalDuration = origTotal || (spans.reduce((m, s) => (!s.parentSpanId ? Math.max(m, s.duration) : m), 0));
  // Determine if target on critical path
  const onCP = origCP.path.includes(targetSpanId);
  const span = spans.find(s => s.spanId === targetSpanId);
  if (!span) return { error: 'span not found' };
  const delta = span.duration - newDuration;
  if (delta <= 0) {
    // increasing or no change: total may increase if on critical path
    const newTotal = onCP ? totalDuration + (-delta) : totalDuration;
    return { originalTotal: totalDuration, newTotal, delta: newTotal - totalDuration, onCriticalPath: onCP, estimated: true, note: 'Estimated; assumes parent duration tracks critical child.' };
  }
  // reduction
  if (!onCP) {
    return { originalTotal: totalDuration, newTotal: totalDuration, delta: 0, onCriticalPath: false, estimated: true, note: 'Span not on critical path; reduction does not affect total latency.' };
  }
  // slack: next-best sibling along critical path
  const { children } = buildTree(spans);
  // find parent of target
  const parent = spans.find(s => s.spanId === span.parentSpanId);
  let slack = 0;
  if (parent) {
    const siblings = (children.get(parent.spanId) || []).filter(c => c.spanId !== targetSpanId);
    let bestSiblingTotal = 0;
    for (const sib of siblings) {
      const sc = computeCP(sib, children);
      const off = sib.startTime - parent.startTime;
      bestSiblingTotal = Math.max(bestSiblingTotal, off + sc.total);
    }
    const targetOff = span.startTime - parent.startTime;
    const targetTotal = targetOff + span.duration;
    slack = Math.max(0, targetTotal - bestSiblingTotal);
  }
  const effectiveReduction = Math.min(delta, slack === 0 ? delta : slack);
  // if no siblings, full reduction
  const reduction = siblings_count_zero(parent, children) ? delta : effectiveReduction;
  const newTotal = Math.max(0, totalDuration - reduction);
  return {
    originalTotal: totalDuration,
    newTotal,
    delta: newTotal - totalDuration,
    saved: totalDuration - newTotal,
    onCriticalPath: true,
    slack,
    estimated: true,
    note: 'Estimated; assumes parent duration tracks critical child and ignores scheduling overlap.',
  };
}

function siblings_count_zero(parent, children) {
  if (!parent) return true;
  const kids = children.get(parent.spanId) || [];
  return kids.length <= 1;
}

export function serviceGraph(spans) {
  const nodes = new Map();
  const edges = new Map();
  for (const s of spans) {
    if (!nodes.has(s.serviceName)) nodes.set(s.serviceName, { service: s.serviceName, spans: 0, totalDuration: 0, errors: 0 });
    const n = nodes.get(s.serviceName);
    n.spans++;
    n.totalDuration += s.duration;
    if (s.status === 'error') n.errors++;
  }
  for (const s of spans) {
    if (s.parentSpanId) {
      const parent = spans.find(p => p.spanId === s.parentSpanId);
      if (parent && parent.serviceName !== s.serviceName) {
        const key = parent.serviceName + '->' + s.serviceName;
        if (!edges.has(key)) edges.set(key, { from: parent.serviceName, to: s.serviceName, calls: 0, totalDuration: 0 });
        const e = edges.get(key);
        e.calls++;
        e.totalDuration += s.duration;
      }
    }
  }
  return { nodes: [...nodes.values()], edges: [...edges.values()] };
}

export function bottlenecks(spans, topN = 10) {
  const cp = criticalPath(spans);
  const cpSet = new Set(cp.path);
  const sorted = [...spans].sort((a, b) => b.duration - a.duration);
  return sorted.slice(0, topN).map(s => ({
    spanId: s.spanId,
    service: s.serviceName,
    operation: s.operationName,
    duration: s.duration,
    onCriticalPath: cpSet.has(s.spanId),
  }));
}

export function compareTraces(a, b) {
  const cpa = criticalPath(a.spans);
  const cpb = criticalPath(b.spans);
  const ga = serviceGraph(a.spans), gb = serviceGraph(b.spans);
  return {
    a: { traceId: a.traceId, total: cpa.total, spans: a.spans.length, criticalPath: cpa.path },
    b: { traceId: b.traceId, total: cpb.total, spans: b.spans.length, criticalPath: cpb.path },
    totalDelta: cpb.total - cpa.total,
    spanCountDelta: b.spans.length - a.spans.length,
    servicesA: ga.nodes.length,
    servicesB: gb.nodes.length,
  };
}

export function anomalyDetection(traces) {
  if (traces.length < 2) return { error: 'need at least 2 traces' };
  // per-trace total duration z-scores
  const totals = traces.map(t => ({ traceId: t.traceId, total: criticalPath(t.spans).total }));
  const mean = totals.reduce((s, t) => s + t.total, 0) / totals.length;
  const variance = totals.reduce((s, t) => s + (t.total - mean) ** 2, 0) / totals.length;
  const sd = Math.sqrt(variance) || 1;
  const results = totals.map(t => ({ ...t, z: +((t.total - mean) / sd).toFixed(2), anomaly: Math.abs((t.total - mean) / sd) > 2 }));
  // per-span (by operation) z-scores across traces
  const opMap = new Map();
  for (const t of traces) {
    for (const s of t.spans) {
      const key = s.serviceName + '::' + s.operationName;
      if (!opMap.has(key)) opMap.set(key, []);
      opMap.get(key).push({ traceId: t.traceId, spanId: s.spanId, duration: s.duration });
    }
  }
  const spanAnomalies = [];
  for (const [key, vals] of opMap) {
    if (vals.length < 2) continue;
    const m = vals.reduce((s, v) => s + v.duration, 0) / vals.length;
    const v = vals.reduce((s, x) => s + (x.duration - m) ** 2, 0) / vals.length;
    const sd2 = Math.sqrt(v) || 1;
    for (const x of vals) {
      const z = (x.duration - m) / sd2;
      if (Math.abs(z) > 2) spanAnomalies.push({ operation: key, traceId: x.traceId, spanId: x.spanId, duration: x.duration, z: +z.toFixed(2) });
    }
  }
  return { meanTotal: +mean.toFixed(1), sdTotal: +sd.toFixed(1), traces: results, spanAnomalies };
}

export function percentiles(traces) {
  const totals = traces.map(t => criticalPath(t.spans).total).sort((a, b) => a - b);
  const pct = (p) => {
    if (totals.length === 0) return 0;
    const idx = Math.ceil((p / 100) * totals.length) - 1;
    return totals[Math.max(0, Math.min(totals.length - 1, idx))];
  };
  // per service durations
  const svcMap = new Map();
  for (const t of traces) {
    for (const s of t.spans) {
      if (!svcMap.has(s.serviceName)) svcMap.set(s.serviceName, []);
      svcMap.get(s.serviceName).push(s.duration);
    }
  }
  const byService = {};
  for (const [svc, durs] of svcMap) {
    const sorted = durs.slice().sort((a, b) => a - b);
    const p = (x) => sorted[Math.max(0, Math.min(sorted.length - 1, Math.ceil((x / 100) * sorted.length) - 1))];
    byService[svc] = { p50: p(50), p95: p(95), p99: p(99), count: sorted.length };
  }
  return { count: traces.length, total: { p50: pct(50), p95: pct(95), p99: pct(99) }, byService };
}

export function demoTrace() {
  // a small microservice trace
  const base = 1000000;
  const spans = [
    { traceId: 't1', spanId: 'root', parentSpanId: null, operationName: 'GET /checkout', serviceName: 'gateway', startTime: base, duration: 420000, tags: {} },
    { traceId: 't1', spanId: 'auth', parentSpanId: 'root', operationName: 'verifyToken', serviceName: 'auth', startTime: base + 10000, duration: 45000, tags: {} },
    { traceId: 't1', spanId: 'cart', parentSpanId: 'root', operationName: 'getCart', serviceName: 'cart', startTime: base + 60000, duration: 120000, tags: {} },
    { traceId: 't1', spanId: 'inv', parentSpanId: 'cart', operationName: 'checkInventory', serviceName: 'inventory', startTime: base + 70000, duration: 90000, tags: {} },
    { traceId: 't1', spanId: 'pay', parentSpanId: 'root', operationName: 'charge', serviceName: 'payments', startTime: base + 200000, duration: 180000, tags: { 'error': true } },
    { traceId: 't1', spanId: 'db', parentSpanId: 'pay', operationName: 'INSERT payment', serviceName: 'db', startTime: base + 210000, duration: 150000, tags: {} },
    { traceId: 't1', spanId: 'notify', parentSpanId: 'root', operationName: 'sendEmail', serviceName: 'notify', startTime: base + 390000, duration: 20000, tags: {} },
  ];
  return { traceId: 't1', spans };
}