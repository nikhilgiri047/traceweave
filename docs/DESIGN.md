# Design — TraceWeave

## Research (prior art)

- CRISP: Critical Path Analysis of Microservice Traces (USENIX ATC '22): https://github.com/uber-research/CRISP
- Automated analysis of distributed tracing: challenges and research directions (2021)
- Distributed computation of the critical path from execution traces (Denys 2023)
- Jaeger / OpenTelemetry trace model

## World-first capability

**Offline trace analyzer with interactive counterfactual "what-if" latency prediction:**
drag a span's duration down and instantly see the new critical path and total
latency, including slack (next-best sibling) so reductions that don't change the
critical path are reported honestly. Combined with service-graph aggregation,
bottleneck ranking, trace comparison and statistical anomaly detection — all
offline, zero network. CRISP computes saving potential but is a batch CLI
producing reports; TraceWeave is interactive and runs in the browser.

## Architecture

- `src/trace/engine.js` — parsing, critical path (longest dependent chain),
  service graph, bottleneck ranking, counterfactual, comparison, anomaly detection.
- `src/server.js` — node:http API + static.
- `src/cli.js` — CLI.

## Limitations

- Critical path assumes span duration includes child durations (standard for
  most instrumentations).
- Counterfactual is an estimate: assumes parent duration tracks the critical
  child and ignores scheduling overlap / resource contention.
- Anomaly detection uses simple z-scores; needs >= 2 traces.
- Trace format support: Jaeger and basic OTLP; other vendors may need mapping.
