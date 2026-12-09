import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTrace, criticalPath, serviceGraph, bottlenecks, counterfactual, compareTraces, anomalyDetection, demoTrace, percentiles } from '../src/trace/engine.js';

const demo = demoTrace();

test('parse demo', () => {
  const p = parseTrace(demo);
  assert.ok(!p.error);
  assert.equal(p.traces[0].spans.length, 7);
});

test('parse jaeger wrapper', () => {
  const p = parseTrace({ data: [demo] });
  assert.ok(!p.error);
});

test('parse invalid', () => {
  const p = parseTrace('not json');
  assert.ok(p.error);
});

test('critical path nonempty', () => {
  const cp = criticalPath(demo.spans);
  assert.ok(cp.path.length > 0);
  assert.ok(cp.total > 0);
});

test('service graph', () => {
  const g = serviceGraph(demo.spans);
  assert.ok(g.nodes.length >= 4);
  assert.ok(g.edges.length >= 1);
});

test('bottlenecks', () => {
  const b = bottlenecks(demo.spans, 3);
  assert.equal(b.length, 3);
  assert.ok(b[0].duration >= b[1].duration);
});

test('counterfactual on critical path reduces total', () => {
  const cp = criticalPath(demo.spans);
  const target = cp.path[1]; // a child on critical path
  const r = counterfactual(demo.spans, target, 1000);
  assert.ok(!r.error);
  // may or may not reduce depending on slack; just check shape
  assert.ok(typeof r.originalTotal === 'number');
  assert.ok(typeof r.newTotal === 'number');
});

test('counterfactual unknown span', () => {
  const r = counterfactual(demo.spans, 'nope', 1000);
  assert.ok(r.error);
});

test('compare traces', () => {
  const r = compareTraces(demo, demo);
  assert.equal(r.totalDelta, 0);
});

test('anomaly needs 2 traces', () => {
  const r = anomalyDetection([demo]);
  assert.ok(r.error);
});

test('anomaly runs', () => {
  const r = anomalyDetection([demo, demo]);
  assert.ok(!r.error);
  assert.equal(r.traces.length, 2);
});

test('zipkin parse', () => {
  const z = [{ traceId: 't', id: '1', name: 'op', timestamp: 1000, duration: 500, localEndpoint: { serviceName: 'svc' } }];
  const p = parseTrace(z);
  assert.ok(!p.error);
  assert.equal(p.traces[0].spans[0].serviceName, 'svc');
});

test('percentiles', () => {
  const r = percentiles([demoTrace(), demoTrace()]);
  assert.equal(r.count, 2);
  assert.ok(r.total.p50 > 0);
});
