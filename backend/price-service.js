// ============================================================
// PRICE SERVICE — fetches live prices from Yahoo Finance.
// Falls back to static MARKET_PRICES for any ticker not found.
// ============================================================

import YahooFinance from 'yahoo-finance2';
import { MARKET_PRICES, CURRENT_FX } from './market-data.js';

// Instantiate once; suppress the one-time survey notice
const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

// ── Ticker mapping ──────────────────────────────────────────
// Maps our app's (asset_type, ticker) to a Yahoo Finance symbol.
// Returns null for tickers that have no Yahoo Finance listing.
function toYahooSymbol(asset_type, ticker) {
  if (asset_type === 'TH_STOCK' || asset_type === 'ETF') {
    return ticker + '.BK';
  }
  if (asset_type === 'US_STOCK') {
    return ticker; // NYSE / NASDAQ — direct symbol
  }
  if (asset_type === 'CRYPTO') {
    // KUB only trades on Bitkub Thailand — not on Yahoo Finance
    if (ticker === 'KUB') return null;
    // USDT handled separately (stablecoin = FX rate)
    if (ticker === 'USDT') return null;
    return ticker + '-USD';
  }
  if (asset_type === 'GOLD') {
    // GC=F = COMEX Gold Futures (USD per troy oz)
    // Both DIME-GOLD-G and GOLDNOW-G map to this
    return 'GC=F';
  }
  return null;
}

// ── FX rate ────────────────────────────────────────────────
async function fetchFxRate() {
  try {
    const q = await yahooFinance.quote('THB=X', {}, { validateResult: false });
    if (q?.regularMarketPrice && q.regularMarketPrice > 20) {
      return q.regularMarketPrice;
    }
  } catch {
    // ignore — use fallback
  }
  return CURRENT_FX;
}

// ── Quote → price row ──────────────────────────────────────
function quoteToPrice(asset_type, ticker, quote, fxRate) {
  if (!quote || quote.regularMarketPrice == null) return null;
  const mktPrice   = quote.regularMarketPrice;
  const change24h  = quote.regularMarketChangePercent ?? null;

  if (asset_type === 'TH_STOCK' || asset_type === 'ETF') {
    return { price_thb: mktPrice, price_usd: null, fx_rate: null, change24h };
  }
  if (asset_type === 'US_STOCK') {
    return { price_thb: mktPrice * fxRate, price_usd: mktPrice, fx_rate: fxRate, change24h };
  }
  if (asset_type === 'CRYPTO') {
    return { price_thb: mktPrice * fxRate, price_usd: mktPrice, fx_rate: fxRate, change24h };
  }
  if (asset_type === 'GOLD') {
    // GC=F is USD per troy oz
    // 1 troy oz = 31.1035 g, Thai gold is 96.5% purity
    const pricePerGram = (mktPrice / 31.1035) * fxRate * 0.965;
    return { price_thb: pricePerGram, price_usd: mktPrice / 31.1035, fx_rate: fxRate, change24h };
  }
  return null;
}

// ── Main export ────────────────────────────────────────────
/**
 * Fetch live prices for an array of { ticker, asset_type } entries.
 * Returns { rows: [...], fxRate } where rows are ready to upsert into price_cache.
 * Never throws — failures are logged and result in missing rows (static fallback used by frontend).
 */
export async function fetchLivePrices(entries) {
  const fxRate = await fetchFxRate();
  const now    = new Date().toISOString();
  const results = [];

  // Handle stablecoins / tokens without Yahoo listings directly
  for (const { ticker, asset_type } of entries) {
    if (asset_type === 'CRYPTO' && ticker === 'USDT') {
      results.push({
        ticker, asset_type,
        price_thb:  fxRate,
        price_usd:  1,
        fx_rate:    fxRate,
        source:     'yahoo',
        change24h:  0,
        updated_at: now,
      });
    }
  }

  // Group remaining entries by Yahoo symbol (many tickers can share one symbol, e.g. gold)
  const symbolMap = new Map(); // yahooSymbol → [{ ticker, asset_type }]
  for (const { ticker, asset_type } of entries) {
    if (asset_type === 'CRYPTO' && (ticker === 'USDT' || ticker === 'KUB')) continue;
    const sym = toYahooSymbol(asset_type, ticker);
    if (!sym) continue;
    if (!symbolMap.has(sym)) symbolMap.set(sym, []);
    symbolMap.get(sym).push({ ticker, asset_type });
  }

  if (symbolMap.size === 0) return { rows: results, fxRate };

  // Fetch all symbols concurrently, handle individual failures gracefully
  const quoteEntries = await Promise.all(
    [...symbolMap.keys()].map(async (sym) => {
      try {
        const q = await yahooFinance.quote(sym, {}, { validateResult: false });
        return [sym, q];
      } catch (err) {
        console.warn(`[price-service] Yahoo Finance failed for ${sym}: ${err.message}`);
        return [sym, null];
      }
    }),
  );
  const quotes = Object.fromEntries(quoteEntries);

  // Convert quotes to price rows
  for (const [sym, holders] of symbolMap.entries()) {
    const q = quotes[sym];
    for (const { ticker, asset_type } of holders) {
      const p = quoteToPrice(asset_type, ticker, q, fxRate);
      if (!p) {
        console.warn(`[price-service] No usable price for ${ticker} (${sym})`);
        continue;
      }
      results.push({ ticker, asset_type, ...p, source: 'yahoo', updated_at: now });
    }
  }

  return { rows: results, fxRate };
}
