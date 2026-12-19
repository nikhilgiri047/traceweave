'use strict';

function criticalPathAnalysis(spans) {
  // Find the longest path through the trace
  const spanMap = new Map(spans.map(s => [s.id, s]));
  const children = new Map();
  for (const s of spans) {
    if (s.parentId) {
      if (!children.has(s.parentId)) children.set(s.parentId, []);
      children.get(s.parentId).push(s.id);
    }
  }
  
  let longestPath = 0;
  let criticalPath = [];
  function dfs(id, path, duration) {
    const span = spanMap.get(id);
    if (!span) return;
    const newPath = [...path, id];
    const newDuration = duration + (span.duration || 0);
    if (newDuration > longestPath) { longestPath = newDuration; criticalPath = newPath; }
    for (const child of (children.get(id) || [])) dfs(child, newPath, newDuration);
  }
  const roots = spans.filter(s => !s.parentId);
  for (const root of roots) dfs(root.id, [], 0);
  return { criticalPath, totalDuration: longestPath, spanCount: criticalPath.length };
}

function bottleneckDetection(spans) {
  const sorted = [...spans].sort((a, b) => (b.duration || 0) - (a.duration || 0));
  const total = spans.reduce((a, s) => a + (s.duration || 0), 0);
  const bottlenecks = sorted.slice(0, 3).map(s => ({
    id: s.id, name: s.name, duration: s.duration,
    percentage: total > 0 ? Math.round((s.duration / total) * 100) : 0,
    recommendation: s.duration > total * 0.3 ? 'Optimize this span - it dominates trace time' : 'Minor contributor'
  }));
  return { bottlenecks, totalDuration: total };
}

function traceComparison(traceA, traceB) {
  const spansA = new Set(traceA.map(s => s.name));
  const spansB = new Set(traceB.map(s => s.name));
  const added = [...spansB].filter(s => !spansA.has(s));
  const removed = [...spansA].filter(s => !spansB.has(s));
  const common = [...spansA].filter(s => spansB.has(s));
  const durationA = traceA.reduce((a, s) => a + (s.duration || 0), 0);
  const durationB = traceB.reduce((a, s) => a + (s.duration || 0), 0);
  return { added, removed, common: common.length, durationChange: durationB - durationA, percentChange: durationA > 0 ? Math.round(((durationB - durationA) / durationA) * 100) : 0 };
}

function serviceDependencyGraph(spans) {
  const services = new Map();
  const edges = [];
  for (const s of spans) {
    if (!services.has(s.service)) services.set(s.service, { name: s.service, spanCount: 0, totalDuration: 0 });
    const svc = services.get(s.service);
    svc.spanCount++;
    svc.totalDuration += s.duration || 0;
    if (s.parentId) {
      const parent = spans.find(p => p.id === s.parentId);
      if (parent && parent.service !== s.service) {
        edges.push({ from: parent.service, to: s.service });
      }
    }
  }
  return { services: [...services.values()], edges: [...new Set(edges.map(e => JSON.stringify(e)))].map(e => JSON.parse(e)), serviceCount: services.size };
}

export { criticalPathAnalysis, bottleneckDetection, traceComparison, serviceDependencyGraph };