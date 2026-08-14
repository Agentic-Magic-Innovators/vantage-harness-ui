window.VANTAGE_CONFIG = Object.assign({
  harnessApiBase: window.location.origin,
  telemetryApiBase: 'http://localhost:50224',
  telemetryUiUrl: 'http://localhost:50224/dashboard',
}, window.VANTAGE_CONFIG || {});

function harnessUrl(path) {
  const base = (window.VANTAGE_CONFIG.harnessApiBase || '').replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : '/' + path}`;
}

function harnessFetch(path, options = {}) {
  return fetch(harnessUrl(path), { ...(options || {}), credentials: 'include' });
}

async function mountEmbeddedTelemetry(container) {
  if (!container) return;
  container.innerHTML = '<div class="loading">Loading telemetry…</div>';
  try {
    const bridge = await harnessFetch('/api/auth/telemetry-bridge', { method: 'POST' });
    if (!bridge.ok) throw new Error('Telemetry bridge unavailable — log in to harness UI first');
    const { token } = await bridge.json();
    const src = `${window.VANTAGE_CONFIG.telemetryUiUrl}?embed=1&bridge=${encodeURIComponent(token)}`;
    container.innerHTML = `<iframe class="telemetry-embed-frame" src="${src}" title="Vantage Telemetry"></iframe>`;
  } catch (err) {
    container.innerHTML = `<div class="guidance-box"><p>Telemetry unavailable: ${err.message}</p><p>Ensure vantage-telemetry-service is running on ${window.VANTAGE_CONFIG.telemetryApiBase}</p></div>`;
  }
}

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.tab-btn[data-target="telemetry"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      mountEmbeddedTelemetry(document.getElementById('telemetry-embed'));
    });
  });
});
