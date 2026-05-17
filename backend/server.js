// ============================================================
// SERVER — INVESTMENT1 Portfolio Tracker REST API.
// Express + libSQL (Turso in prod, local SQLite in dev).
// ============================================================

import express from 'express';
import cors from 'cors';
import {
  listTransactions, getTransaction, addTransaction,
  updateTransaction, deleteTransaction,
  reseedTransactions, clearTransactions,
  getApiToken, regenerateApiToken, initDb,
  getPricesAll, upsertPrices, upsertManualPrice,
} from './db.js';
import { validateTransaction } from './validate.js';
import { portfolioSummary } from './portfolio.js';
import { fetchLivePrices } from './price-service.js';

const PORT = process.env.PORT || 3000;
const app = express();

// Allow the deployed Vercel frontend + localhost in dev
const allowedOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL, 'http://localhost:5173']
  : true;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// ---------- auth middleware ----------
async function requireToken(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = await getApiToken();
    if (header !== 'Bearer ' + token) {
      return res.status(401).json({
        error: 'ไม่ได้รับอนุญาต — Authorization header ต้องเป็น `Bearer <token>`',
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}

// ---------- token management (no auth — admin convenience) ----------
app.get('/api/auth/token', async (req, res, next) => {
  try { res.json({ ok: true, token: await getApiToken() }); } catch (e) { next(e); }
});
app.post('/api/auth/token/regenerate', async (req, res, next) => {
  try { res.json({ ok: true, token: await regenerateApiToken() }); } catch (e) { next(e); }
});

// ---------- POST /api/transaction ----------
app.post('/api/transaction', requireToken, async (req, res, next) => {
  try {
    const err = validateTransaction(req.body);
    if (err) return res.status(400).json({ error: err });
    const transaction = await addTransaction(req.body);
    res.status(201).json({ ok: true, transaction });
  } catch (e) { next(e); }
});

// ---------- GET /api/transactions ----------
app.get('/api/transactions', requireToken, async (req, res, next) => {
  try {
    let list = await listTransactions();
    if (req.query.platform) list = list.filter((t) => t.platform === req.query.platform);
    if (req.query.limit != null) {
      const limit = parseInt(req.query.limit, 10);
      if (Number.isFinite(limit) && limit >= 0) list = list.slice(0, limit);
    }
    res.json({ ok: true, count: list.length, transactions: list });
  } catch (e) { next(e); }
});

// ---------- GET /api/portfolio/summary ----------
app.get('/api/portfolio/summary', requireToken, async (req, res, next) => {
  try {
    const txns = await listTransactions();
    res.json({ ok: true, ...portfolioSummary(txns) });
  } catch (e) { next(e); }
});

// ---------- PUT /api/transaction/:id ----------
app.put('/api/transaction/:id', requireToken, async (req, res, next) => {
  try {
    const existing = await getTransaction(req.params.id);
    if (!existing) return res.status(404).json({ error: 'ไม่พบธุรกรรม' });
    const merged = { ...existing, ...req.body };
    const err = validateTransaction(merged);
    if (err) return res.status(400).json({ error: err });
    const transaction = await updateTransaction(req.params.id, merged);
    res.json({ ok: true, transaction });
  } catch (e) { next(e); }
});

// ---------- DELETE /api/transaction/:id ----------
app.delete('/api/transaction/:id', requireToken, async (req, res, next) => {
  try {
    if (!(await deleteTransaction(req.params.id))) {
      return res.status(404).json({ error: 'ไม่พบธุรกรรม' });
    }
    res.json({ ok: true, deleted: req.params.id });
  } catch (e) { next(e); }
});

// ---------- admin: reseed / clear ----------
app.post('/api/admin/reseed', requireToken, async (req, res, next) => {
  try { res.json({ ok: true, seeded: await reseedTransactions() }); } catch (e) { next(e); }
});
app.post('/api/admin/clear', requireToken, async (req, res, next) => {
  try { res.json({ ok: true, removed: await clearTransactions() }); } catch (e) { next(e); }
});

// ---------- market prices ----------

// GET /api/market/prices — return cached prices (empty {} if never refreshed)
app.get('/api/market/prices', requireToken, async (req, res, next) => {
  try {
    const prices = await getPricesAll();
    res.json({ ok: true, prices });
  } catch (e) { next(e); }
});

// POST /api/market/refresh — fetch live prices from Yahoo Finance for all holdings
app.post('/api/market/refresh', requireToken, async (req, res, next) => {
  try {
    // Build unique (ticker, asset_type) list from actual transactions
    const txns = await listTransactions();
    const seen = new Set();
    const entries = [];
    for (const t of txns) {
      const k = `${t.ticker}|${t.asset_type}`;
      if (!seen.has(k)) {
        seen.add(k);
        entries.push({ ticker: t.ticker, asset_type: t.asset_type });
      }
    }

    if (entries.length === 0) {
      return res.json({ ok: true, updated: 0, fxRate: 36.20, prices: {} });
    }

    const { rows, fxRate } = await fetchLivePrices(entries);
    if (rows.length > 0) await upsertPrices(rows);

    const prices = await getPricesAll();
    res.json({ ok: true, updated: rows.length, fxRate, prices });
  } catch (e) { next(e); }
});

// PUT /api/market/price — manual price override
app.put('/api/market/price', requireToken, async (req, res, next) => {
  try {
    const { ticker, asset_type, price_thb, fx_rate } = req.body;
    if (!ticker || !asset_type || price_thb == null || isNaN(Number(price_thb)) || Number(price_thb) <= 0) {
      return res.status(400).json({ error: 'ต้องระบุ ticker, asset_type และ price_thb (ตัวเลข > 0)' });
    }
    await upsertManualPrice({
      ticker:    String(ticker).toUpperCase(),
      asset_type,
      price_thb: Number(price_thb),
      fx_rate:   fx_rate != null ? Number(fx_rate) : null,
    });
    const prices = await getPricesAll();
    res.json({ ok: true, prices });
  } catch (e) { next(e); }
});

// ---------- fallbacks ----------
app.use((req, res) => {
  res.status(404).json({ error: `ไม่พบ endpoint: ${req.method} ${req.path}` });
});
app.use((err, req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON ไม่ถูกต้อง — ตรวจสอบรูปแบบ request body' });
  }
  console.error(err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' });
});

// ---------- startup ----------
async function main() {
  await initDb();
  const token = await getApiToken();
  app.listen(PORT, () => {
    console.log('============================================');
    console.log(`  INVESTMENT1 API · http://localhost:${PORT}`);
    console.log(`  Bearer token: ${token}`);
    console.log('============================================');
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
