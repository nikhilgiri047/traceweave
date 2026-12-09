# TraceWeave

**Offline distributed trace analyzer.** Paste a Jaeger or OpenTelemetry trace and
get the critical path, a service dependency graph, bottleneck ranking, an
interactive "what if this span were faster?" simulator, trace comparison, and
statistical anomaly detection. One Node process, zero network.

```
$ traceweave serve
# open http://127.0.0.1:8090
```

## World-first

Interactive counterfactual latency prediction: reduce a span's duration and
instantly see the new critical path and total latency, with slack reported so
ineffective reductions are not oversold. CRISP (Uber, USENIX ATC '22) computes
saving potential in batch reports; TraceWeave does it live in the browser.

## Quickstart

```bash
cd traceweave
npm test          # 11 tests
npm run lint
npm start         # http://127.0.0.1:8090
```

Load the demo trace to explore, or paste your own Jaeger/OTLP JSON.

## Docker

```bash
docker compose up --build
```

## License

MIT
