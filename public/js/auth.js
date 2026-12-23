(function (root) {
  const TOKEN_KEY = 'kosmobrawl_auth_token';
  const USER_KEY = 'kosmobrawl_auth_user';
  const SYNC_DEBOUNCE_MS = 1800;

  class KosmoAuth {
    constructor() {
      this.token = null;
      this.user = null;
      this.syncState = 'local'; // 'local' | 'syncing' | 'synced' | 'offline'
      this.syncTimer = null;
      this.pendingPayload = null;
      this.onChange = null;
      this.getBaseUrl = () => '';

      try {
        this.token = localStorage.getItem(TOKEN_KEY) || null;
        const rawUser = localStorage.getItem(USER_KEY);
        if (rawUser) this.user = JSON.parse(rawUser);
      } catch (_) {
        this.token = null;
        this.user = null;
      }
    }

    configure({ getBaseUrl, onChange } = {}) {
      if (typeof getBaseUrl === 'function') this.getBaseUrl = getBaseUrl;
      if (typeof onChange === 'function') this.onChange = onChange;
    }

    notify() {
      if (typeof this.onChange === 'function') {
        this.onChange({
          user: this.user,
          syncState: this.syncState,
          loggedIn: this.isLoggedIn()
        });
      }
    }

    isLoggedIn() {
      return Boolean(this.token && this.user);
    }

    apiUrl(endpoint) {
      const base = String(this.getBaseUrl() || '').trim().replace(/\/+$/, '');
      return `${base}${endpoint}`;
    }

    async request(endpoint, opts = {}) {
      const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
      if (this.token) headers.Authorization = `Bearer ${this.token}`;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
      try {
        const res = await fetch(this.apiUrl(endpoint), {
          method: opts.method || 'GET',
          headers,
          body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
          signal: ctrl ? ctrl.signal : undefined
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, status: res.status, error: data.error || `HTTP ${res.status}` };
        }
        return data;
      } catch (err) {
        return { ok: false, offline: true, error: 'Server unreachable (playing offline)' };
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    setSession(token, user) {
      this.token = token || null;
      this.user = user || null;
      this.syncState = this.isLoggedIn() ? 'synced' : 'local';
      try {
        if (this.token) localStorage.setItem(TOKEN_KEY, this.token);
        else localStorage.removeItem(TOKEN_KEY);
        if (this.user) localStorage.setItem(USER_KEY, JSON.stringify(this.user));
        else localStorage.removeItem(USER_KEY);
      } catch (_) {}
      this.notify();
    }

    async restoreSession() {
      if (!this.token) {
        this.syncState = 'local';
        this.notify();
        return { ok: false };
      }
      const res = await this.request('/api/auth/me');
      if (res.ok && res.user) {
        this.setSession(this.token, res.user);
        return res;
      }
      if (res.status === 401) {
        this.setSession(null, null);
      } else {
        this.syncState = 'offline';
        this.notify();
      }
      return res;
    }

    async signup(username, password, initialSave = null) {
      const res = await this.request('/api/auth/signup', {
        method: 'POST',
        body: { username, password, initialSave }
      });
      if (res.ok) {
        this.setSession(res.token, res.user);
      }
      return res;
    }

    async login(username, password) {
      const res = await this.request('/api/auth/login', {
        method: 'POST',
        body: { username, password }
      });
      if (res.ok) {
        this.setSession(res.token, res.user);
      }
      return res;
    }

    async logout() {
      await this.flushPendingSave();
      if (this.token) {
        await this.request('/api/auth/logout', { method: 'POST' }).catch(() => {});
      }
      this.pendingPayload = null;
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
      this.setSession(null, null);
    }

    queueCloudSave(payload) {
      if (!this.isLoggedIn() || !payload) return;
      this.pendingPayload = payload;
      this.syncState = 'syncing';
      this.notify();
      clearTimeout(this.syncTimer);
      this.syncTimer = setTimeout(() => {
        this.flushPendingSave();
      }, SYNC_DEBOUNCE_MS);
    }

    async flushPendingSave() {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
      if (!this.isLoggedIn() || !this.pendingPayload) return { ok: false };
      const payload = this.pendingPayload;
      this.pendingPayload = null;
      const res = await this.request('/api/sp/save', {
        method: 'POST',
        body: { save: payload }
      });
      if (res.ok) {
        this.syncState = 'synced';
      } else if (res.offline) {
        this.pendingPayload = payload;
        this.syncState = 'offline';
      } else if (res.status === 401) {
        this.setSession(null, null);
        return res;
      }
      this.notify();
      return res;
    }

    async pushSaveNow(payload) {
      if (!this.isLoggedIn()) return { ok: false };
      this.pendingPayload = payload;
      return this.flushPendingSave();
    }

    async resetCloudSave() {
      if (!this.isLoggedIn()) return { ok: true };
      this.pendingPayload = null;
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
      return this.request('/api/sp/save', { method: 'DELETE' });
    }

    async fetchLeaderboard() {
      return this.request('/api/sp/leaderboard');
    }

    createSaveAdapter(localAdapter) {
      const auth = this;
      return {
        load: () => localAdapter.load(),
        save: (payload) => {
          const ok = localAdapter.save(payload);
          if (auth.isLoggedIn()) {
            auth.queueCloudSave(payload);
          }
          return ok;
        },
        hasSave: () => localAdapter.hasSave(),
        getSummary: () => localAdapter.getSummary(),
        reset: () => {
          localAdapter.reset();
        }
      };
    }
  }

  root.KosmoAuth = new KosmoAuth();
})(typeof window !== 'undefined' ? window : globalThis);
