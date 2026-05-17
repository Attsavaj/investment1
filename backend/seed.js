// ============================================================
// SEED — realistic transaction history for first run / reseed.
// ============================================================

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// Returns a fresh array each call (dates are computed relative to "now").
export function seedTransactions() {
  return [
    // ===== DIME — TH stocks =====
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'PTT',    quantity: 200, price: 34.50,  fee: 15, tax: 0.41, date: daysAgo(180), type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'PTT',    quantity: 100, price: 33.25,  fee: 15, tax: 0.20, date: daysAgo(95),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'PTT',    quantity: 100, price: 38.00,  fee: 15, tax: 0.23, date: daysAgo(40),  type: 'SELL' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'KBANK',  quantity: 50,  price: 148.00, fee: 20, tax: 0.89, date: daysAgo(220), type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'KBANK',  quantity: 50,  price: 142.50, fee: 20, tax: 0.86, date: daysAgo(120), type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'AOT',    quantity: 100, price: 58.50,  fee: 15, tax: 0.35, date: daysAgo(150), type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'AOT',    quantity: 100, price: 64.00,  fee: 15, tax: 0.38, date: daysAgo(60),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'CPALL',  quantity: 200, price: 60.25,  fee: 18, tax: 0.72, date: daysAgo(100), type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'ADVANC', quantity: 30,  price: 220.00, fee: 20, tax: 0.66, date: daysAgo(75),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'ADVANC', quantity: 20,  price: 235.50, fee: 20, tax: 0.47, date: daysAgo(20),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'SCB',    quantity: 80,  price: 112.00, fee: 18, tax: 0.67, date: daysAgo(170), type: 'BUY' },
    { platform: 'DIME', asset_type: 'TH_STOCK', ticker: 'GULF',   quantity: 100, price: 48.50,  fee: 15, tax: 0.29, date: daysAgo(50),  type: 'BUY' },

    // ===== DIME — US stocks =====
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'AAPL',  quantity: 5,  price: 195.40, fx_rate: 35.20, fee: 25, tax: 0, date: daysAgo(200), type: 'BUY' },
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'AAPL',  quantity: 3,  price: 218.50, fx_rate: 35.90, fee: 25, tax: 0, date: daysAgo(80),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'MSFT',  quantity: 4,  price: 405.00, fx_rate: 35.50, fee: 25, tax: 0, date: daysAgo(160), type: 'BUY' },
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'NVDA',  quantity: 30, price: 92.40,  fx_rate: 35.80, fee: 25, tax: 0, date: daysAgo(110), type: 'BUY' },
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'NVDA',  quantity: 15, price: 128.20, fx_rate: 36.10, fee: 25, tax: 0, date: daysAgo(35),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'TSLA',  quantity: 8,  price: 268.00, fx_rate: 36.00, fee: 25, tax: 0, date: daysAgo(55),  type: 'BUY' },
    { platform: 'DIME', asset_type: 'US_STOCK', ticker: 'GOOGL', quantity: 10, price: 165.30, fx_rate: 35.70, fee: 25, tax: 0, date: daysAgo(140), type: 'BUY' },

    // ===== DIME — Gold (digital) =====
    { platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 2.5, price: 2380, fee: 5, tax: 0, date: daysAgo(190), type: 'BUY', unit: 'กรัม' },
    { platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 1.0, price: 2450, fee: 5, tax: 0, date: daysAgo(130), type: 'BUY', unit: 'กรัม' },
    { platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 3.0, price: 2580, fee: 8, tax: 0, date: daysAgo(70),  type: 'BUY', unit: 'กรัม' },
    { platform: 'DIME', asset_type: 'GOLD', ticker: 'DIME-GOLD-G', quantity: 1.5, price: 2680, fee: 5, tax: 0, date: daysAgo(15),  type: 'BUY', unit: 'กรัม' },

    // ===== WEATHX — ETF/Fund =====
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'SCBLEQ',    quantity: 500,  price: 17.20, fee: 10, tax: 0, date: daysAgo(165), type: 'BUY' },
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'SCBLEQ',    quantity: 300,  price: 18.10, fee: 10, tax: 0, date: daysAgo(85),  type: 'BUY' },
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'SCBGOLD',   quantity: 400,  price: 15.80, fee: 10, tax: 0, date: daysAgo(140), type: 'BUY' },
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'K-USA',     quantity: 200,  price: 22.40, fee: 10, tax: 0, date: daysAgo(100), type: 'BUY' },
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'K-USA',     quantity: 100,  price: 23.85, fee: 10, tax: 0, date: daysAgo(28),  type: 'BUY' },
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'TMBGINFRA', quantity: 1000, price: 12.80, fee: 10, tax: 0, date: daysAgo(180), type: 'BUY' },
    { platform: 'WEATHX', asset_type: 'ETF', ticker: 'KFGBRAND',  quantity: 300,  price: 18.50, fee: 10, tax: 0, date: daysAgo(45),  type: 'BUY' },

    // ===== GOLDNOW — physical gold =====
    { platform: 'GOLDNOW', asset_type: 'GOLD', ticker: 'GOLDNOW-G', quantity: 5.0,  price: 2420, fee: 50, tax: 0, date: daysAgo(210), type: 'BUY', unit: 'กรัม' },
    { platform: 'GOLDNOW', asset_type: 'GOLD', ticker: 'GOLDNOW-G', quantity: 7.5,  price: 2550, fee: 75, tax: 0, date: daysAgo(120), type: 'BUY', unit: 'กรัม' },
    { platform: 'GOLDNOW', asset_type: 'GOLD', ticker: 'GOLDNOW-G', quantity: 3.75, price: 2640, fee: 40, tax: 0, date: daysAgo(40),  type: 'BUY', unit: 'กรัม' },

    // ===== BITKUB — crypto =====
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'BTC',  quantity: 0.05, price: 1_850_000, fee: 462, tax: 0, date: daysAgo(220), type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'BTC',  quantity: 0.03, price: 2_150_000, fee: 322, tax: 0, date: daysAgo(95),  type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'BTC',  quantity: 0.02, price: 2_380_000, fee: 238, tax: 0, date: daysAgo(25),  type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'ETH',  quantity: 0.8,  price: 72_500,    fee: 145, tax: 0, date: daysAgo(180), type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'ETH',  quantity: 0.5,  price: 88_200,    fee: 110, tax: 0, date: daysAgo(60),  type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'KUB',  quantity: 2000, price: 18.40,     fee: 92,  tax: 0, date: daysAgo(150), type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'KUB',  quantity: 1000, price: 12.50,     fee: 31,  tax: 0, date: daysAgo(30),  type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'SOL',  quantity: 5,    price: 6_200,     fee: 78,  tax: 0, date: daysAgo(110), type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'SOL',  quantity: 3,    price: 7_400,     fee: 56,  tax: 0, date: daysAgo(20),  type: 'BUY' },
    { platform: 'BITKUB', asset_type: 'CRYPTO', ticker: 'DOGE', quantity: 5000, price: 7.85,      fee: 98,  tax: 0, date: daysAgo(70),  type: 'BUY' },
  ];
}
