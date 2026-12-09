const $ = (s) => document.querySelector(s);
const state = { trace: null, traces: [], traceB: null, theme: localStorage.getItem('theme') || 'dark', zoom: 1 };
document.documentElement.dataset.theme = state.theme;
$('#themeToggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  localStorage.setItem('theme', state.theme);
});
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
  t.classList.add('active');
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + t.dataset.tab).classList.add('active');
  if (t.dataset.tab === 'percentiles') renderPercentiles();
}));

async function api(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.json();
}

$('#loadDemo').addEventListener('click', async () => {
  const r = await fetch('/api/demo').then(x => x.json());
  $('#traceInput').value = JSON.stringify(r, null, 2);
  state.trace = r;
  analyzeCurrent();
});
$('#uploadBtn').addEventListener('click', () => $('#fileInput').click());
$('#fileInput').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => { $('#traceInput').value = reader.result; };
  reader.readAsText(f);
});
$('#uploadMultiBtn').addEventListener('click', () => $('#fileMultiInput').click());
$('#fileMultiInput').addEventListener('change', (e) => {
  const files = [...e.target.files];
  if (!files.length) return;
  const readers = files.map(f => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsText(f); }));
  Promise.all(readers).then((texts) => {
    const parsed = texts.map(t => { try { return JSON.parse(t); } catch (e) { return null; } }).filter(Boolean);
    state.traces = parsed;
    $('#traceInput').value = JSON.stringify(parsed.length === 1 ? parsed[0] : parsed, null, 2);
    if (parsed.length) analyzeCurrent();
  });
});
$('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ trace: state.trace, traces: state.traces }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'traceweave-export.json'; a.click();
  URL.revokeObjectURL(url);
});
  $('#zoom').addEventListener('input', (e) => { state.zoom = parseFloat(e.target.value); if (state.trace && state.lastCp) renderWaterfall(state.trace, state.lastCp); });
$('#analyzeBtn').addEventListener('click', analyzeCurrent);

async function analyzeCurrent() {
  let trace;
  try { trace = JSON.parse($('#traceInput').value); } catch (e) { alert('Invalid JSON'); return; }
  state.trace = trace;
  state.traces = [trace];
  const p = await api('/api/parse', { trace });
  if (p.error) { alert(p.error); return; }
  const t = p.traces[0];
  $('#traceMeta').textContent = `trace ${t.traceId} · ${t.spans.length} spans`;
  // summary
  const cp = await api('/api/criticalpath', { trace });
  state.lastCp = cp;
  const sg = await api('/api/servicegraph', { trace });
  const bn = await api('/api/bottlenecks', { trace });
  renderSummary(t, cp, sg);
  renderServiceGraph(sg);
  renderWaterfall(t, cp);
  attachSpanClick([...t.spans].sort((a, b) => a.startTime - b.startTime));
  renderBottlenecks(bn.items);
  populateCf(t.spans);
}

function renderSummary(t, cp, sg) {
  $('#summary').innerHTML = `
    <div class="stat"><div class="label">Total latency</div><div class="value">${fmt(cp.total)}</div></div>
    <div class="stat"><div class="label">Spans</div><div class="value">${t.spans.length}</div></div>
    <div class="stat"><div class="label">Services</div><div class="value">${sg.nodes.length}</div></div>
    <div class="stat"><div class="label">Critical path</div><div class="value">${cp.path.length} spans</div></div>
  `;
}

function fmt(us) { if (us >= 1000) return (us / 1000).toFixed(1) + 'ms'; return us + 'us'; }

function renderServiceGraph(sg) {
  const svg = $('#serviceGraph');
  svg.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(ns, 'defs');
  const marker = document.createElementNS(ns, 'marker');
  marker.setAttribute('id', 'arrow'); marker.setAttribute('viewBox', '0 0 10 10');
  marker.setAttribute('refX', '9'); marker.setAttribute('refY', '5'); marker.setAttribute('markerWidth', '6'); marker.setAttribute('markerHeight', '6'); marker.setAttribute('orient', 'auto-start-reverse');
  const path = document.createElementNS(ns, 'path'); path.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); path.setAttribute('fill', 'var(--text-dim)');
  marker.appendChild(path); defs.appendChild(marker); svg.appendChild(defs);
  const nodes = sg.nodes;
  const pos = new Map();
  const W = 600, H = 300;
  nodes.forEach((n, i) => {
    const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    const r = Math.min(W, H) / 3;
    pos.set(n.service, { x: W / 2 + r * Math.cos(angle), y: H / 2 + r * Math.sin(angle) });
  });
  // edges
  for (const e of sg.edges) {
    const a = pos.get(e.from), b = pos.get(e.to);
    if (!a || !b) continue;
    const line = document.createElementNS(ns, 'path');
    line.setAttribute('d', `M ${a.x} ${a.y} L ${b.x} ${b.y}`);
    line.setAttribute('class', 'edge-line');
    svg.appendChild(line);
  }
  // nodes
  for (const n of nodes) {
    const p = pos.get(n.service);
    const g = document.createElementNS(ns, 'g');
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 22);
    c.setAttribute('class', 'node-circle');
    g.appendChild(c);
    const t = document.createElementNS(ns, 'text');
    t.setAttribute('x', p.x); t.setAttribute('y', p.y);
    t.setAttribute('class', 'node-text');
    t.textContent = n.service.slice(0, 8);
    g.appendChild(t);
    svg.appendChild(g);
  }
}

function renderWaterfall(t, cp) {
  const container = $('#waterfall');
  const spans = t.spans;
  const minStart = Math.min(...spans.map(s => s.startTime));
  const total = cp.total || 1;
  const cpSet = new Set(cp.path);
  // sort by start time
  const sorted = [...spans].sort((a, b) => a.startTime - b.startTime);
  container.innerHTML = sorted.map(s => {
    const left = ((s.startTime - minStart) / total) * 100 * state.zoom;
    const width = Math.max(1, (s.duration / total) * 100 * state.zoom);
    const cls = cpSet.has(s.spanId) ? 'wf-bar cp' : 'wf-bar';
    return `<div class="wf-row">
      <div class="wf-label" title="${escapeHtml(s.serviceName)}::${escapeHtml(s.operationName)}">${escapeHtml(s.serviceName)}::${escapeHtml(s.operationName)}</div>
      <div class="wf-bar-wrap">
        <div class="${cls}" style="left:${left}%;width:${width}%"></div>
        <span class="wf-dur">${fmt(s.duration)}</span>
      </div>
    </div>`;
  }).join('');
}

function attachSpanClick(spans) {
  const rows = document.querySelectorAll('.wf-row');
  rows.forEach((row, i) => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', () => {
      const s = spans[i];
      if (!s) return;
      const detail = $('#spanDetail');
      detail.style.display = 'block';
      detail.innerHTML = `<strong>${escapeHtml(s.serviceName)}::${escapeHtml(s.operationName)}</strong><br>
        spanId: ${escapeHtml(s.spanId)}<br>
        parent: ${escapeHtml(s.parentSpanId || '(root)')}<br>
        duration: ${fmt(s.duration)} · start: ${s.startTime}<br>
        status: ${s.status}<br>
        tags: ${escapeHtml(JSON.stringify(s.tags || {}))}`;
    });
  });
}

function renderBottlenecks(items) {
  const list = $('#bottleneckList');
  list.innerHTML = items.map((b, i) => `
    <div class="list-item ${b.onCriticalPath ? 'cp' : ''}">
      <div class="head"><span>#${i + 1} ${escapeHtml(b.service)} — ${escapeHtml(b.operation)}</span><span>${fmt(b.duration)}</span></div>
      <div>${b.onCriticalPath ? '● on critical path' : '○ off critical path'}</div>
    </div>
  `).join('');
}

function populateCf(spans) {
  const sel = $('#cfSpan');
  sel.innerHTML = spans.map(s => `<option value="${s.spanId}">${escapeHtml(s.serviceName)}::${escapeHtml(s.operationName)} (${fmt(s.duration)})</option>`).join('');
}

$('#runCf').addEventListener('click', async () => {
  if (!state.trace) { alert('Analyze a trace first'); return; }
  const spanId = $('#cfSpan').value;
  const newDur = parseInt($('#cfDuration').value, 10);
  if (isNaN(newDur)) { alert('Enter new duration'); return; }
  const r = await api('/api/counterfactual', { trace: state.trace, spanId, newDuration: newDur });
  if (r.error) { $('#cfResult').textContent = r.error; return; }
  $('#cfResult').innerHTML = `
    Original total: ${fmt(r.originalTotal)}<br>
    New total: ${fmt(r.newTotal)}<br>
    Saved: ${fmt(r.saved || 0)}<br>
    On critical path: ${r.onCriticalPath ? 'yes' : 'no'}<br>
    <span class="muted">${escapeHtml(r.note || '')}</span>
  `;
});

$('#compareBtn').addEventListener('click', async () => {
  if (!state.trace) { alert('Analyze first trace first'); return; }
  let b;
  try { b = JSON.parse($('#traceB').value); } catch (e) { alert('Invalid JSON'); return; }
  const r = await api('/api/compare', { traceA: state.trace, traceB: b });
  if (r.error) { $('#compareResult').textContent = r.error; return; }
  $('#compareResult').innerHTML = `
    <div class="list-item"><div class="head"><span>A: ${escapeHtml(r.a.traceId)}</span><span>${fmt(r.a.total)}</span></div><div>${r.a.spans} spans · ${r.a.criticalPath.length} on CP</div></div>
    <div class="list-item"><div class="head"><span>B: ${escapeHtml(r.b.traceId)}</span><span>${fmt(r.b.total)}</span></div><div>${r.b.spans} spans · ${r.b.criticalPath.length} on CP</div></div>
    <div class="list-item"><div class="head"><span>Delta (B-A)</span><span>${fmt(r.totalDelta)}</span></div><div>spans Δ ${r.spanCountDelta} · services ${r.servicesA}→${r.servicesB}</div></div>
  `;
});

$('#runAnomaly').addEventListener('click', async () => {
  // try to get multiple traces from main input
  let input;
  try { input = JSON.parse($('#traceInput').value); } catch (e) { alert('Invalid JSON'); return; }
  let traces = [];
  if (Array.isArray(input) && input[0]?.spans) traces = input;
  else if (input.traces) traces = input.traces;
  else if (input.spans) traces = [input];
  const r = await api('/api/anomaly', { traces });
  if (r.error) { $('#anomalyResult').textContent = r.error; return; }
  let html = `<div class="list-item">Mean total: ${fmt(r.meanTotal)} · σ ${fmt(r.sdTotal)}</div>`;
  for (const t of r.traces) {
    html += `<div class="list-item ${t.anomaly ? 'cp' : ''}"><div class="head"><span>${escapeHtml(t.traceId)}</span><span>${fmt(t.total)}</span></div><div>z = ${t.z} ${t.anomaly ? '⚠ anomaly' : ''}</div></div>`;
  }
  for (const s of (r.spanAnomalies || [])) {
    html += `<div class="list-item cp"><div class="head"><span>${escapeHtml(s.operation)}</span><span>z=${s.z}</span></div><div>${escapeHtml(s.traceId)} · ${fmt(s.duration)}</div></div>`;
  }
  $('#anomalyResult').innerHTML = html;
});

async function renderPercentiles() {
  if (!state.traces.length) { $('#percentilesResult').innerHTML = '<div class="muted">Analyze traces first</div>'; return; }
  const r = await api('/api/percentiles', { traces: state.traces });
  if (r.error) { $('#percentilesResult').textContent = r.error; return; }
  let html = `<div class="list-item"><div class="head"><span>Total latency (n=${r.count})</span><span>P50 ${fmt(r.total.p50)}</span></div><div>P95 ${fmt(r.total.p95)} · P99 ${fmt(r.total.p99)}</div></div>`;
  for (const [svc, v] of Object.entries(r.byService)) {
    html += `<div class="list-item"><div class="head"><span>${escapeHtml(svc)}</span><span>P50 ${fmt(v.p50)}</span></div><div>P95 ${fmt(v.p95)} · P99 ${fmt(v.p99)} · n=${v.count}</div></div>`;
  }
  $('#percentilesResult').innerHTML = html;
}

function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#traceInput').value = ''; } });
