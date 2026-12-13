# Loopback Simulation Bridge API (`server.mjs`)

> **Security:** Strictly bound to `127.0.0.1` whenever `ALLOW_LAN=0` (default). All `/api/sim/*` routes require `X-BW-Token` (`getApiAuthToken()`) via `verifyProtectedApiRequest(req)`. Zero external runtime dependencies.

## Endpoints
- `GET /api/health` — Returns service health, `pure2d: true`, `zeroRuntimeDeps: true`, Node version, uptime, active simulation session count, and boolean provider readiness flags (zero secret values).
- `POST /api/sim/session` — Creates a bounded (max 8 concurrent, 30-min TTL) headless deterministic `GameSimulation` session (`{ seed, startCharacterId, toneMode }`). Returns `{ ok, sessionId, day, locationId, treasurySM, grainStoresT }`.
- `GET /api/sim/:sessionId/snapshot` — Returns the full authoritative JSON snapshot (`exportSnapshot()`).
- `POST /api/sim/:sessionId/command` — Executes either `{ type: 'STEP_HOURS', hours }` (capped at `240`) or any lawful `GameSimulation.executeCommand(cmd)` payload, returning authoritative deltas and `invariantOk`.
