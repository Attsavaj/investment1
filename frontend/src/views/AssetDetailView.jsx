// ============================================================
// VIEW · 04 — Asset Detail (drill-down: price chart + stats + history).
// ============================================================

import { useState } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { LineChart } from '../components/charts.jsx';
import { fmtTHB, fmtPct, fmtSigned } from '../lib/format.js';
import { MARKET_PRICES, BUCKET_META } from '../lib/market-data.js';
import { txnTHB, platformBucket, sparklineSeries } from '../lib/portfolio.js';

export function AssetDetailView({ holding, onNavigate, onAdd, onEdit }) {
  const { summary, prices, setManualPrice, toast } = useStore();
  const [editingPrice, setEditingPrice] = useState(false);
  const [priceInput, setPriceInput] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);
  const h =
    summary.holdings.find((x) => x.key === holding.key) ||
    summary.holdings.find(
      (x) => x.platform === holding.platform && x.asset_type === holding.asset_type && x.ticker === holding.ticker
    );

  if (!h) {
    return <div className="page"><div className="empty">ไม่พบสินทรัพย์</div></div>;
  }

  const mkt       = MARKET_PRICES[h.ticker] || {};
  const livePrice = prices[h.ticker];                // cached live price (may be undefined)
  const bucket    = platformBucket(h);
  const meta      = BUCKET_META[bucket];
  const spark     = sparklineSeries(h.asset_type, h.ticker, 90, prices);

  const priceSource = livePrice?.source ?? 'static'; // 'yahoo' | 'manual' | 'static'
  const change24h   = livePrice?.change24h ?? mkt.change24h;

  const handleSaveManualPrice = async () => {
    const val = parseFloat(priceInput);
    if (!priceInput || isNaN(val) || val <= 0) {
      toast({ msg: 'กรุณาใส่ราคา (ตัวเลข > 0)', kind: 'err' });
      return;
    }
    setSavingPrice(true);
    try {
      await setManualPrice(h.ticker, h.asset_type, val);
      toast({ msg: `บันทึกราคา ${h.ticker} = ${fmtTHB(val, 2)} THB แล้ว`, kind: 'ok' });
      setEditingPrice(false);
      setPriceInput('');
    } catch (e) {
      toast({ msg: e.message, kind: 'err' });
    } finally {
      setSavingPrice(false);
    }
  };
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
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            ราคาตลาดล่าสุด
            <span className="tag" style={{
              fontSize: 9, padding: '1px 5px', letterSpacing: '0.04em',
              background: priceSource === 'yahoo'  ? 'rgba(99,179,237,.15)'  :
                          priceSource === 'manual' ? 'rgba(251,191,36,.15)'  : 'rgba(160,160,160,.12)',
              color:      priceSource === 'yahoo'  ? '#63b3ed' :
                          priceSource === 'manual' ? '#fbbf24' : 'var(--text-3)',
            }}>
              {priceSource === 'yahoo' ? 'YAHOO' : priceSource === 'manual' ? 'MANUAL' : 'STATIC'}
            </span>
          </div>
          <div className="kpi-value">{fmtTHB(h.currentPriceTHB, 2)} <span className="ccy">THB</span></div>
          {change24h != null && (
            <div className={`kpi-delta ${change24h >= 0 ? 'pos' : 'neg'}`}>
              {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}% <span className="muted-2">24H</span>
            </div>
          )}
          {livePrice?.updated_at && (
            <div className="t-xs muted-2 mono" style={{ marginTop: 4, fontSize: 10 }}>
              {new Date(livePrice.updated_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
            </div>
          )}
          {/* Manual price edit */}
          {!editingPrice ? (
            <button
              className="btn ghost sm"
              style={{ marginTop: 6, fontSize: 10, padding: '2px 8px' }}
              onClick={() => { setEditingPrice(true); setPriceInput(String(h.currentPriceTHB.toFixed(2))); }}
            >
              ✎ ใส่ราคาเอง
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 4, marginTop: 6, alignItems: 'center' }}>
              <input
                type="number"
                step="any"
                min="0"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveManualPrice(); if (e.key === 'Escape') { setEditingPrice(false); setPriceInput(''); } }}
                style={{ width: 100, padding: '3px 6px', fontSize: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 2 }}
                autoFocus
              />
              <span className="muted t-xs">THB</span>
              <button className="btn primary sm" style={{ padding: '3px 10px', fontSize: 11 }} onClick={handleSaveManualPrice} disabled={savingPrice}>
                {savingPrice ? '…' : 'บันทึก'}
              </button>
              <button className="btn ghost sm" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => { setEditingPrice(false); setPriceInput(''); }}>
                ยกเลิก
              </button>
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
