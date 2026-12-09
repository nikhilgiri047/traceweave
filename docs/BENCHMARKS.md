# Benchmarks — TraceWeave

Machine: Windows 11, Node v22.23.2.

- `npm test`: 11 tests, ~0.1 s.
- Critical path on demo trace (7 spans): < 1 ms.
- Service graph: < 1 ms.

## Tests

`npm test` — 11 tests.
`npm run lint` — node --check on src.
