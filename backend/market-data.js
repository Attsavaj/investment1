// ============================================================
// MARKET DATA — current "market" prices for P/L computation.
// Mirrors frontend/src/lib/market-data.js. In a production system
// these would come from a live price feed.
// ============================================================

export const MARKET_PRICES = {
  // DIME — TH stocks (THB)
  PTT:    { name: 'ปตท. จำกัด (มหาชน)',       price: 36.75,  sector: 'พลังงาน',  change24h: +0.42 },
  KBANK:  { name: 'ธนาคารกสิกรไทย',           price: 152.50, sector: 'ธนาคาร',   change24h: -1.15 },
  AOT:    { name: 'การท่าอากาศยานไทย',         price: 62.25,  sector: 'ขนส่ง',    change24h: +0.85 },
  CPALL:  { name: 'ซีพี ออลล์',                price: 63.50,  sector: 'ค้าปลีก',  change24h: +0.30 },
  ADVANC: { name: 'แอดวานซ์ อินโฟร์ เซอร์วิส', price: 245.00, sector: 'สื่อสาร',  change24h: +1.20 },
  SCB:    { name: 'ธนาคารไทยพาณิชย์',          price: 108.50, sector: 'ธนาคาร',   change24h: -0.40 },
  GULF:   { name: 'กัลฟ์ เอ็นเนอร์จี',          price: 51.25,  sector: 'พลังงาน',  change24h: +0.75 },

  // DIME — US stocks (USD market price)
  AAPL:  { name: 'Apple Inc.',      price_usd: 235.40, sector: 'Technology',     change24h: +1.35 },
  MSFT:  { name: 'Microsoft Corp.', price_usd: 442.80, sector: 'Technology',     change24h: +0.62 },
  NVDA:  { name: 'NVIDIA Corp.',    price_usd: 138.50, sector: 'Semiconductors', change24h: +3.40 },
  TSLA:  { name: 'Tesla Inc.',      price_usd: 248.10, sector: 'Auto',           change24h: -2.10 },
  GOOGL: { name: 'Alphabet Inc.',   price_usd: 178.20, sector: 'Technology',     change24h: +0.45 },

  // DIME — Gold (THB per gram)
  'DIME-GOLD-G': { name: 'ทองคำแท่ง 96.5% (ดิจิทัล)', price: 2685, unit: 'กรัม', change24h: +0.55 },

  // WEATHX — ETF/Fund (THB per unit)
  SCBLEQ:    { name: 'SCB Leadership Equity', price: 18.45, change24h: +0.22 },
  SCBGOLD:   { name: 'SCB Gold',              price: 16.92, change24h: +0.85 },
  'K-USA':   { name: 'K-USA Equity Fund',     price: 24.18, change24h: +0.55 },
  TMBGINFRA: { name: 'TMB Global Infra',      price: 12.34, change24h: -0.10 },
  KFGBRAND:  { name: 'K-Global Brand Fund',   price: 19.78, change24h: +0.40 },

  // GOLDNOW — physical gold (THB per gram)
  'GOLDNOW-G': { name: 'ทองคำแท่ง 96.5%', price: 2710, unit: 'กรัม', change24h: +0.62 },

  // BITKUB — crypto (THB per coin)
  BTC:  { name: 'Bitcoin',     price: 2_485_000, change24h: +2.4 },
  ETH:  { name: 'Ethereum',    price: 92_400,    change24h: +1.8 },
  KUB:  { name: 'Bitkub Coin', price: 14.85,     change24h: -3.2 },
  SOL:  { name: 'Solana',      price: 7_850,     change24h: +5.6 },
  DOGE: { name: 'Dogecoin',    price: 6.42,      change24h: -1.4 },
  USDT: { name: 'Tether',      price: 36.20,     change24h: +0.01 },
};

// USD reference FX rate (current)
export const CURRENT_FX = 36.20;
