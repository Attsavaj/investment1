// ============================================================
// MOCK DATA — current market prices + seed transactions
// ============================================================

// Current "market" prices for P/L computation (THB)
window.MARKET_PRICES = {
  // DIME — TH stocks (THB)
  'PTT':     { name: 'ปตท. จำกัด (มหาชน)',         price: 36.75, sector: 'พลังงาน',    change24h: +0.42 },
  'KBANK':   { name: 'ธนาคารกสิกรไทย',             price: 152.50, sector: 'ธนาคาร',    change24h: -1.15 },
  'AOT':     { name: 'การท่าอากาศยานไทย',           price: 62.25, sector: 'ขนส่ง',     change24h: +0.85 },
  'CPALL':   { name: 'ซีพี ออลล์',                  price: 63.50, sector: 'ค้าปลีก',    change24h: +0.30 },
  'ADVANC':  { name: 'แอดวานซ์ อินโฟร์ เซอร์วิส',   price: 245.00, sector: 'สื่อสาร',   change24h: +1.20 },
  'SCB':     { name: 'ธนาคารไทยพาณิชย์',           price: 108.50, sector: 'ธนาคาร',    change24h: -0.40 },
  'GULF':    { name: 'กัลฟ์ เอ็นเนอร์จี',           price: 51.25, sector: 'พลังงาน',    change24h: +0.75 },

  // DIME — US stocks (USD market price; we'll mark to a recent FX of 36.20)
  'AAPL':    { name: 'Apple Inc.',          price_usd: 235.40, sector: 'Technology', change24h: +1.35 },
  'MSFT':    { name: 'Microsoft Corp.',     price_usd: 442.80, sector: 'Technology', change24h: +0.62 },
  'NVDA':    { name: 'NVIDIA Corp.',        price_usd: 138.50, sector: 'Semiconductors', change24h: +3.40 },
  'TSLA':    { name: 'Tesla Inc.',          price_usd: 248.10, sector: 'Auto',       change24h: -2.10 },
  'GOOGL':   { name: 'Alphabet Inc.',       price_usd: 178.20, sector: 'Technology', change24h: +0.45 },

  // DIME — Gold (THB per gram)
  'DIME-GOLD-G': { name: 'ทองคำแท่ง 96.5% (ดิจิทัล)', price: 2685, unit: 'กรัม', change24h: +0.55 },

  // WEATHX — ETF/Fund (THB per unit)
  'SCBLEQ':    { name: 'SCB Leadership Equity', price: 18.45, change24h: +0.22 },
  'SCBGOLD':   { name: 'SCB Gold',              price: 16.92, change24h: +0.85 },
  'K-USA':     { name: 'K-USA Equity Fund',     price: 24.18, change24h: +0.55 },
  'TMBGINFRA': { name: 'TMB Global Infra',      price: 12.34, change24h: -0.10 },
  'KFGBRAND':  { name: 'K-Global Brand Fund',   price: 19.78, change24h: +0.40 },

  // GOLDNOW — physical gold (THB per gram)
  'GOLDNOW-G': { name: 'ทองคำแท่ง 96.5%', price: 2710, unit: 'กรัม', change24h: +0.62 },

  // BITKUB — crypto (THB per coin)
  'BTC':  { name: 'Bitcoin',  price: 2_485_000, change24h: +2.4 },
  'ETH':  { name: 'Ethereum', price: 92_400,    change24h: +1.8 },
  'KUB':  { name: 'Bitkub Coin', price: 14.85,  change24h: -3.2 },
  'SOL':  { name: 'Solana',   price: 7_850,     change24h: +5.6 },
  'DOGE': { name: 'Dogecoin', price: 6.42,      change24h: -1.4 },
  'USDT': { name: 'Tether',   price: 36.20,     change24h: +0.01 },
};

// USD reference FX (current)
window.CURRENT_FX = 36.20;

// helpers
function uid() { return 't_' + Math.random().toString(36).slice(2, 10); }
function daysAgo(n) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// Seed transactions — generates realistic history
window.SEED_TRANSACTIONS = [
  // ========== DIME TH stocks ==========
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'PTT',    quantity: 200, price: 34.50, fee: 15, tax: 0.41, date: daysAgo(180), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'PTT',    quantity: 100, price: 33.25, fee: 15, tax: 0.20, date: daysAgo(95),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'PTT',    quantity: 100, price: 38.00, fee: 15, tax: 0.23, date: daysAgo(40),  type: 'SELL' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'KBANK',  quantity: 50,  price: 148.00, fee: 20, tax: 0.89, date: daysAgo(220), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'KBANK',  quantity: 50,  price: 142.50, fee: 20, tax: 0.86, date: daysAgo(120), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'AOT',    quantity: 100, price: 58.50, fee: 15, tax: 0.35, date: daysAgo(150), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'AOT',    quantity: 100, price: 64.00, fee: 15, tax: 0.38, date: daysAgo(60),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'CPALL',  quantity: 200, price: 60.25, fee: 18, tax: 0.72, date: daysAgo(100), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'ADVANC', quantity: 30,  price: 220.00, fee: 20, tax: 0.66, date: daysAgo(75),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'ADVANC', quantity: 20,  price: 235.50, fee: 20, tax: 0.47, date: daysAgo(20),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'SCB',    quantity: 80,  price: 112.00, fee: 18, tax: 0.67, date: daysAgo(170), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'TH_STOCK',  ticker: 'GULF',   quantity: 100, price: 48.50, fee: 15, tax: 0.29, date: daysAgo(50),  type: 'BUY' },

  // ========== DIME US stocks ==========
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'AAPL',  quantity: 5,  price: 195.40, fx_rate: 35.20, fee: 25,  tax: 0,    date: daysAgo(200), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'AAPL',  quantity: 3,  price: 218.50, fx_rate: 35.90, fee: 25,  tax: 0,    date: daysAgo(80),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'MSFT',  quantity: 4,  price: 405.00, fx_rate: 35.50, fee: 25,  tax: 0,    date: daysAgo(160), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'NVDA',  quantity: 30, price: 92.40, fx_rate: 35.80, fee: 25,  tax: 0,    date: daysAgo(110), type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'NVDA',  quantity: 15, price: 128.20, fx_rate: 36.10, fee: 25, tax: 0,    date: daysAgo(35),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'TSLA',  quantity: 8,  price: 268.00, fx_rate: 36.00, fee: 25,  tax: 0,    date: daysAgo(55),  type: 'BUY' },
  { id: uid(), platform: 'DIME', asset_type: 'US_STOCK', ticker: 'GOOGL', quantity: 10, price: 165.30, fx_rate: 35.70, fee: 25,  tax: 0,    date: daysAgo(140), type: 'BUY' },

  // ========== DIME Gold (digital) ==========
  { id: uid(), platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 2.5,  price: 2380, fee: 5, tax: 0, date: daysAgo(190), type: 'BUY', unit: 'กรัม' },
  { id: uid(), platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 1.0,  price: 2450, fee: 5, tax: 0, date: daysAgo(130), type: 'BUY', unit: 'กรัม' },
  { id: uid(), platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 3.0,  price: 2580, fee: 8, tax: 0, date: daysAgo(70),  type: 'BUY', unit: 'กรัม' },
  { id: uid(), platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 1.5,  price: 2680, fee: 5, tax: 0, date: daysAgo(15),  type: 'BUY', unit: 'กรัม' },

  // ========== WEATHX ETFs ==========
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'SCBLEQ',    quantity: 500, price: 17.20, fee: 10, tax: 0, date: daysAgo(165), type: 'BUY' },
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'SCBLEQ',    quantity: 300, price: 18.10, fee: 10, tax: 0, date: daysAgo(85),  type: 'BUY' },
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'SCBGOLD',   quantity: 400, price: 15.80, fee: 10, tax: 0, date: daysAgo(140), type: 'BUY' },
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'K-USA',     quantity: 200, price: 22.40, fee: 10, tax: 0, date: daysAgo(100), type: 'BUY' },
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'K-USA',     quantity: 100, price: 23.85, fee: 10, tax: 0, date: daysAgo(28),  type: 'BUY' },
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'TMBGINFRA', quantity: 1000, price: 12.80, fee: 10, tax: 0, date: daysAgo(180), type: 'BUY' },
  { id: uid(), platform: 'WEATHX', asset_type: 'ETF', ticker: 'KFGBRAND',  quantity: 300, price: 18.50, fee: 10, tax: 0, date: daysAgo(45),  type: 'BUY' },

  // ========== GOLDNOW physical gold ==========
  { id: uid(), platform: 'GOLDNOW', asset_type: 'GOLD', ticker: 'GOLDNOW-G', quantity: 5.0,  price: 2420, fee: 50, tax: 0, date: daysAgo(210), type: 'BUY', unit: 'กรัม' },
  { id: uid(), platform: 'GOLDNOW', asset_type: 'GOLD', ticker: 'GOLDNOW-G', quantity: 7.5,  price: 2550, fee: 75, tax: 0, date: daysAgo(120), type: 'BUY', unit: 'กรัม' },
  { id: uid(), platform: 'GOLDNOW', asset_type: 'GOLD', ticker: 'GOLDNOW-G', quantity: 3.75, price: 2640, fee: 40, tax: 0, date: daysAgo(40),  type: 'BUY', unit: 'กรัม' },

  // ========== BITKUB crypto ==========
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'BTC',  quantity: 0.05,  price: 1_850_000, fee: 462, tax: 0, date: daysAgo(220), type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'BTC',  quantity: 0.03,  price: 2_150_000, fee: 322, tax: 0, date: daysAgo(95),  type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'BTC',  quantity: 0.02,  price: 2_380_000, fee: 238, tax: 0, date: daysAgo(25),  type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'ETH',  quantity: 0.8,   price: 72_500, fee: 145, tax: 0, date: daysAgo(180), type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'ETH',  quantity: 0.5,   price: 88_200, fee: 110, tax: 0, date: daysAgo(60),  type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'KUB',  quantity: 2000,  price: 18.40, fee: 92, tax: 0, date: daysAgo(150), type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'KUB',  quantity: 1000,  price: 12.50, fee: 31, tax: 0, date: daysAgo(30),  type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'SOL',  quantity: 5,     price: 6_200, fee: 78, tax: 0, date: daysAgo(110), type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'SOL',  quantity: 3,     price: 7_400, fee: 56, tax: 0, date: daysAgo(20),  type: 'BUY' },
  { id: uid(), platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'DOGE', quantity: 5000,  price: 7.85, fee: 98, tax: 0, date: daysAgo(70),  type: 'BUY' },
];
