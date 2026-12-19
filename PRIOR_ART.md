# Prior Art and Gap Analysis: TraceWeave

TraceWeave sits next to established tools in this space. This page describes what common
alternatives cover and where TraceWeave adds value.

## Capability comparison

| Capability | TraceWeave | Typical alternative |
| --- | :---: | :---: |
| Live what-if latency simulation | Yes | Batch reports |
| Slack reporting so useless cuts are visible | Yes | Rarely |
| Offline with zero dependencies | Yes | Cloud APM |

## The gap this project closes

Interactive counterfactual latency prediction: reduce a span's duration and instantly see the new critical path and total latency, with slack reported so ineffective reductions are not oversold. CRISP (Uber, USENIX ATC '22) computes saving potential in batch reports; TraceWeave does it live in the browser.

## What is intentionally out of scope

- No hosted service, user accounts, or cloud sync.
- No telemetry: all analysis runs locally on your machine.
- Input formats and languages are limited to those listed in the README.

## Status

This gap analysis is reviewed with each release. Comments and corrections are welcome in
[Discussions](https://github.com/nikhilgiri047/traceweave/discussions).
