/* ============================================================================
   统一认证接口
   ----------------------------------------------------------------------------
   线上（GitHub Pages）：调用 Supabase RPC
       verify_password(p_code text)  -> { ok, token, used, maxUses, remaining }
       check_session(p_token text)   -> { ok, code, used, maxUses, remaining }
   本机（127.0.0.1 / localhost）：调用 Node 服务的 /api/auth、/api/session，
   这样本地开发不依赖网络，两边行为保持一致。
   ========================================================================== */
(function () {
  'use strict';

  const cfg = window.SITE_CONFIG || {};
  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const hasSupabase = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const USE_LOCAL = isLocalHost || !hasSupabase;

  async function postJSON(url, body, headers) {
    const res = await fetch(url, {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}),
      body: JSON.stringify(body || {})
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const msg = (data && (data.message || data.hint)) || ('HTTP ' + res.status);
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function rpc(fn, body) {
    return postJSON(
      String(cfg.supabaseUrl).replace(/\/+$/, '') + '/rest/v1/rpc/' + fn,
      body,
      { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey }
    );
  }

  window.API = {
    mode: USE_LOCAL ? 'local' : 'supabase',

    /* 校验密码并扣减 1 次使用机会 */
    async verifyPassword(password) {
      if (USE_LOCAL) return postJSON('/api/auth', { password });
      const d = await rpc('verify_password', { p_code: password });
      return d || { ok: false, code: 'EMPTY', message: '服务返回为空，请重试' };
    },

    /* 校验会话票据（刷新页面用，不扣次数） */
    async checkSession(token) {
      if (!token) return { ok: false, code: 'NO_SESSION' };
      if (USE_LOCAL) return postJSON('/api/session', { token });
      try {
        const d = await rpc('check_session', { p_token: token });
        return d || { ok: false, code: 'NO_SESSION' };
      } catch (e) {
        return { ok: false, code: 'NO_SESSION' };
      }
    }
  };
})();
