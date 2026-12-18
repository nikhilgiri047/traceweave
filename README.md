# TraceWeave

Offline distributed trace analyzer. Built for developers who need to find bottlenecks and predict latency improvements — without sending traces to cloud services.

![tests](https://img.shields.io/badge/tests-13%20passing-brightgreen)
![runtime deps](https://img.shields.io/badge/runtime%20deps-0-blue)
![network](https://img.shields.io/badge/network-offline-lightgrey)
![license](https://img.shields.io/badge/license-MIT-green)

Offline distributed trace analyzer. Built for developers who need to find bottlenecks and predict latency improvements — without sending traces to cloud services.

## Quick start

```bash
traceweave serve
# open http://127.0.0.1:8090
```

Expected: a local server starts on port 8090 with a trace analysis dashboard.

## Why it exists

Interactive counterfactual latency prediction: reduce a span's duration and instantly see the new critical path and total latency, with slack reported so ineffective reductions are not oversold. CRISP (Uber, USENIX ATC '22) computes saving potential in batch reports; TraceWeave does it live in the browser — so you can explore "what if this span were faster?" before writing the optimization.

## Who it's for

- Developers optimizing distributed systems
- SREs finding bottlenecks in production traces
- Teams comparing traces before and after changes
- Anyone who needs offline trace analysis without cloud dependencies

## Key features

- Critical path extraction from Jaeger/OTel traces
- Service dependency graph visualization
- Bottleneck ranking
- "What if this span were faster?" simulator
- Trace comparison tool
- Statistical anomaly detection
- Light and dark themes, 360px layout, strict CSP

## Badges

![tests](https://img.shields.io/badge/tests-13%20passing-brightgreen)
![runtime deps](https://img.shields.io/badge/runtime%20deps-0-blue)
![network](https://img.shields.io/badge/network-offline-lightgrey)
![license](https://img.shields.io/badge/license-MIT-green)

## Documentation

- `docs/` — trace format guide, bottleneck method, counterfactual simulator

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

See [SECURITY.md](SECURITY.md).


## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nikhilgiri047/traceweave&type=Date)](https://star-history.com/#nikhilgiri047/traceweave&Date)

## License

MIT