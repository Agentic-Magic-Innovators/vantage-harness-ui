// Harness UI shell — auth, admin config, developers (API on harness-core :50223)
const _fetch = typeof harnessFetch === 'function' ? harnessFetch : fetch.bind(window);

document.addEventListener('vantage:ready', function () {
  initHarnessTabs();
  _wireLoginOverlay();
  initAuth();
});

function _escapeHtml(text) {
  if (text == null) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _activateTab(targetId) {
  document.querySelectorAll('.sub-tab-btn').forEach(function (b) {
    b.classList.toggle('active', b.dataset.target === targetId);
  });
  document.querySelectorAll('.tab-content').forEach(function (c) {
    c.classList.toggle('active', c.id === targetId);
  });
}

function _activateRoleDefaultTab(role) {
  _activateTab(role === 'admin' ? 'architecture' : 'security');
}

function initMyTokenSection() {
  var section = document.getElementById('my-token-section');
  if (!section || section.dataset.wired) return;
  section.dataset.wired = '1';
  section.classList.remove('hidden');

  refreshMyTokens();

  var genBtn = document.getElementById('btn-generate-token');
  if (genBtn) {
    genBtn.addEventListener('click', async function () {
      genBtn.disabled = true;
      genBtn.textContent = 'Generating…';
      try {
        var res = await _fetch('/api/auth/my-token', { method: 'POST' });
        if (!res.ok) {
          var e = await res.json().catch(function () { return {}; });
          alert(e.detail || 'Failed to generate token');
          return;
        }
        var data = await res.json();
        showTokenReveal(data.token);
        await refreshMyTokens();
      } finally {
        genBtn.disabled = false;
        genBtn.textContent = '+ Generate New Token';
      }
    });
  }

  document.getElementById('btn-copy-token')?.addEventListener('click', function () {
    var input = document.getElementById('token-reveal-value');
    if (!input) return;
    navigator.clipboard.writeText(input.value).then(function () {
      var btn = document.getElementById('btn-copy-token');
      if (btn) {
        btn.textContent = 'Copied!';
        setTimeout(function () { btn.textContent = 'Copy'; }, 2000);
      }
    });
  });

  document.getElementById('btn-dismiss-token')?.addEventListener('click', hideTokenReveal);
}

async function refreshMyTokens() {
  var tbody = document.querySelector('#my-tokens-table tbody');
  if (!tbody) return;
  try {
    var res = await _fetch('/api/auth/my-tokens');
    if (!res.ok) {
      tbody.innerHTML = '<tr><td colspan="6">Failed to load tokens</td></tr>';
      return;
    }
    var data = await res.json();
    renderMyTokensTable(data.tokens || []);
  } catch {
    tbody.innerHTML = '<tr><td colspan="6">Error loading tokens</td></tr>';
  }
}

function renderMyTokensTable(tokens) {
  var tbody = document.querySelector('#my-tokens-table tbody');
  if (!tbody) return;
  if (!tokens.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted)">No active tokens — click <strong>Generate New Token</strong> to create one.</td></tr>';
    return;
  }
  tbody.innerHTML = tokens.map(function (t) {
    var created = t.createdAt ? t.createdAt.replace('T', ' ').slice(0, 19) : '—';
    var lastUsed = t.lastUsedAt ? t.lastUsedAt.replace('T', ' ').slice(0, 19) : 'Never';
    var scopes = (t.scopes || []).join(', ');
    return '<tr>' +
      '<td><code class="token-prefix">' + _escapeHtml(t.tokenPrefix) + '</code></td>' +
      '<td><span class="scope-chip">' + _escapeHtml(scopes) + '</span></td>' +
      '<td style="color:var(--text-muted)">' + _escapeHtml(t.note || '—') + '</td>' +
      '<td style="color:var(--text-muted);font-size:0.82rem">' + _escapeHtml(created) + '</td>' +
      '<td style="color:var(--text-muted);font-size:0.82rem">' + _escapeHtml(lastUsed) + '</td>' +
      '<td><button class="btn-rotate-token" data-token-id="' + _escapeHtml(t.id) + '">🔄 Rotate</button></td>' +
      '</tr>';
  }).join('');

  tbody.querySelectorAll('.btn-rotate-token').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      if (!confirm('Rotate this token? The old token will stop working immediately.')) return;
      btn.disabled = true;
      btn.textContent = 'Rotating…';
      try {
        var res = await _fetch('/api/auth/my-token/' + btn.dataset.tokenId + '/rotate', { method: 'POST' });
        if (!res.ok) {
          var e = await res.json().catch(function () { return {}; });
          alert(e.detail || 'Failed to rotate token');
          return;
        }
        var data = await res.json();
        showTokenReveal(data.token);
        await refreshMyTokens();
      } finally {
        btn.disabled = false;
        btn.textContent = '🔄 Rotate';
      }
    });
  });
}

function showTokenReveal(token) {
  var box = document.getElementById('token-reveal-box');
  var input = document.getElementById('token-reveal-value');
  if (!box || !input) return;
  input.value = token;
  box.classList.remove('hidden');
  input.select();
}

function hideTokenReveal() {
  document.getElementById('token-reveal-box')?.classList.add('hidden');
  var input = document.getElementById('token-reveal-value');
  if (input) input.value = '';
}

function initHarnessTabs() {
  document.querySelectorAll('.sub-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.sub-tab-btn').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.tab-content').forEach(function (c) { c.classList.remove('active'); });
      btn.classList.add('active');
      var target = document.getElementById(btn.dataset.target);
      if (target) target.classList.add('active');
    });
  });
}

function _showAuthError(type, msg) {
  var el = document.getElementById(type + '-login-error');
  if (el) { el.textContent = msg; el.classList.remove('hidden'); }
}

function _wireEmailForm() {
  /* email submit handled via _wireLoginOverlay delegation */
}

async function _initGoogleAuth() {
  try {
    var res = await _fetch('/api/auth/config');
    if (!res.ok) return;
    var authCfg = await res.json();

    if (authCfg.googleEnabled) {
      document.getElementById('google-auth-section')?.classList.remove('hidden');
      if (authCfg.emailLoginEnabled) {
        document.getElementById('email-auth-section')?.classList.remove('hidden');
        document.getElementById('email-auth-divider')?.classList.remove('hidden');
        _wireEmailForm();
      } else {
        document.getElementById('email-auth-section')?.classList.add('hidden');
      }

      var waited = 0;
      while (typeof google === 'undefined' && waited < 3000) {
        await new Promise(function (r) { setTimeout(r, 100); });
        waited += 100;
      }
      if (typeof google === 'undefined') return;

      var btnHost = document.getElementById('google-signin-btn');
      if (!btnHost) return;
      btnHost.innerHTML = '';

      google.accounts.id.initialize({
        client_id: authCfg.googleClientId,
        callback: _handleGoogleCredential,
      });
      google.accounts.id.renderButton(btnHost, {
        theme: 'filled_black',
        size: 'large',
        width: 280,
        text: 'signin_with',
      });
    } else {
      document.getElementById('email-auth-section')?.classList.remove('hidden');
      _wireEmailForm();
    }
  } catch (e) {
    console.warn('[Auth] config fetch failed', e);
  }
}

async function _handleGoogleCredential(credentialResponse) {
  try {
    var res = await _fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: credentialResponse.credential }),
    });
    if (res.ok) {
      window.currentUser = await res.json();
      _onAuthSuccess();
    } else {
      var err = await res.json().catch(function () { return {}; });
      _showAuthError('google', err.detail || 'Google login failed');
    }
  } catch {
    _showAuthError('google', 'Network error — is harness-core running?');
  }
}

function _wireLoginOverlay() {
  var overlay = document.getElementById('login-overlay');
  if (!overlay || overlay.dataset.loginWired) return;
  overlay.dataset.loginWired = '1';

  overlay.addEventListener('click', function (e) {
    var tab = e.target.closest('.login-tab');
    if (!tab) return;
    overlay.querySelectorAll('.login-tab').forEach(function (b) { b.classList.remove('active'); });
    overlay.querySelectorAll('.auth-panel').forEach(function (p) { p.classList.add('hidden'); });
    tab.classList.add('active');
    var panel = document.getElementById('auth-panel-' + tab.dataset.authTab);
    if (panel) panel.classList.remove('hidden');
    if (tab.dataset.authTab === 'user') _initGoogleAuth();
  });

  overlay.addEventListener('submit', async function (e) {
    if (e.target.id === 'admin-login-form') {
      e.preventDefault();
      var form = e.target;
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Signing in…';
      try {
        var res = await _fetch('/api/auth/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: document.getElementById('admin-username').value,
            password: document.getElementById('admin-password').value,
          }),
        });
        if (res.ok) {
          window.currentUser = await res.json();
          _onAuthSuccess();
        } else {
          var err = await res.json().catch(function () { return {}; });
          _showAuthError('admin', err.detail || 'Invalid credentials');
        }
      } catch {
        _showAuthError('admin', 'Network error — is harness-core running on ' + (window.VANTAGE_CONFIG.harnessApiBase || ':50223') + '?');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Sign in as Admin';
      }
      return;
    }
    if (e.target.id === 'user-email-form') {
      e.preventDefault();
      var emailForm = e.target;
      var emailBtn = emailForm.querySelector('button[type="submit"]');
      emailBtn.disabled = true;
      emailBtn.textContent = 'Signing in…';
      try {
        var res2 = await _fetch('/api/auth/user/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: document.getElementById('user-email').value }),
        });
        if (res2.ok) {
          window.currentUser = await res2.json();
          _onAuthSuccess();
        } else {
          var err2 = await res2.json().catch(function () { return {}; });
          _showAuthError('google', err2.detail || 'Login failed');
        }
      } catch {
        _showAuthError('google', 'Network error — is harness-core running on ' + (window.VANTAGE_CONFIG.harnessApiBase || ':50223') + '?');
      } finally {
        emailBtn.disabled = false;
        emailBtn.textContent = 'Sign in as User';
      }
    }
  });
}

function _showLoginScreen() {
  var overlay = document.getElementById('login-overlay');
  if (!overlay) {
    console.warn('[Auth] login-overlay not found — partial may still be loading');
    return;
  }
  overlay.classList.remove('hidden');
  _wireLoginOverlay();
}

function _applySessionVisibility(isUserScope) {
  document.querySelectorAll('.admin-only-tab').forEach(function (tab) {
    tab.style.display = isUserScope ? 'none' : '';
  });
  document.querySelectorAll('.user-only-element').forEach(function (el) {
    el.style.display = isUserScope ? '' : 'none';
  });
}

function _onAuthSuccess() {
  document.getElementById('login-overlay')?.classList.add('hidden');

  var roleEl = document.getElementById('nav-user-role');
  var idEl = document.getElementById('nav-user-id');
  var infoEl = document.getElementById('nav-user-info');
  if (roleEl) {
    roleEl.textContent = window.currentUser.role;
    roleEl.className = 'nav-user-role role-' + window.currentUser.role;
  }
  if (idEl) idEl.textContent = window.currentUser.userId;
  if (infoEl) infoEl.classList.remove('hidden');

  _applySessionVisibility(window.currentUser.role === 'user');
  if (window.currentUser.role === 'admin') {
    document.querySelectorAll('.admin-only-tab').forEach(function (el) { el.classList.remove('hidden'); });
  }

  initMyTokenSection();
  _activateRoleDefaultTab(window.currentUser.role);
  initAdminConfig();
  initDeveloperPlayground();
}

async function initAuth() {
  try {
    var res = await _fetch('/api/auth/me');
    if (res.ok) {
      window.currentUser = await res.json();
      _onAuthSuccess();
      return;
    }
  } catch (_) { /* show login */ }
  _showLoginScreen();
}

async function initAdminConfig() {
  var saveBtn = document.getElementById('btn-save-config');
  if (!saveBtn || saveBtn.dataset.wired) return;
  saveBtn.dataset.wired = '1';
  try {
    var res = await _fetch('/admin/config');
    if (res.ok) {
      var cfg = await res.json();
      var ta = document.getElementById('config-editor');
      if (ta) ta.value = JSON.stringify(cfg, null, 2);
    }
  } catch (_) { /* optional */ }
  saveBtn.addEventListener('click', async function () {
    var ta = document.getElementById('config-editor');
    try {
      var body = JSON.parse(ta.value);
      var response = await _fetch('/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      alert(response.ok ? 'Config saved' : 'Save failed');
    } catch (e) {
      alert('Invalid JSON: ' + e.message);
    }
  });
}

function initDeveloperPlayground() {
  var btn = document.getElementById('btn-simulate-route');
  if (!btn || btn.dataset.wired) return;
  btn.dataset.wired = '1';
  btn.addEventListener('click', async function () {
    var prompt = document.getElementById('simulate-prompt')?.value || 'Hello';
    var res = await _fetch('/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'vantage', messages: [{ role: 'user', content: prompt }] }),
    });
    var out = document.getElementById('simulate-output');
    if (out) out.textContent = await res.text();
  });
}

async function logout() {
  await _fetch('/api/auth/logout', { method: 'POST' }).catch(function () {});
  window.currentUser = null;
  document.getElementById('nav-user-info')?.classList.add('hidden');
  document.querySelectorAll('.admin-only-tab').forEach(function (tab) { tab.style.display = ''; });
  document.querySelectorAll('.user-only-element').forEach(function (el) { el.style.display = ''; });
  document.querySelectorAll('.login-error').forEach(function (el) { el.classList.add('hidden'); });
  var pw = document.getElementById('admin-password');
  if (pw) pw.value = '';
  _showLoginScreen();
}

window.logout = logout;
