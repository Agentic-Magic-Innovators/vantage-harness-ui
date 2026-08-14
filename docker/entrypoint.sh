#!/bin/sh
set -eu

HARNESS_BASE="${VANTAGE_HARNESS_URL:-http://localhost:50223}"
HARNESS_BASE="${HARNESS_BASE%/}"
TELEMETRY_API="${VANTAGE_TELEMETRY_URL:-http://localhost:50224}"
TELEMETRY_API="${TELEMETRY_API%/}"
TELEMETRY_UI="${VANTAGE_TELEMETRY_UI_URL:-${TELEMETRY_API}/dashboard}"
TELEMETRY_UI="${TELEMETRY_UI%/}"

mkdir -p /usr/share/nginx/html/static/js

cat > /usr/share/nginx/html/static/js/runtime-config.js <<EOF
window.VANTAGE_CONFIG = window.VANTAGE_CONFIG || {};
window.VANTAGE_CONFIG.harnessApiBase = "${HARNESS_BASE}";
window.VANTAGE_CONFIG.telemetryApiBase = "${TELEMETRY_API}";
window.VANTAGE_CONFIG.telemetryUiUrl = "${TELEMETRY_UI}";
EOF

exec nginx -g "daemon off;"
