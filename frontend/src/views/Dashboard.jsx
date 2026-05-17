// ============================================================
// VIEW · 01 — Dashboard.
// ============================================================

import { useState, useMemo } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { Donut, LineChart, Sparkline, MiniBar } from '../components/charts.jsx';
import { PLBlock } from '../components/common.jsx';
import { fmtTHB, fmtPct, fmtDateShort, fmtDateThai } from '../lib/format.js';
import { MARKET_PRICES, BUCKET_META } from '../lib/market-data.js';
import { portfolioTimeSeries, sparklineSeries, platformBucket, txnTHB, downloadCSV } from '../lib/portfolio.js';

export function Dashboard({ onNavigate, onAdd, onPickHolding }) {
  const { transactions, summary, prices, refreshPrices, pricesLoading, toast } = useStore();
  const [timeframe, setTimeframe] = useState(90);
  const series = useMemo(() => portfolioTimeSeries(transactions, timeframe, prices), [transactions, timeframe, prices]);

  // Freshness: find the most-recent updated_at across all cached prices
  const pricesUpdatedAt = useMemo(() => {
    const dates = Object.values(prices).map((p) => p.updated_at).filter(Boolean);
    if (!dates.length) return null;
    return dates.reduce((a, b) => (a > b ? a : b));
  }, [prices]);

  const handleRefreshPrices = async () => {
    try {
      const d = await refreshPrices();
      toast({ msg: `อัปเดตราคาแล้ว ${d.updated} รายการ · FX ${d.fxRate?.toFixed(2)} THB/USD`, kind: 'ok' });
    } catch (e) {
      toast({ msg: e.message, kind: 'err' });
    }
  };

  const recentTxns = transactions.slice(0, 10);
  const segments = summary.buckets.map((b) => ({ label: b.label, value: b.value, color: b.color }));
  const hasLivePrices = Object.keys(prices).length > 0;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">SCREEN · 01 DASHBOARD</div>
          <div className="page-heading">ภาพรวมพอร์ตการลงทุน</div>
          <div className="page-sub muted t-sm" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span><span className="mono">{summary.activeHoldings.length}</span> สินทรัพย์ · <span className="mono">{summary.txnCount}</span> ธุรกรรม</span>
            {hasLivePrices ? (
              <span className="tag" style={{ background: 'var(--pos-bg, rgba(74,222,128,.12))', color: 'var(--pos)', fontSize: 10, padding: '1px 6px' }}>
                LIVE · {pricesUpdatedAt ? new Date(pricesUpdatedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : ''}
              </span>
            ) : (
              <span className="tag" style={{ fontSize: 10, padding: '1px 6px', opacity: 0.6 }}>STATIC PRICES</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={handleRefreshPrices} disabled={pricesLoading} title="ดึงราคาล่าสุดจาก Yahoo Finance">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ transform: pricesLoading ? 'rotate(360deg)' : 'none', transition: pricesLoading ? 'transform 1s linear infinite' : 'none' }}>
              <path d="M13.5 2.5A7 7 0 1 0 14.5 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M14.5 2.5v4h-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {pricesLoading ? 'กำลังอัปเดต…' : 'ราคาล่าสุด'}
          </button>
          <button className="btn" onClick={() => downloadCSV(transactions)}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M8 1v10m0 0L4 7m4 4l4-4M2 13v2h12v-2" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            Export CSV
          </button>
          <button className="btn primary" onClick={() => onAdd()}>
            <span style={{ fontSize: 14, marginRight: 2 }}>+</span> เพิ่มธุรกรรม
          </button>
        </div>
      </div>

      {/* HERO KPI */}
      <div className="hero-kpi" style={{ marginBottom: 14 }}>
        <div>
          <div className="kpi-label">มูลค่าพอร์ตรวม</div>
          <div>
            <div className="kpi-value">
              <span>{fmtTHB(summary.totalValue, 2)}</span>
              <span className="ccy">THB</span>
            </div>
            <div className={`kpi-delta ${summary.unrealized >= 0 ? 'pos' : 'neg'}`} style={{ marginTop: 4 }}>
              {summary.unrealized >= 0 ? '+' : '−'}{fmtTHB(Math.abs(summary.unrealized), 0)}
              <span className="pct">{fmtPct(summary.unrealizedPct)}</span>
            </div>
          </div>
        </div>
        <div>
          <div className="kpi-label">ต้นทุนรวม</div>
          <div>
            <div className="kpi-value">
              <span style={{ fontSize: 22 }}>{fmtTHB(summary.totalCost, 0)}</span>
              <span className="ccy">THB</span>
            </div>
            <div className="t-xs muted mono" style={{ marginTop: 4 }}>
              FEE {fmtTHB(summary.totalFee, 0)} · TAX {fmtTHB(summary.totalTax, 0)}
            </div>
          </div>
        </div>
        <div>
          <div className="kpi-label">กำไรขาดทุน (ยังไม่รับรู้)</div>
          <div>
            <div className={`kpi-value ${summary.unrealized >= 0 ? 'pos' : 'neg'}`}>
              <span style={{ fontSize: 22 }}>{summary.unrealized >= 0 ? '+' : '−'}{fmtTHB(Math.abs(summary.unrealized), 0)}</span>
              <span className="ccy">THB</span>
            </div>
            <div className="t-xs muted mono" style={{ marginTop: 4 }}>UNREALIZED · MARK-TO-MARKET</div>
          </div>
        </div>
        <div>
          <div className="kpi-label">กำไรขาดทุน (รับรู้แล้ว)</div>
          <div>
            <div className={`kpi-value ${summary.realized >= 0 ? 'pos' : 'neg'}`}>
              <span style={{ fontSize: 22 }}>{summary.realized >= 0 ? '+' : '−'}{fmtTHB(Math.abs(summary.realized), 0)}</span>
              <span className="ccy">THB</span>
            </div>
            <div className="t-xs muted mono" style={{ marginTop: 4 }}>REALIZED · จาก SELL ที่ผ่านมา</div>
          </div>
        </div>
      </div>

      {/* CHART + DONUT */}
      <div className="grid cols-12" style={{ marginBottom: 14 }}>
        <div className="panel span-8">
          <div className="panel-header">
            <span>PORTFOLIO PERFORMANCE · มูลค่ารวมตามเวลา</span>
            <div className="seg-control">
              {[30, 90, 180, 365].map((d) => (
                <button key={d} className={timeframe === d ? 'active' : ''} onClick={() => setTimeframe(d)}>{d}D</button>
              ))}
            </div>
          </div>
          <div style={{ padding: 8 }}>
            <LineChart data={series} height={280} />
          </div>
          <div style={{ display: 'flex', borderTop: '1px solid var(--border)', padding: '8px 14px', gap: 16 }}>
            <div className="t-xs mono">
              <span style={{ display: 'inline-block', width: 16, height: 2, background: summary.unrealized >= 0 ? 'var(--pos)' : 'var(--neg)', marginRight: 6, verticalAlign: 'middle' }} />
              <span className="muted">มูลค่าพอร์ต</span>
            </div>
            <div className="t-xs mono">
              <span style={{ display: 'inline-block', width: 16, height: 0, borderTop: '1px dashed var(--text-3)', marginRight: 6, verticalAlign: 'middle' }} />
              <span className="muted">ต้นทุน (WAC)</span>
            </div>
            <div style={{ flex: 1 }} />
            <div className="t-xs mono muted-2">
              ราคาในกราฟเป็นการจำลอง · ข้อมูลจริงจาก {fmtDateShort(series[0].date)} ถึง {fmtDateShort(series[series.length - 1].date)}
            </div>
          </div>
        </div>

        <div className="panel span-4">
          <div className="panel-header">
            <span>ALLOCATION · สัดส่วนพอร์ต</span>
            <span className="right">{summary.buckets.length} GROUPS</span>
          </div>
          <div style={{ padding: 16, display: 'grid', placeItems: 'center' }}>
            <Donut segments={segments} size={220} thickness={32} />
          </div>
          <div style={{ borderTop: '1px solid var(--border)' }}>
            {summary.buckets.map((b) => (
              <div
                key={b.bucket}
                style={{ display: 'grid', gridTemplateColumns: '12px 1fr auto auto', gap: 8, alignItems: 'center', padding: '8px 14px', borderBottom: '1px solid var(--border-soft)', cursor: 'pointer' }}
                onClick={() => onNavigate('platform:' + b.bucket)}
              >
                <span className={`platform-dot ${b.cls}`} />
                <span className="t-sm">{b.label}</span>
                <span className="mono tnum t-sm">{fmtTHB(b.value, 0)}</span>
                <span className="mono tnum t-xs muted" style={{ minWidth: 44, textAlign: 'right' }}>{(b.weight * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PLATFORM SUMMARY CARDS */}
      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-header">
          <span>BREAKDOWN · สรุปแต่ละแพลตฟอร์ม</span>
          <span className="right">CLICK เพื่อดูรายละเอียด</span>
        </div>
        <div className="grid cols-3" style={{ padding: 14, gap: 12 }}>
          {summary.buckets.map((b) => (
            <div
              key={b.bucket}
              onClick={() => onNavigate('platform:' + b.bucket)}
              style={{ border: '1px solid var(--border)', padding: 14, cursor: 'pointer', background: 'var(--surface-2)', borderLeft: `3px solid ${b.color}`, transition: 'border-color 0.1s' }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border-bold)'; e.currentTarget.style.borderLeftColor = b.color; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.borderLeftColor = b.color; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="mono t-xs caps muted-2">{b.bucket}</span>
                <span className="mono t-xs muted">{b.holdings.length} สินทรัพย์</span>
              </div>
              <div style={{ fontSize: 11, marginBottom: 10, color: 'var(--text)' }}>{b.label}</div>
              <div className="mono tnum" style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.1 }}>{fmtTHB(b.value, 0)}</div>
              <div style={{ marginTop: 6 }}>
                <PLBlock value={b.pl} pct={b.plPct} size="sm" />
              </div>
              <div style={{ marginTop: 10 }}>
                <MiniBar
                  segments={b.holdings.map((h, i) => ({
                    label: h.ticker,
                    value: h.currentValueTHB,
                    color: `hsl(${(i * 47) % 360}, 50%, 60%)`,
                  }))}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* TOP HOLDINGS + RECENT */}
      <div className="grid cols-12">
        <div className="panel span-7">
          <div className="panel-header">
            <span>TOP HOLDINGS · สินทรัพย์ที่มีอยู่</span>
            <span className="right">{summary.activeHoldings.length} TOTAL</span>
          </div>
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>SYMBOL</th>
                  <th>PLATFORM</th>
                  <th className="right">จำนวน</th>
                  <th className="right">ต้นทุน</th>
                  <th className="right">มูลค่า</th>
                  <th className="right">P/L</th>
                  <th className="right">TREND 30D</th>
                </tr>
              </thead>
              <tbody>
                {summary.activeHoldings.slice(0, 8).map((h) => {
                  const spark = sparklineSeries(h.asset_type, h.ticker, 30, prices);
                  const meta = BUCKET_META[platformBucket(h)];
                  return (
                    <tr key={h.key} className="row" onClick={() => onPickHolding(h)}>
                      <td>
                        <div className="ticker">{h.ticker}</div>
                        <div className="t-xs muted-2" style={{ fontSize: 10 }}>
                          {(MARKET_PRICES[h.ticker]?.name || '').slice(0, 28)}
                        </div>
                      </td>
                      <td>
                        <span className={`platform-dot ${meta?.cls}`} style={{ marginRight: 6 }} />
                        <span className="t-xs mono">{h.platform}</span>
                      </td>
                      <td className="right mono tnum">{fmtTHB(h.currentQty, h.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                      <td className="right mono tnum muted">{fmtTHB(h.costBasisTHB, 0)}</td>
                      <td className="right mono tnum">{fmtTHB(h.currentValueTHB, 0)}</td>
                      <td className="right"><PLBlock value={h.unrealizedPL} pct={h.unrealizedPLPct} size="sm" /></td>
                      <td className="right"><div style={{ display: 'inline-block' }}><Sparkline data={spark} /></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel span-5">
          <div className="panel-header">
            <span>RECENT ACTIVITY · ธุรกรรมล่าสุด</span>
            <button className="btn ghost sm" onClick={() => onNavigate('transactions')}>ดูทั้งหมด →</button>
          </div>
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>ASSET</th>
                  <th className="right">QTY</th>
                  <th className="right">มูลค่า THB</th>
                </tr>
              </thead>
              <tbody>
                {recentTxns.map((t) => (
                  <tr key={t.id}>
                    <td className="mono t-xs">{fmtDateShort(t.date)}</td>
                    <td>
                      <span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`} style={{ marginRight: 6 }}>{t.type}</span>
                      <span className="ticker">{t.ticker}</span>
                    </td>
                    <td className="right mono tnum">{fmtTHB(t.quantity, t.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                    <td className="right mono tnum">{fmtTHB(txnTHB(t), 0)}</td>
                  </tr>
                ))}
                {recentTxns.length === 0 && (
                  <tr><td colSpan="4" className="empty muted-2">ยังไม่มีธุรกรรม</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
