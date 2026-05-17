// ============================================================
// STORE — localStorage CRUD + computed views + mock API
// Exposes: window.store
// ============================================================

(function () {
  const KEY = 'investment1.txns.v1';
  const TOKEN_KEY = 'investment1.api_token';
  const THEME_KEY = 'investment1.theme';

  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        // seed
        save(window.SEED_TRANSACTIONS);
        return [...window.SEED_TRANSACTIONS];
      }
      return JSON.parse(raw);
    } catch (e) {
      console.warn('load fail', e);
      return [...window.SEED_TRANSACTIONS];
    }
  }
  function save(txns) {
    localStorage.setItem(KEY, JSON.stringify(txns));
  }
  function notify() { listeners.forEach(fn => fn()); }

  // ---------- helpers ----------
  function uid() { return 't_' + Math.random().toString(36).slice(2, 10); }

  // Convert any transaction to THB total (signed: BUY positive cost, SELL negative cost / proceeds tracked separately)
  function txnTHB(t) {
    if (t.asset_type === 'US_STOCK') {
      const fx = t.fx_rate || window.CURRENT_FX;
      return t.quantity * t.price * fx;
    }
    return t.quantity * t.price;
  }

  // current market value of one unit in THB
  function unitPriceTHB(asset_type, ticker) {
    const mkt = window.MARKET_PRICES[ticker];
    if (!mkt) return 0;
    if (asset_type === 'US_STOCK' && mkt.price_usd) {
      return mkt.price_usd * window.CURRENT_FX;
    }
    return mkt.price || 0;
  }

  // group key: platform + asset_type + ticker forms a "holding"
  function holdingKey(t) { return `${t.platform}|${t.asset_type}|${t.ticker}`; }

  function computeHoldings(txns) {
    const byKey = new Map();
    txns.forEach(t => {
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
          fee: 0, tax: 0,
        });
      }
      const h = byKey.get(k);
      h.txns.push(t);
      const grossTHB = txnTHB(t);
      const fee = t.fee || 0;
      const tax = t.tax || 0;
      h.fee += fee; h.tax += tax;
      if (t.type === 'BUY') {
        h.totalBoughtQty += t.quantity;
        h.totalBoughtCostTHB += grossTHB + fee + tax;
      } else {
        h.totalSoldQty += t.quantity;
        h.totalSoldProceedsTHB += grossTHB - fee - tax;
      }
    });

    const holdings = [];
    byKey.forEach(h => {
      h.txns.sort((a, b) => a.date.localeCompare(b.date));
      const wac = h.totalBoughtQty > 0 ? h.totalBoughtCostTHB / h.totalBoughtQty : 0;
      const currentQty = h.totalBoughtQty - h.totalSoldQty;
      // realized P/L = soldProceeds - wac * soldQty
      h.realizedPL = h.totalSoldProceedsTHB - wac * h.totalSoldQty;
      h.wac = wac;
      h.currentQty = currentQty;
      h.currentPriceTHB = unitPriceTHB(h.asset_type, h.ticker);
      h.currentValueTHB = currentQty * h.currentPriceTHB;
      h.costBasisTHB = currentQty * wac;
      h.unrealizedPL = h.currentValueTHB - h.costBasisTHB;
      h.unrealizedPLPct = h.costBasisTHB > 0 ? (h.unrealizedPL / h.costBasisTHB) * 100 : 0;
      h.totalPL = h.unrealizedPL + h.realizedPL;
      holdings.push(h);
    });
    return holdings;
  }

  function platformBucket(t) {
    // returns "DIME-TH", "DIME-US", "DIME-GOLD", "WEATHX", "GOLDNOW", "BITKUB"
    if (t.platform === 'DIME') {
      if (t.asset_type === 'TH_STOCK') return 'DIME-TH';
      if (t.asset_type === 'US_STOCK') return 'DIME-US';
      if (t.asset_type === 'GOLD') return 'DIME-GOLD';
    }
    return t.platform;
  }

  const BUCKET_META = {
    'DIME-TH':   { label: 'DIME · หุ้นไทย',     cls: 'dime-th',   color: 'var(--p-dime-th)' },
    'DIME-US':   { label: 'DIME · หุ้นเมกา',    cls: 'dime-us',   color: 'var(--p-dime-us)' },
    'DIME-GOLD': { label: 'DIME · ทอง',         cls: 'dime-gold', color: 'var(--p-dime-gold)' },
    'WEATHX':    { label: 'WEATHX · ETF/กองทุน', cls: 'weathx',    color: 'var(--p-weathx)' },
    'GOLDNOW':   { label: 'GOLDNOW · ทองคำ',    cls: 'goldnow',   color: 'var(--p-goldnow)' },
    'BITKUB':    { label: 'BITKUB · Crypto',    cls: 'bitkub',    color: 'var(--p-bitkub)' },
  };

  // ---------- API ----------
  let _txns = load();

  function getAll() { return [..._txns].sort((a, b) => b.date.localeCompare(a.date)); }
  function getById(id) { return _txns.find(t => t.id === id); }

  function add(payload) {
    const err = validate(payload);
    if (err) throw new Error(err);
    const t = { id: uid(), ...payload };
    _txns.push(t);
    save(_txns); notify();
    return t;
  }
  function update(id, patch) {
    const i = _txns.findIndex(t => t.id === id);
    if (i < 0) throw new Error('ไม่พบธุรกรรม');
    const merged = { ..._txns[i], ...patch };
    const err = validate(merged);
    if (err) throw new Error(err);
    _txns[i] = merged;
    save(_txns); notify();
    return _txns[i];
  }
  function remove(id) {
    const before = _txns.length;
    _txns = _txns.filter(t => t.id !== id);
    if (_txns.length === before) throw new Error('ไม่พบธุรกรรม');
    save(_txns); notify();
    return { ok: true };
  }
  function reseed() {
    _txns = JSON.parse(JSON.stringify(window.SEED_TRANSACTIONS));
    save(_txns); notify();
  }
  function clearAll() {
    _txns = [];
    save(_txns); notify();
  }

  function validate(t) {
    if (!t.platform) return 'ต้องระบุแพลตฟอร์ม (platform)';
    if (!t.asset_type) return 'ต้องระบุประเภทสินทรัพย์ (asset_type)';
    if (!t.ticker) return 'ต้องระบุชื่อสินทรัพย์ (ticker)';
    if (typeof t.quantity !== 'number' || t.quantity <= 0) return 'จำนวน (quantity) ต้องเป็นตัวเลขมากกว่า 0';
    if (typeof t.price !== 'number' || t.price < 0) return 'ราคา (price) ต้องเป็นตัวเลข ≥ 0';
    if (t.asset_type === 'US_STOCK' && (!t.fx_rate || t.fx_rate <= 0)) return 'หุ้นเมกา: ต้องระบุอัตราแลกเปลี่ยน (fx_rate)';
    if (!t.date || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return 'รูปแบบวันที่ผิด (ต้องเป็น YYYY-MM-DD)';
    if (!['BUY', 'SELL'].includes(t.type)) return 'ประเภทธุรกรรมต้องเป็น BUY หรือ SELL';
    return null;
  }

  function portfolioSummary() {
    const holdings = computeHoldings(_txns);
    const active = holdings.filter(h => h.currentQty > 0.0000001);
    const totalValue = active.reduce((s, h) => s + h.currentValueTHB, 0);
    const totalCost = active.reduce((s, h) => s + h.costBasisTHB, 0);
    const unrealized = totalValue - totalCost;
    const realized = holdings.reduce((s, h) => s + h.realizedPL, 0);
    const totalFee = holdings.reduce((s, h) => s + h.fee, 0);
    const totalTax = holdings.reduce((s, h) => s + h.tax, 0);

    const byBucket = {};
    active.forEach(h => {
      const b = platformBucket(h);
      if (!byBucket[b]) byBucket[b] = { bucket: b, value: 0, cost: 0, holdings: [], ...BUCKET_META[b] };
      byBucket[b].value += h.currentValueTHB;
      byBucket[b].cost += h.costBasisTHB;
      byBucket[b].holdings.push(h);
    });
    Object.values(byBucket).forEach(b => {
      b.pl = b.value - b.cost;
      b.plPct = b.cost > 0 ? (b.pl / b.cost) * 100 : 0;
      b.weight = totalValue > 0 ? b.value / totalValue : 0;
    });

    return {
      totalValue, totalCost,
      unrealized, unrealizedPct: totalCost > 0 ? (unrealized / totalCost) * 100 : 0,
      realized,
      totalPL: unrealized + realized,
      totalFee, totalTax,
      buckets: Object.values(byBucket).sort((a, b) => b.value - a.value),
      holdings,
      activeHoldings: active.sort((a, b) => b.currentValueTHB - a.currentValueTHB),
      txnCount: _txns.length,
    };
  }

  // Build historic portfolio value time series by replaying transactions
  function portfolioTimeSeries(days = 180) {
    const sorted = [..._txns].sort((a, b) => a.date.localeCompare(b.date));
    const today = new Date();
    const start = new Date(); start.setDate(today.getDate() - days);
    const points = [];
    // running quantities per holding
    const qty = new Map();
    const wacCost = new Map();  // total bought cost / total bought qty per key for WAC

    let txnIdx = 0;
    for (let d = 0; d <= days; d++) {
      const date = new Date(start); date.setDate(start.getDate() + d);
      const dateStr = date.toISOString().slice(0, 10);

      // apply all txns up to dateStr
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

      // Value at this date — for simplicity, use current market prices
      // (real app would use historical prices). We add some sine-wave noise to feel realistic.
      let totalValue = 0;
      let totalCost = 0;
      const noise = 1 + Math.sin(d / 8) * 0.025 + Math.sin(d / 21) * 0.018 - (days - d) / days * 0.04;
      qty.forEach((q, k) => {
        if (q <= 0) return;
        const [, asset_type, ticker] = k.split('|');
        const px = unitPriceTHB(asset_type, ticker) * noise;
        totalValue += q * px;
        const w = wacCost.get(k);
        const wac = w.boughtQty > 0 ? w.boughtCost / w.boughtQty : 0;
        totalCost += q * wac;
      });
      points.push({ date: dateStr, value: totalValue, cost: totalCost });
    }
    return points;
  }

  // Per-holding sparkline series (simulated)
  function sparklineSeries(asset_type, ticker, days = 30) {
    const base = unitPriceTHB(asset_type, ticker);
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

  // CSV export
  function toCSV() {
    const headers = ['id', 'date', 'platform', 'asset_type', 'ticker', 'type', 'quantity', 'price', 'fx_rate', 'price_thb', 'fee', 'tax', 'total_thb'];
    const lines = [headers.join(',')];
    getAll().forEach(t => {
      const fx = t.fx_rate || (t.asset_type === 'US_STOCK' ? window.CURRENT_FX : '');
      const priceTHB = t.asset_type === 'US_STOCK' ? t.price * (t.fx_rate || window.CURRENT_FX) : t.price;
      const totalTHB = txnTHB(t);
      lines.push([
        t.id, t.date, t.platform, t.asset_type, t.ticker, t.type,
        t.quantity, t.price, fx, priceTHB.toFixed(2),
        t.fee || 0, t.tax || 0, totalTHB.toFixed(2),
      ].join(','));
    });
    return lines.join('\n');
  }

  function downloadCSV() {
    const blob = new Blob([toCSV()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `investment1-transactions-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Mock REST API simulator ----------
  // Returns { status, body } as if returning from server
  function getToken() {
    let t = localStorage.getItem(TOKEN_KEY);
    if (!t) {
      t = 'oc_' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
      localStorage.setItem(TOKEN_KEY, t);
    }
    return t;
  }
  function regenerateToken() {
    localStorage.removeItem(TOKEN_KEY);
    return getToken();
  }

  function mockApi(method, path, body, headers) {
    headers = headers || {};
    const auth = headers.Authorization || headers.authorization;
    const expected = 'Bearer ' + getToken();
    if (auth !== expected) {
      return { status: 401, body: { error: 'ไม่ได้รับอนุญาต — Authorization header ต้องเป็น `Bearer <token>`' } };
    }
    try {
      if (method === 'POST' && path === '/api/transaction') {
        const t = add(body);
        return { status: 201, body: { ok: true, transaction: t } };
      }
      if (method === 'GET' && path.startsWith('/api/transactions')) {
        const u = new URL('http://x' + path);
        const platform = u.searchParams.get('platform');
        const limit = parseInt(u.searchParams.get('limit') || '50', 10);
        let list = getAll();
        if (platform) list = list.filter(t => t.platform === platform);
        return { status: 200, body: { ok: true, count: list.length, transactions: list.slice(0, limit) } };
      }
      if (method === 'GET' && path === '/api/portfolio/summary') {
        const s = portfolioSummary();
        return {
          status: 200,
          body: {
            ok: true,
            total_value_thb: +s.totalValue.toFixed(2),
            total_cost_thb: +s.totalCost.toFixed(2),
            unrealized_pl_thb: +s.unrealized.toFixed(2),
            unrealized_pl_pct: +s.unrealizedPct.toFixed(2),
            realized_pl_thb: +s.realized.toFixed(2),
            buckets: s.buckets.map(b => ({
              bucket: b.bucket,
              label: b.label,
              value_thb: +b.value.toFixed(2),
              weight_pct: +(b.weight * 100).toFixed(2),
              pl_thb: +b.pl.toFixed(2),
              pl_pct: +b.plPct.toFixed(2),
            })),
          },
        };
      }
      const putMatch = path.match(/^\/api\/transaction\/(.+)$/);
      if (method === 'PUT' && putMatch) {
        const t = update(putMatch[1], body);
        return { status: 200, body: { ok: true, transaction: t } };
      }
      if (method === 'DELETE' && putMatch) {
        remove(putMatch[1]);
        return { status: 200, body: { ok: true, deleted: putMatch[1] } };
      }
      return { status: 404, body: { error: 'ไม่พบ endpoint: ' + method + ' ' + path } };
    } catch (e) {
      return { status: 400, body: { error: e.message } };
    }
  }

  // ---------- THEME ----------
  function getTheme() { return localStorage.getItem(THEME_KEY) || 'dark'; }
  function setTheme(t) {
    localStorage.setItem(THEME_KEY, t);
    document.documentElement.setAttribute('data-theme', t);
    notify();
  }

  // ---------- subscribe ----------
  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  window.store = {
    BUCKET_META,
    getAll, getById,
    add, update, remove, reseed, clearAll,
    portfolioSummary, portfolioTimeSeries, sparklineSeries,
    holdingKey, platformBucket,
    txnTHB, unitPriceTHB,
    toCSV, downloadCSV,
    mockApi, getToken, regenerateToken,
    subscribe,
    getTheme, setTheme,
  };

  // init theme on load
  document.documentElement.setAttribute('data-theme', getTheme());
})();
