// ============================================================
// VIEW · 03 — Platform (per-bucket holdings + transaction history).
// ============================================================

import { useStore } from '../store/StoreContext.jsx';
import { Sparkline } from '../components/charts.jsx';
import { PLBlock } from '../components/common.jsx';
import { fmtTHB, fmtPct } from '../lib/format.js';
import { MARKET_PRICES, BUCKET_META } from '../lib/market-data.js';
import { txnTHB, platformBucket, sparklineSeries } from '../lib/portfolio.js';

export function PlatformView({ bucket, onPickHolding, onAdd, onNavigate }) {
  const { transactions, summary, prices } = useStore();
  const meta = BUCKET_META[bucket];

  if (!meta) {
    return <div className="page"><div className="empty">ไม่พบแพลตฟอร์ม</div></div>;
  }

  const bucketData = summary.buckets.find((b) => b.bucket === bucket);
  const allTxns = transactions.filter((t) => platformBucket(t) === bucket);
  const holdings = bucketData?.holdings || [];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn ghost sm" onClick={() => onNavigate('dashboard')} style={{ marginBottom: 8, paddingLeft: 0 }}>← Dashboard</button>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`platform-dot ${meta.cls}`} style={{ width: 10, height: 10 }} />
            PLATFORM · {bucket}
          </div>
          <div className="page-heading">{meta.label}</div>
        </div>
        <button className="btn primary" onClick={() => onAdd(bucket)}>+ เพิ่มธุรกรรม</button>
      </div>

      <div className="hero-kpi" style={{ marginBottom: 14, gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div>
          <div className="kpi-label">มูลค่าปัจจุบัน</div>
          <div className="kpi-value">{fmtTHB(bucketData?.value || 0, 0)} <span className="ccy">THB</span></div>
        </div>
        <div>
          <div className="kpi-label">ต้นทุน</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{fmtTHB(bucketData?.cost || 0, 0)} <span className="ccy">THB</span></div>
        </div>
        <div>
          <div className="kpi-label">กำไร/ขาดทุน</div>
          <div className={`kpi-value ${(bucketData?.pl || 0) >= 0 ? 'pos' : 'neg'}`} style={{ fontSize: 22 }}>
            {(bucketData?.pl || 0) >= 0 ? '+' : '−'}{fmtTHB(Math.abs(bucketData?.pl || 0), 0)}
            <span className="ccy">THB</span>
          </div>
          <div className={`kpi-delta ${(bucketData?.pl || 0) >= 0 ? 'pos' : 'neg'}`}>{fmtPct(bucketData?.plPct || 0)}</div>
        </div>
        <div>
          <div className="kpi-label">น้ำหนักในพอร์ต</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>{((bucketData?.weight || 0) * 100).toFixed(2)}<span className="ccy">%</span></div>
          <div className="t-xs muted mono" style={{ marginTop: 4 }}>{holdings.length} สินทรัพย์ · {allTxns.length} ธุรกรรม</div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-header">
          <span>HOLDINGS · สินทรัพย์ที่ถืออยู่</span>
          <span className="right">{holdings.length} ITEMS</span>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>SYMBOL</th>
              <th className="right">จำนวน</th>
              <th className="right">WAC</th>
              <th className="right">ราคาปัจจุบัน</th>
              <th className="right">ต้นทุน</th>
              <th className="right">มูลค่า</th>
              <th className="right">P/L</th>
              <th className="right">TREND</th>
            </tr>
          </thead>
          <tbody>
            {holdings.map((h) => {
              const spark = sparklineSeries(h.asset_type, h.ticker, 30, prices);
              const mkt = MARKET_PRICES[h.ticker] || {};
              const unit =
                h.asset_type === 'CRYPTO' ? 'เหรียญ' :
                h.asset_type === 'GOLD' ? 'กรัม' :
                h.asset_type === 'ETF' ? 'หน่วย' : 'หุ้น';
              return (
                <tr key={h.key} className="row" onClick={() => onPickHolding(h)}>
                  <td>
                    <div className="ticker">{h.ticker}</div>
                    <div className="t-xs muted-2" style={{ fontSize: 10 }}>{mkt.name || ''}</div>
                  </td>
                  <td className="right mono tnum">
                    {fmtTHB(h.currentQty, h.asset_type === 'CRYPTO' ? 4 : 2)}
                    <div className="t-xs muted-2" style={{ fontSize: 10 }}>{unit}</div>
                  </td>
                  <td className="right mono tnum muted">{fmtTHB(h.wac, 2)}</td>
                  <td className="right mono tnum">{fmtTHB(h.currentPriceTHB, 2)}</td>
                  <td className="right mono tnum muted">{fmtTHB(h.costBasisTHB, 0)}</td>
                  <td className="right mono tnum" style={{ fontWeight: 500 }}>{fmtTHB(h.currentValueTHB, 0)}</td>
                  <td className="right"><PLBlock value={h.unrealizedPL} pct={h.unrealizedPLPct} size="sm" /></td>
                  <td className="right"><div style={{ display: 'inline-block' }}><Sparkline data={spark} /></div></td>
                </tr>
              );
            })}
            {holdings.length === 0 && (
              <tr>
                <td colSpan="8" className="empty">
                  <div className="ico">∅</div>
                  ยังไม่มีสินทรัพย์ในแพลตฟอร์มนี้
                  <div style={{ marginTop: 16 }}>
                    <button className="btn primary" onClick={() => onAdd(bucket)}>+ เพิ่มธุรกรรมแรก</button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span>TRANSACTION HISTORY · ประวัติธุรกรรม</span>
          <span className="right">{allTxns.length} TXNS</span>
        </div>
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>DATE</th>
                <th>TYPE</th>
                <th>SYMBOL</th>
                <th className="right">QTY</th>
                <th className="right">PRICE</th>
                <th className="right">TOTAL THB</th>
              </tr>
            </thead>
            <tbody>
              {allTxns.map((t) => (
                <tr key={t.id}>
                  <td className="mono t-xs">{t.date}</td>
                  <td><span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`}>{t.type}</span></td>
                  <td className="ticker">{t.ticker}</td>
                  <td className="right mono tnum">{fmtTHB(t.quantity, t.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                  <td className="right mono tnum">{fmtTHB(t.price, 2)}</td>
                  <td className="right mono tnum">{fmtTHB(txnTHB(t), 2)}</td>
                </tr>
              ))}
              {allTxns.length === 0 && (
                <tr><td colSpan="6" className="empty muted-2">ไม่มีธุรกรรม</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
