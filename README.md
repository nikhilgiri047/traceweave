# TraceWeave

![tests](https://img.shields.io/badge/tests-?%20passing-brightgreen)
![runtime deps](https://img.shields.io/badge/runtime%20deps-0-blue)
![network](https://img.shields.io/badge/network-offline-lightgrey)
![license](https://img.shields.io/badge/license-MIT-green)

Offline distributed trace analyzer.

One Node process. Zero network.

## What it does

Paste a Jaeger or OpenTelemetry trace and get the critical path, a service dependency graph, bottleneck ranking, an interactive "what if this span were faster?" simulator, trace comparison, and statistical anomaly detection.

## Quick start

```bash
traceweave serve
# open http://127.0.0.1:8090
```

## Key features

- Critical path extraction from Jaeger/OTel traces
- Service dependency graph visualization
- Bottleneck ranking
- "What if this span were faster?" simulator
- Trace comparison tool
- Statistical anomaly detection
- Light and dark themes, 360px layout, strict CSP

## Why it matters

## Contributing
See CONTRIBUTING.md.

Interactive counterfactual latency prediction: reduce a span's duration and instantly see the new critical path and total latency, with slack reported so ineffective reductions are not oversold. CRISP (Uber, USENIX ATC '22) computes saving potential in batch reports; TraceWeave does it live in the browser.

## License

MIT
