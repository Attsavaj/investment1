// ============================================================
// PORTFOLIO — weighted-average-cost (WAC) computation used by
// the GET /api/portfolio/summary endpoint.
// ============================================================

import { MARKET_PRICES, CURRENT_FX } from './market-data.js';

function txnTHB(t) {
  if (t.asset_type === 'US_STOCK') {
    const fx = t.fx_rate || CURRENT_FX;
    return t.quantity * t.price * fx;
  }
  return t.quantity * t.price;
}

function unitPriceTHB(asset_type, ticker) {
  const mkt = MARKET_PRICES[ticker];
  if (!mkt) return 0;
  if (asset_type === 'US_STOCK' && mkt.price_usd) return mkt.price_usd * CURRENT_FX;
  return mkt.price || 0;
}

function platformBucket(t) {
  if (t.platform === 'DIME') {
    if (t.asset_type === 'TH_STOCK') return 'DIME-TH';
    if (t.asset_type === 'US_STOCK') return 'DIME-US';
    if (t.asset_type === 'GOLD') return 'DIME-GOLD';
  }
  return t.platform;
}

const BUCKET_LABEL = {
  'DIME-TH': 'DIME · หุ้นไทย',
  'DIME-US': 'DIME · หุ้นเมกา',
  'DIME-GOLD': 'DIME · ทอง',
  WEATHX: 'WEATHX · ETF/กองทุน',
  GOLDNOW: 'GOLDNOW · ทองคำ',
  BITKUB: 'BITKUB · Crypto',
};

function computeHoldings(txns) {
  const byKey = new Map();
  txns.forEach((t) => {
    const k = `${t.platform}|${t.asset_type}|${t.ticker}`;
    if (!byKey.has(k)) {
      byKey.set(k, {
        platform: t.platform, asset_type: t.asset_type, ticker: t.ticker,
        totalBoughtQty: 0, totalBoughtCostTHB: 0,
        totalSoldQty: 0, totalSoldProceedsTHB: 0,
        fee: 0, tax: 0,
      });
    }
    const h = byKey.get(k);
    const gross = txnTHB(t);
    const fee = t.fee || 0;
    const tax = t.tax || 0;
    h.fee += fee;
    h.tax += tax;
    if (t.type === 'BUY') {
      h.totalBoughtQty += t.quantity;
      h.totalBoughtCostTHB += gross + fee + tax;
    } else {
      h.totalSoldQty += t.quantity;
      h.totalSoldProceedsTHB += gross - fee - tax;
    }
  });

  const holdings = [];
  byKey.forEach((h) => {
    const wac = h.totalBoughtQty > 0 ? h.totalBoughtCostTHB / h.totalBoughtQty : 0;
    const currentQty = h.totalBoughtQty - h.totalSoldQty;
    h.wac = wac;
    h.currentQty = currentQty;
    h.realizedPL = h.totalSoldProceedsTHB - wac * h.totalSoldQty;
    h.currentPriceTHB = unitPriceTHB(h.asset_type, h.ticker);
    h.currentValueTHB = currentQty * h.currentPriceTHB;
    h.costBasisTHB = currentQty * wac;
    h.unrealizedPL = h.currentValueTHB - h.costBasisTHB;
    holdings.push(h);
  });
  return holdings;
}

export function portfolioSummary(txns) {
  const holdings = computeHoldings(txns);
  const active = holdings.filter((h) => h.currentQty > 1e-7);
  const totalValue = active.reduce((s, h) => s + h.currentValueTHB, 0);
  const totalCost = active.reduce((s, h) => s + h.costBasisTHB, 0);
  const unrealized = totalValue - totalCost;
  const realized = holdings.reduce((s, h) => s + h.realizedPL, 0);

  const byBucket = {};
  active.forEach((h) => {
    const b = platformBucket(h);
    if (!byBucket[b]) byBucket[b] = { bucket: b, label: BUCKET_LABEL[b] || b, value: 0, cost: 0 };
    byBucket[b].value += h.currentValueTHB;
    byBucket[b].cost += h.costBasisTHB;
  });

  const buckets = Object.values(byBucket)
    .map((b) => ({
      bucket: b.bucket,
      label: b.label,
      value_thb: round(b.value),
      weight_pct: round(totalValue > 0 ? (b.value / totalValue) * 100 : 0),
      pl_thb: round(b.value - b.cost),
      pl_pct: round(b.cost > 0 ? ((b.value - b.cost) / b.cost) * 100 : 0),
    }))
    .sort((a, b) => b.value_thb - a.value_thb);

  return {
    total_value_thb: round(totalValue),
    total_cost_thb: round(totalCost),
    unrealized_pl_thb: round(unrealized),
    unrealized_pl_pct: round(totalCost > 0 ? (unrealized / totalCost) * 100 : 0),
    realized_pl_thb: round(realized),
    total_pl_thb: round(unrealized + realized),
    buckets,
  };
}

function round(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
