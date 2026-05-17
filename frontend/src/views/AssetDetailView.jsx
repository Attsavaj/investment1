// ============================================================
// VIEW · 04 — Asset Detail (drill-down: price chart + stats + history).
// ============================================================

import { useStore } from '../store/StoreContext.jsx';
import { LineChart } from '../components/charts.jsx';
import { fmtTHB, fmtPct, fmtSigned } from '../lib/format.js';
import { MARKET_PRICES, BUCKET_META } from '../lib/market-data.js';
import { txnTHB, platformBucket, sparklineSeries } from '../lib/portfolio.js';

export function AssetDetailView({ holding, onNavigate, onAdd, onEdit }) {
  const { summary } = useStore();
  const h =
    summary.holdings.find((x) => x.key === holding.key) ||
    summary.holdings.find(
      (x) => x.platform === holding.platform && x.asset_type === holding.asset_type && x.ticker === holding.ticker
    );

  if (!h) {
    return <div className="page"><div className="empty">ไม่พบสินทรัพย์</div></div>;
  }

  const mkt = MARKET_PRICES[h.ticker] || {};
  const bucket = platformBucket(h);
  const meta = BUCKET_META[bucket];
  const spark = sparklineSeries(h.asset_type, h.ticker, 90);
  const series = spark.map((v, i) => ({
    date: (() => {
      const d = new Date();
      d.setDate(d.getDate() - (spark.length - 1 - i));
      return d.toISOString().slice(0, 10);
    })(),
    value: h.currentQty * v,
    cost: h.costBasisTHB,
  }));
  const unit =
    h.asset_type === 'CRYPTO' ? 'เหรียญ' :
    h.asset_type === 'GOLD' ? 'กรัม' :
    h.asset_type === 'ETF' ? 'หน่วย' : 'หุ้น';

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn ghost sm" onClick={() => onNavigate('platform:' + bucket)} style={{ marginBottom: 8, paddingLeft: 0 }}>← {meta?.label}</button>
          <div className="page-title">SCREEN · 04 ASSET DETAIL</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <div className="page-heading mono">{h.ticker}</div>
            <span className={`platform-dot ${meta?.cls}`} />
            <span className="t-sm muted">{meta?.label}</span>
            {mkt.sector && <span className="tag">{mkt.sector}</span>}
          </div>
          <div className="page-sub t-sm">{mkt.name || h.ticker}</div>
        </div>
        <button className="btn primary" onClick={() => onAdd(bucket)}>+ เพิ่มธุรกรรม</button>
      </div>

      <div className="hero-kpi" style={{ marginBottom: 14 }}>
        <div>
          <div className="kpi-label">ราคาตลาดล่าสุด</div>
          <div className="kpi-value">{fmtTHB(h.currentPriceTHB, 2)} <span className="ccy">THB</span></div>
          {mkt.change24h != null && (
            <div className={`kpi-delta ${mkt.change24h >= 0 ? 'pos' : 'neg'}`}>
              {mkt.change24h >= 0 ? '+' : ''}{mkt.change24h.toFixed(2)}% <span className="muted-2">24H</span>
            </div>
          )}
        </div>
        <div>
          <div className="kpi-label">จำนวนที่ถืออยู่</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{fmtTHB(h.currentQty, h.asset_type === 'CRYPTO' ? 4 : 2)} <span className="ccy">{unit}</span></div>
          <div className="t-xs muted mono" style={{ marginTop: 4 }}>WAC {fmtTHB(h.wac, 2)} THB</div>
        </div>
        <div>
          <div className="kpi-label">มูลค่าปัจจุบัน</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{fmtTHB(h.currentValueTHB, 0)} <span className="ccy">THB</span></div>
          <div className="t-xs muted mono" style={{ marginTop: 4 }}>ต้นทุน {fmtTHB(h.costBasisTHB, 0)}</div>
        </div>
        <div>
          <div className="kpi-label">กำไร/ขาดทุน</div>
          <div className={`kpi-value ${h.unrealizedPL >= 0 ? 'pos' : 'neg'}`} style={{ fontSize: 22 }}>
            {h.unrealizedPL >= 0 ? '+' : '−'}{fmtTHB(Math.abs(h.unrealizedPL), 0)}
          </div>
          <div className={`kpi-delta ${h.unrealizedPL >= 0 ? 'pos' : 'neg'}`}>
            {fmtPct(h.unrealizedPLPct)}
            {h.realizedPL !== 0 && <span className="muted-2 t-xs"> · REALIZED {fmtSigned(h.realizedPL, 0)}</span>}
          </div>
        </div>
      </div>

      <div className="grid cols-12" style={{ marginBottom: 14 }}>
        <div className="panel span-8">
          <div className="panel-header">
            <span>PRICE × HOLDING VALUE · 90 วันที่ผ่านมา</span>
            <span className="right mono">{h.ticker} · {unit}</span>
          </div>
          <div style={{ padding: 8 }}>
            <LineChart data={series} height={280} showCost={true} />
          </div>
        </div>

        <div className="panel span-4">
          <div className="panel-header"><span>STATS · สถิติ</span></div>
          <div style={{ padding: 14 }}>
            {[
              ['ซื้อทั้งหมด', `${fmtTHB(h.totalBoughtQty, h.asset_type === 'CRYPTO' ? 4 : 2)} ${unit}`],
              ['ขายทั้งหมด', `${fmtTHB(h.totalSoldQty, h.asset_type === 'CRYPTO' ? 4 : 2)} ${unit}`],
              ['ต้นทุนรวมที่ซื้อ', `${fmtTHB(h.totalBoughtCostTHB, 2)} THB`],
              ['รับจากการขาย', `${fmtTHB(h.totalSoldProceedsTHB, 2)} THB`],
              ['WAC (ต้นทุนเฉลี่ย)', <span className="mono">{fmtTHB(h.wac, 4)} THB</span>],
              ['ค่าธรรมเนียมรวม', `${fmtTHB(h.fee, 2)} THB`],
              ['ภาษีรวม', `${fmtTHB(h.tax, 2)} THB`],
              ['กำไรรับรู้แล้ว', <span style={{ color: h.realizedPL >= 0 ? 'var(--pos)' : 'var(--neg)' }}>{fmtSigned(h.realizedPL, 2)} THB</span>],
              ['กำไรยังไม่รับรู้', <span style={{ color: h.unrealizedPL >= 0 ? 'var(--pos)' : 'var(--neg)' }}>{fmtSigned(h.unrealizedPL, 2)} THB</span>],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px dashed var(--border-soft)', fontSize: 12 }}>
                <span className="muted">{k}</span>
                <span className="mono tnum">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span>HISTORY · ประวัติธุรกรรมของ {h.ticker}</span>
          <span className="right">{h.txns.length} TXNS</span>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>DATE</th>
              <th>TYPE</th>
              <th className="right">QTY</th>
              <th className="right">PRICE</th>
              <th className="right">FX</th>
              <th className="right">FEE+TAX</th>
              <th className="right">TOTAL THB</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {h.txns.slice().reverse().map((t) => (
              <tr key={t.id}>
                <td className="mono t-xs">{t.date}</td>
                <td><span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`}>{t.type}</span></td>
                <td className="right mono tnum">{fmtTHB(t.quantity, h.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                <td className="right mono tnum">{fmtTHB(t.price, 2)}</td>
                <td className="right mono tnum muted">{t.fx_rate ? fmtTHB(t.fx_rate, 2) : '—'}</td>
                <td className="right mono tnum muted">{fmtTHB((t.fee || 0) + (t.tax || 0), 2)}</td>
                <td className="right mono tnum">{fmtTHB(txnTHB(t), 2)}</td>
                <td className="right"><button className="btn ghost sm" onClick={() => onEdit(t)}>✎</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
