// ============================================================
// DB — SQLite persistence via @libsql/client.
// Local dev : file:./data/investment1.db  (no env vars needed)
// Production: set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN
// ============================================================

import { createClient } from '@libsql/client';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedTransactions } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');

// Ensure data dir exists for local SQLite file
if (!process.env.TURSO_DATABASE_URL) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? `file:${path.join(dataDir, 'investment1.db').replace(/\\/g, '/')}`,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// ---------- schema ----------
async function initSchema() {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS transactions (
      id         TEXT PRIMARY KEY,
      platform   TEXT NOT NULL,
      asset_type TEXT NOT NULL,
      ticker     TEXT NOT NULL,
      quantity   REAL NOT NULL,
      price      REAL NOT NULL,
      fx_rate    REAL,
      fee        REAL NOT NULL DEFAULT 0,
      tax        REAL NOT NULL DEFAULT 0,
      date       TEXT NOT NULL,
      type       TEXT NOT NULL,
      unit       TEXT
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS price_cache (
      ticker      TEXT NOT NULL,
      asset_type  TEXT NOT NULL,
      price_thb   REAL NOT NULL,
      price_usd   REAL,
      fx_rate     REAL,
      source      TEXT NOT NULL DEFAULT 'manual',
      change24h   REAL,
      updated_at  TEXT NOT NULL,
      PRIMARY KEY (ticker, asset_type)
    )
  `);
}

function uid() {
  return 't_' + crypto.randomBytes(5).toString('hex');
}

function rowToTxn(r) {
  if (!r) return null;
  const t = {
    id: r.id, platform: r.platform, asset_type: r.asset_type, ticker: r.ticker,
    quantity: Number(r.quantity), price: Number(r.price),
    fee: Number(r.fee), tax: Number(r.tax),
    date: r.date, type: r.type,
  };
  if (r.fx_rate != null) t.fx_rate = Number(r.fx_rate);
  if (r.unit != null) t.unit = r.unit;
  return t;
}

function normalize(p, id) {
  return {
    id,
    platform: p.platform,
    asset_type: p.asset_type,
    ticker: String(p.ticker).toUpperCase(),
    quantity: Number(p.quantity),
    price: Number(p.price),
    fx_rate: p.fx_rate != null ? Number(p.fx_rate) : null,
    fee: p.fee != null ? Number(p.fee) : 0,
    tax: p.tax != null ? Number(p.tax) : 0,
    date: p.date,
    type: p.type,
    unit: p.unit != null ? p.unit : null,
  };
}

// ---------- transactions ----------
export async function listTransactions() {
  const r = await client.execute('SELECT * FROM transactions ORDER BY date DESC, id DESC');
  return r.rows.map(rowToTxn);
}

export async function getTransaction(id) {
  const r = await client.execute({ sql: 'SELECT * FROM transactions WHERE id = ?', args: [id] });
  return r.rows[0] ? rowToTxn(r.rows[0]) : null;
}

export async function addTransaction(payload) {
  const row = normalize(payload, uid());
  await client.execute({
    sql: `INSERT INTO transactions
            (id, platform, asset_type, ticker, quantity, price, fx_rate, fee, tax, date, type, unit)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [row.id, row.platform, row.asset_type, row.ticker,
           row.quantity, row.price, row.fx_rate, row.fee, row.tax,
           row.date, row.type, row.unit],
  });
  return getTransaction(row.id);
}

export async function updateTransaction(id, payload) {
  const row = normalize(payload, id);
  await client.execute({
    sql: `UPDATE transactions SET
            platform=?, asset_type=?, ticker=?,
            quantity=?, price=?, fx_rate=?,
            fee=?, tax=?, date=?, type=?, unit=?
          WHERE id=?`,
    args: [row.platform, row.asset_type, row.ticker,
           row.quantity, row.price, row.fx_rate,
           row.fee, row.tax, row.date, row.type, row.unit, id],
  });
  return getTransaction(id);
}

export async function deleteTransaction(id) {
  const r = await client.execute({ sql: 'DELETE FROM transactions WHERE id = ?', args: [id] });
  return r.rowsAffected > 0;
}

export async function reseedTransactions() {
  const seed = seedTransactions();
  const stmts = [{ sql: 'DELETE FROM transactions', args: [] }];
  seed.forEach((s) => {
    const row = normalize(s, uid());
    stmts.push({
      sql: `INSERT INTO transactions
              (id, platform, asset_type, ticker, quantity, price, fx_rate, fee, tax, date, type, unit)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [row.id, row.platform, row.asset_type, row.ticker,
             row.quantity, row.price, row.fx_rate, row.fee, row.tax,
             row.date, row.type, row.unit],
    });
  });
  await client.batch(stmts, 'write');
  return seed.length;
}

export async function clearTransactions() {
  const r = await client.execute('DELETE FROM transactions');
  return r.rowsAffected;
}

// ---------- settings / API token ----------
async function getSetting(key) {
  const r = await client.execute({ sql: 'SELECT value FROM settings WHERE key = ?', args: [key] });
  return r.rows[0] ? String(r.rows[0].value) : null;
}

async function setSetting(key, value) {
  await client.execute({
    sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    args: [key, value],
  });
}

function generateToken() {
  return 'oc_' + crypto.randomBytes(18).toString('hex');
}

export async function getApiToken() {
  let t = await getSetting('api_token');
  if (!t) {
    t = generateToken();
    await setSetting('api_token', t);
  }
  return t;
}

export async function regenerateApiToken() {
  const t = generateToken();
  await setSetting('api_token', t);
  return t;
}

// ---------- price cache ----------
export async function getPricesAll() {
  const r = await client.execute('SELECT * FROM price_cache');
  const map = {};
  for (const row of r.rows) {
    map[String(row.ticker)] = {
      asset_type: row.asset_type,
      price_thb:  Number(row.price_thb),
      price_usd:  row.price_usd  != null ? Number(row.price_usd)  : null,
      fx_rate:    row.fx_rate    != null ? Number(row.fx_rate)    : null,
      source:     row.source,
      change24h:  row.change24h  != null ? Number(row.change24h)  : null,
      updated_at: row.updated_at,
    };
  }
  return map;
}

export async function upsertPrices(rows) {
  if (!rows.length) return;
  const stmts = rows.map((r) => ({
    sql: `INSERT INTO price_cache
            (ticker, asset_type, price_thb, price_usd, fx_rate, source, change24h, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(ticker, asset_type) DO UPDATE SET
            price_thb  = excluded.price_thb,
            price_usd  = excluded.price_usd,
            fx_rate    = excluded.fx_rate,
            source     = excluded.source,
            change24h  = excluded.change24h,
            updated_at = excluded.updated_at`,
    args: [r.ticker, r.asset_type, r.price_thb,
           r.price_usd ?? null, r.fx_rate ?? null,
           r.source, r.change24h ?? null, r.updated_at],
  }));
  await client.batch(stmts, 'write');
}

export async function upsertManualPrice({ ticker, asset_type, price_thb, fx_rate }) {
  const now = new Date().toISOString();
  await client.execute({
    sql: `INSERT INTO price_cache
            (ticker, asset_type, price_thb, price_usd, fx_rate, source, change24h, updated_at)
          VALUES (?, ?, ?, NULL, ?, 'manual', NULL, ?)
          ON CONFLICT(ticker, asset_type) DO UPDATE SET
            price_thb  = excluded.price_thb,
            fx_rate    = excluded.fx_rate,
            source     = 'manual',
            updated_at = excluded.updated_at`,
    args: [ticker, asset_type, price_thb, fx_rate ?? null, now],
  });
}

// ---------- first-run init (called by server.js before listen) ----------
export async function initDb() {
  await initSchema();
  const r = await client.execute('SELECT COUNT(*) AS n FROM transactions');
  if (Number(r.rows[0].n) === 0) await reseedTransactions();
  await getApiToken();
}

export default client;
