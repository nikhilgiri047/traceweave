# traceweave

> **Most trace tools show you the path. TraceWeave shows you what to change.**

Offline distributed trace analyzer: critical-path attribution, service graph, bottleneck ranking, and counterfactual what-if latency prediction. Zero dependencies. Runs entirely offline.

**Who it's for:** developers optimizing distributed systems, SREs finding bottlenecks in production traces, and teams comparing traces before and after changes.

<p align="center">
  <a href="https://github.com/nikhilgiri047/traceweave/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/traceweave/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/traceweave/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/traceweave?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/dependencies-zero-0ea5e9" alt="Zero dependencies" />
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="TraceWeave dashboard: critical path, service graph, and what-if latency simulator" width="100%" />
</p>

### The 4 analysis features

Analyze your distributed traces and receive:

- **Critical path extraction** — from Jaeger and OpenTelemetry traces
- **Service dependency graph** — visualization of span relationships
- **Bottleneck ranking** — identify the slowest spans
- **What-if latency prediction** — simulate faster spans and see new critical path

### What you'll get

Analyze your traces and receive:

- **Critical path extraction** — from Jaeger and OpenTelemetry traces
- **Service dependency graph** — visualization of span relationships
- **Bottleneck ranking** — identify the slowest spans
- **What-if latency prediction** — simulate faster spans and see new critical path
- **Slack reporting** — so useless cuts are visible
- **Trace comparison** — across time or deploys
- **Statistical anomaly detection** — flag unusual spans
- **Demo trace generator** — try it immediately
- **Local dashboard** with trace analysis view and critical-path highlights
- **Zero runtime dependencies**

## Contents

- [Why traceweave?](#why-traceweave)
- [Key features](#key-features)
- [Quick start](#quick-start)
- [Example output](#example-output)
- [The 4 analysis features](#the-4-analysis-features)
- [How it works](#how-it-works)
- [API](#api)
- [Dashboard](#dashboard)
- [Limitations](#limitations)
- [Documentation](#documentation)
- [FAQ](#faq)
- [Getting help](#getting-help)
- [Contributing](#contributing)
- [License](#license)
- [Roadmap](#roadmap)

## Why traceweave?

Interactive counterfactual latency prediction: reduce a span's duration and instantly see the new critical path and total latency, with slack reported so ineffective reductions are not oversold. CRISP (Uber, USENIX ATC '22) computes saving potential in batch reports; TraceWeave does it live in the browser.

| | TraceWeave | Typical alternative |
| --- | :---: | :---: |
| Live what-if latency simulation | Yes | Batch reports |
| Slack reporting so useless cuts are visible | Yes | Rarely |
| Offline with zero dependencies | Yes | Cloud APM |
| Service dependency graph | Yes | Text trace view |

## Key features

- Critical path extraction from Jaeger and OpenTelemetry traces
- Service dependency graph visualization
- Bottleneck ranking
- "What if this span were faster?" simulator with slack reporting
- Trace comparison across time or deploys
- Statistical anomaly detection
- Demo trace generator and local dashboard; zero runtime dependencies

## Quick start

**Requirements:** Node.js 18+. Zero runtime dependencies.

1. Generate a demo trace:

   ```bash
   node src/cli.js demo
   ```

2. Start the dashboard:

   ```bash
   node src/cli.js serve
   ```

   A local dashboard opens on port 8090 with a trace analysis view and critical-path highlights.

3. Run tests:

   ```bash
   npm test
   ```

## Example output

```
TraceWeave v1.0.0
Trace: checkout-service (12 spans, 340ms total)

Critical path:
  1. api-gateway: 5ms
  2. auth-service: 15ms
  3. cart-service: 120ms  ← bottleneck
  4. payment-service: 100ms
  5. inventory-service: 80ms
  6. order-service: 20ms
  Total: 340ms

What-if: cart-service 120ms → 60ms
  New critical path: 280ms (60ms saved)
  Slack: auth-service has 105ms slack (ineffective cut)
  New bottleneck: payment-service (100ms)

Bottleneck ranking:
  1. cart-service: 120ms (35% of total)
  2. payment-service: 100ms (29% of total)
  3. inventory-service: 80ms (24% of total)
```

## The 4 analysis features

**Critical path extraction** — from Jaeger and OpenTelemetry traces. Finds the longest path through the span DAG.

**Service dependency graph** — visualization of span relationships. See how services call each other.

**Bottleneck ranking** — identify the slowest spans. Rank spans by their contribution to total latency.

**What-if latency prediction** — simulate faster spans and see new critical path. Reduce a span's duration and see the impact instantly.

## How it works

The analysis is deterministic and explainable. Core building blocks:

- Critical path in a span DAG
- Counterfactual latency prediction with slack
- Service graph bottleneck ranking
- Statistical anomaly detection

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## API

```js
import { analyzeTrace, getCriticalPath, whatIf, getBottlenecks } from 'traceweave';

const trace = analyzeTrace('trace.json');
console.log(trace.totalLatency, trace.spans.length);

const path = getCriticalPath(trace);
console.log(path.spans.map(s => s.name), path.totalLatency);

const result = whatIf(trace, 'cart-service', 60);
console.log(result.newLatency, result.slack, result.newBottleneck);

const bottlenecks = getBottlenecks(trace);
console.log(bottlenecks[0].name, bottlenecks[0].latency);
```

Advanced helpers are available on the same instance: `getServiceGraph, getAnomalies, compareTraces, getSlack`.

## Dashboard

The local dashboard (`ui/dashboard.html`) shows the trace analysis view and critical-path highlights. It supports light and dark themes. It runs fully offline: no CDNs, no network calls.

## Limitations

- Input must be Jaeger or OpenTelemetry trace format.
- What-if prediction assumes span durations are independent; coupled durations are not modeled.
- Service graph requires span parent-child relationships; missing links are not inferred.
- The dashboard shows sample data; load your own trace to see real numbers.

## Documentation

- [`docs/`](docs/) — architecture, API, and benchmarks (BENCHMARKS.md, DESIGN.md)
- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## FAQ

**Does it run in a browser?** The dashboard is plain HTML/CSS/JS and works offline. The traceweave engine runs on Node.js.

**Can I use it in CI?** Yes. Call the API functions in a Node script and fail the build on latency above threshold.

**Does it send data anywhere?** No. All computation runs on your machine.

**Why not just use Jaeger UI?** Jaeger shows traces. TraceWeave finds the critical path and tests what-if latency fixes live.

## Getting help

- Open an [issue](https://github.com/nikhilgiri047/traceweave/issues) for bugs or feature requests.
- Start a [discussion](https://github.com/nikhilgiri047/traceweave/discussions) for questions.
- See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

```bash
npm install
npm test
```

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/traceweave). See [LICENSE](LICENSE). This project is free to use, modify, and distribute.

## Roadmap

- [ ] GitHub Action for CI trace analysis
- [ ] More trace formats (Zipkin, AWS X-Ray)
- [ ] VS Code extension with inline trace analysis
- [ ] More anomaly detection algorithms

## Star this repo

If traceweave helps you optimize your distributed systems, please star the repo. It helps others discover the project.

## Star history

<p align="center">
  <a href="https://star-history.com/#nikhilgiri047/traceweave&Date"><img src="https://api.star-history.com/svg?repos=nikhilgiri047/traceweave&type=Date" alt="Star history chart" width="600" /></a>
</p>
