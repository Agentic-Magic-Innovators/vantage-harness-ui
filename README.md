# Vantage Harness UI

Harness administration shell with embedded telemetry module.

## URLs

- **Harness UI:** http://localhost:50225
- **Embedded telemetry:** loads `http://localhost:50224/dashboard?embed=1&bridge=<token>` (same bundled UI as standalone telemetry — no separate `:50226` container required)

## Docker (standalone deploy)

```powershell
copy .env.example .env
docker compose up -d --build
```

Requires harness-core (`:50223`) and telemetry-service (`:50224`) reachable from the browser.

Full guide: [vantage-platform/DOCKER.md](../vantage-platform/DOCKER.md)

## Embedded telemetry auth

1. User signs in to harness-ui (session on `:50223`).
2. Click **Telemetry** tab → harness-ui calls `POST /api/auth/telemetry-bridge` on harness-core.
3. Iframe opens telemetry-service `/dashboard` with bridge JWT; telemetry API accepts `Authorization: Bearer`.
