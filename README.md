<div align="center">
  <img src="docs/banner.svg" alt="TraceWeave banner" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/nikhilgiri047/traceweave/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/traceweave/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/traceweave/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/traceweave?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <a href="https://github.com/nikhilgiri047/traceweave/stargazers"><img src="https://img.shields.io/github/stars/nikhilgiri047/traceweave?style=social" alt="GitHub stars" /></a>
</p>

<h3 align="center">Find the real critical path in distributed traces — and test what-if latency fixes live.</h3>

<p align="center">Offline distributed trace analyzer: critical-path attribution, service graph, bottleneck ranking, and counterfactual what-if latency prediction.</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> &middot;
  <a href="#key-features"><strong>Features</strong></a> &middot;
  <a href="#how-it-works"><strong>How it works</strong></a> &middot;
  <a href="https://github.com/nikhilgiri047/traceweave/discussions"><strong>Discussions</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="TraceWeave dashboard" width="100%" />
</p>

## Why TraceWeave?

Interactive counterfactual latency prediction: reduce a span's duration and instantly see the new critical path and total latency, with slack reported so ineffective reductions are not oversold. CRISP (Uber, USENIX ATC '22) computes saving potential in batch reports; TraceWeave does it live in the browser.

| | TraceWeave | Typical alternative |
| --- | :---: | :---: |
| Live what-if latency simulation | Yes | Batch reports |
| Slack reporting so useless cuts are visible | Yes | Rarely |
| Offline with zero dependencies | Yes | Cloud APM |

## Who it's for

- Developers optimizing distributed systems
- SREs finding bottlenecks in production traces
- Teams comparing traces before and after changes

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

```bash
traceweave demo
traceweave serve
# open http://127.0.0.1:8090
```

A local dashboard on port 8090 with a trace analysis view and critical-path highlights.

## Usage

```bash
node src/cli.js serve --port 8090
npm test
```

## How it works

The analysis is deterministic and explainable. Core building blocks:

- Critical path in a span DAG
- Counterfactual latency prediction with slack
- Service graph bottleneck ranking

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## Documentation

- [`docs/`](docs/) — architecture, API, and benchmarks (BENCHMARKS.md, DESIGN.md)
- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/traceweave). See [LICENSE](LICENSE).
