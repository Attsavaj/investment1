// ============================================================
// API CLIENT — talks to the Express backend.
// Dev: proxied at /api via Vite.  Prod: VITE_API_URL env var.
// ============================================================

const BASE = import.meta.env.VITE_API_URL ?? '';

// Low-level fetch. Returns { status, body } and never throws on
// HTTP errors — used by the API Docs "Try it now" panel so error
// responses can be displayed verbatim.
export async function rawRequest(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body != null) headers['Content-Type'] = 'application/json';
  let status = 0;
  let parsed = null;
  try {
    const res = await fetch(BASE + path, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
    });
    status = res.status;
    const text = await res.text();
    parsed = text ? JSON.parse(text) : null;
  } catch (e) {
    return { status: 0, body: { error: 'เชื่อมต่อ API ไม่ได้ — ตรวจสอบว่า backend ทำงานอยู่ (' + e.message + ')' } };
  }
  return { status, body: parsed };
}

// Higher-level helper: throws an Error (with the backend's Thai
// message) on non-2xx, otherwise returns the parsed body.
async function request(method, path, body, token) {
  const { status, body: data } = await rawRequest(method, path, body, token);
  if (status < 200 || status >= 300) {
    throw new Error((data && data.error) || `คำขอล้มเหลว (HTTP ${status})`);
  }
  return data;
}

export const api = {
  rawRequest,

  async getToken() {
    const d = await request('GET', '/api/auth/token');
    return d.token;
  },
  async regenerateToken() {
    const d = await request('POST', '/api/auth/token/regenerate');
    return d.token;
  },

  async listTransactions(token) {
    const d = await request('GET', '/api/transactions', null, token);
    return d.transactions;
  },
  async addTransaction(payload, token) {
    const d = await request('POST', '/api/transaction', payload, token);
    return d.transaction;
  },
  async updateTransaction(id, patch, token) {
    const d = await request('PUT', '/api/transaction/' + id, patch, token);
    return d.transaction;
  },
  async deleteTransaction(id, token) {
    return request('DELETE', '/api/transaction/' + id, null, token);
  },

  async reseed(token) {
    return request('POST', '/api/admin/reseed', {}, token);
  },
  async clearAll(token) {
    return request('POST', '/api/admin/clear', {}, token);
  },

  // Market prices
  async getPrices(token) {
    const d = await request('GET', '/api/market/prices', null, token);
    return d.prices; // { [ticker]: { price_thb, price_usd, fx_rate, source, change24h, updated_at, asset_type } }
  },
  async refreshPrices(token) {
    const d = await request('POST', '/api/market/refresh', {}, token);
    return d; // { ok, updated, fxRate, prices }
  },
  async setManualPrice(ticker, asset_type, price_thb, token) {
    const d = await request('PUT', '/api/market/price', { ticker, asset_type, price_thb }, token);
    return d.prices;
  },
};
