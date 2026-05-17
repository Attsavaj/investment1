// ============================================================
// PORTFOLIO — pure computation over a transaction list.
// Weighted-average-cost (WAC), holdings, summary, time series.
// ============================================================

import { MARKET_PRICES, CURRENT_FX, BUCKET_META } from './market-data.js';

// THB value of a transaction's gross trade (qty × price, FX-adjusted).
export function txnTHB(t) {
  if (t.asset_type === 'US_STOCK') {
    const fx = t.fx_rate || CURRENT_FX;
    return t.quantity * t.price * fx;
  }
  return t.quantity * t.price;
}

// Current market value of one unit in THB.
// `prices` is the live price map from the API (optional — falls back to static MARKET_PRICES).
export function unitPriceTHB(asset_type, ticker, prices = null) {
  if (prices && prices[ticker] && prices[ticker].price_thb > 0) {
    return prices[ticker].price_thb;
  }
  const mkt = MARKET_PRICES[ticker];
  if (!mkt) return 0;
  if (asset_type === 'US_STOCK' && mkt.price_usd) return mkt.price_usd * CURRENT_FX;
  return mkt.price || 0;
}

export function holdingKey(t) {
  return `${t.platform}|${t.asset_type}|${t.ticker}`;
}

// Maps a transaction to a UI bucket: DIME-TH / DIME-US / DIME-GOLD / WEATHX / GOLDNOW / BITKUB.
export function platformBucket(t) {
  if (t.platform === 'DIME') {
    if (t.asset_type === 'TH_STOCK') return 'DIME-TH';
    if (t.asset_type === 'US_STOCK') return 'DIME-US';
    if (t.asset_type === 'GOLD') return 'DIME-GOLD';
  }
  return t.platform;
}

export function computeHoldings(txns, prices = null) {
  const byKey = new Map();
  txns.forEach((t) => {
    const k = holdingKey(t);
    if (!byKey.has(k)) {
      byKey.set(k, {
        key: k,
        platform: t.platform,
        asset_type: t.asset_type,
        ticker: t.ticker,
        totalBoughtQty: 0,
        totalBoughtCostTHB: 0,
        totalSoldQty: 0,
        totalSoldProceedsTHB: 0,
        realizedPL: 0,
        txns: [],
        fee: 0,
        tax: 0,
      });
    }
    const h = byKey.get(k);
    h.txns.push(t);
    const grossTHB = txnTHB(t);
    const fee = t.fee || 0;
    const tax = t.tax || 0;
    h.fee += fee;
    h.tax += tax;
    if (t.type === 'BUY') {
      h.totalBoughtQty += t.quantity;
      h.totalBoughtCostTHB += grossTHB + fee + tax;
    } else {
      h.totalSoldQty += t.quantity;
      h.totalSoldProceedsTHB += grossTHB - fee - tax;
    }
  });

  const holdings = [];
  byKey.forEach((h) => {
    h.txns.sort((a, b) => a.date.localeCompare(b.date));
    const wac = h.totalBoughtQty > 0 ? h.totalBoughtCostTHB / h.totalBoughtQty : 0;
    const currentQty = h.totalBoughtQty - h.totalSoldQty;
    h.realizedPL = h.totalSoldProceedsTHB - wac * h.totalSoldQty;
    h.wac = wac;
    h.currentQty = currentQty;
    h.currentPriceTHB = unitPriceTHB(h.asset_type, h.ticker, prices);
    h.currentValueTHB = currentQty * h.currentPriceTHB;
    h.costBasisTHB = currentQty * wac;
    h.unrealizedPL = h.currentValueTHB - h.costBasisTHB;
    h.unrealizedPLPct = h.costBasisTHB > 0 ? (h.unrealizedPL / h.costBasisTHB) * 100 : 0;
    h.totalPL = h.unrealizedPL + h.realizedPL;
    holdings.push(h);
  });
  return holdings;
}

export function portfolioSummary(txns, prices = null) {
  const holdings = computeHoldings(txns, prices);
  const active = holdings.filter((h) => h.currentQty > 1e-7);
  const totalValue = active.reduce((s, h) => s + h.currentValueTHB, 0);
  const totalCost = active.reduce((s, h) => s + h.costBasisTHB, 0);
  const unrealized = totalValue - totalCost;
  const realized = holdings.reduce((s, h) => s + h.realizedPL, 0);
  const totalFee = holdings.reduce((s, h) => s + h.fee, 0);
  const totalTax = holdings.reduce((s, h) => s + h.tax, 0);

  const byBucket = {};
  active.forEach((h) => {
    const b = platformBucket(h);
    if (!byBucket[b]) byBucket[b] = { bucket: b, value: 0, cost: 0, holdings: [], ...BUCKET_META[b] };
    byBucket[b].value += h.currentValueTHB;
    byBucket[b].cost += h.costBasisTHB;
    byBucket[b].holdings.push(h);
  });
  Object.values(byBucket).forEach((b) => {
    b.pl = b.value - b.cost;
    b.plPct = b.cost > 0 ? (b.pl / b.cost) * 100 : 0;
    b.weight = totalValue > 0 ? b.value / totalValue : 0;
  });

  return {
    totalValue,
    totalCost,
    unrealized,
    unrealizedPct: totalCost > 0 ? (unrealized / totalCost) * 100 : 0,
    realized,
    totalPL: unrealized + realized,
    totalFee,
    totalTax,
    buckets: Object.values(byBucket).sort((a, b) => b.value - a.value),
    holdings,
    activeHoldings: active.sort((a, b) => b.currentValueTHB - a.currentValueTHB),
    txnCount: txns.length,
  };
}

// Replays transactions day-by-day to build a portfolio value time series.
// Uses current market prices with light sine-wave noise for a realistic shape.
export function portfolioTimeSeries(txns, days = 180, prices = null) {
  const sorted = [...txns].sort((a, b) => a.date.localeCompare(b.date));
  const today = new Date();
  const start = new Date();
  start.setDate(today.getDate() - days);
  const points = [];
  const qty = new Map();
  const wacCost = new Map();

  let txnIdx = 0;
  for (let d = 0; d <= days; d++) {
    const date = new Date(start);
    date.setDate(start.getDate() + d);
    const dateStr = date.toISOString().slice(0, 10);

    while (txnIdx < sorted.length && sorted[txnIdx].date <= dateStr) {
      const t = sorted[txnIdx++];
      const k = holdingKey(t);
      if (!qty.has(k)) qty.set(k, 0);
      if (!wacCost.has(k)) wacCost.set(k, { boughtQty: 0, boughtCost: 0 });
      if (t.type === 'BUY') {
        qty.set(k, qty.get(k) + t.quantity);
        const w = wacCost.get(k);
        w.boughtQty += t.quantity;
        w.boughtCost += txnTHB(t) + (t.fee || 0) + (t.tax || 0);
      } else {
        qty.set(k, qty.get(k) - t.quantity);
      }
    }

    let totalValue = 0;
    let totalCost = 0;
    const noise = 1 + Math.sin(d / 8) * 0.025 + Math.sin(d / 21) * 0.018 - ((days - d) / days) * 0.04;
    qty.forEach((q, k) => {
      if (q <= 0) return;
      const [, asset_type, ticker] = k.split('|');
      const px = unitPriceTHB(asset_type, ticker, prices) * noise;
      totalValue += q * px;
      const w = wacCost.get(k);
      const wac = w.boughtQty > 0 ? w.boughtCost / w.boughtQty : 0;
      totalCost += q * wac;
    });
    points.push({ date: dateStr, value: totalValue, cost: totalCost });
  }
  return points;
}

// Simulated per-holding sparkline series.
export function sparklineSeries(asset_type, ticker, days = 30, prices = null) {
  const base = unitPriceTHB(asset_type, ticker, prices);
  if (!base) return [];
  const out = [];
  let v = base * 0.94;
  for (let i = 0; i < days; i++) {
    const drift = (base - v) * 0.05;
    const noise = (Math.sin(i * 1.3) + Math.cos(i * 0.7)) * base * 0.012;
    v = v + drift + noise;
    out.push(v);
  }
  out[out.length - 1] = base;
  return out;
}

// ---------- CSV export ----------
export function toCSV(txns) {
  const headers = ['id', 'date', 'platform', 'asset_type', 'ticker', 'type', 'quantity', 'price', 'fx_rate', 'price_thb', 'fee', 'tax', 'total_thb'];
  const lines = [headers.join(',')];
  txns.forEach((t) => {
    const fx = t.fx_rate || (t.asset_type === 'US_STOCK' ? CURRENT_FX : '');
    const priceTHB = t.asset_type === 'US_STOCK' ? t.price * (t.fx_rate || CURRENT_FX) : t.price;
    const totalTHB = txnTHB(t);
    lines.push([
      t.id, t.date, t.platform, t.asset_type, t.ticker, t.type,
      t.quantity, t.price, fx, priceTHB.toFixed(2),
      t.fee || 0, t.tax || 0, totalTHB.toFixed(2),
    ].join(','));
  });
  return lines.join('\n');
}

export function downloadCSV(txns) {
  const blob = new Blob([toCSV(txns)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `investment1-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
