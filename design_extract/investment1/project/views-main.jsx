// ============================================================
// VIEWS — Dashboard + Transactions
// Exports: window.Dashboard, window.TransactionsView
// ============================================================

// ============================================================
// SHARED HELPERS
// ============================================================
function PLBlock({ value, pct, size = 'md', noPct }) {
  const pos = value >= 0;
  const cls = pos ? 'pos' : 'neg';
  const sign = pos ? '+' : '−';
  const sizes = { sm: 12, md: 14, lg: 20 };
  return (
    <span className={`mono tnum ${cls}`} style={{ fontSize: sizes[size], fontWeight: 500 }}>
      {sign}{fmtTHB(Math.abs(value), 2)}
      {!noPct && pct != null && (
        <span className="t-xs" style={{ marginLeft: 6, opacity: 0.85 }}>
          ({pos ? '+' : '−'}{Math.abs(pct).toFixed(2)}%)
        </span>
      )}
    </span>
  );
}

function PlatformBadge({ bucket }) {
  const meta = window.store.BUCKET_META[bucket];
  if (!meta) return <span className="tag mono">{bucket}</span>;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span className={`platform-dot ${meta.cls}`} />
      <span className="mono t-xs">{meta.label}</span>
    </span>
  );
}

// ============================================================
// DASHBOARD
// ============================================================
function Dashboard({ onNavigate, onAdd, onPickHolding }) {
  const [timeframe, setTimeframe] = useState(90);
  const summary = useMemo(() => window.store.portfolioSummary(), [window.__rev]);
  const series = useMemo(() => window.store.portfolioTimeSeries(timeframe), [timeframe, window.__rev]);

  const allTxns = window.store.getAll();
  const recentTxns = allTxns.slice(0, 10);

  const segments = summary.buckets.map(b => ({
    label: b.label,
    value: b.value,
    color: b.color,
  }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">SCREEN · 01 DASHBOARD</div>
          <div className="page-heading">ภาพรวมพอร์ตการลงทุน</div>
          <div className="page-sub muted t-sm">
            <span className="mono">{summary.activeHoldings.length}</span> สินทรัพย์ ·{' '}
            <span className="mono">{summary.txnCount}</span> ธุรกรรม ·{' '}
            อัปเดต {fmtDateThai(new Date().toISOString().slice(0,10))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => window.store.downloadCSV()}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M8 1v10m0 0L4 7m4 4l4-4M2 13v2h12v-2" stroke="currentColor" strokeWidth="1.4"/></svg>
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

      {/* MAIN GRID — chart + donut */}
      <div className="grid cols-12" style={{ marginBottom: 14 }}>
        {/* Portfolio chart */}
        <div className="panel span-8">
          <div className="panel-header">
            <span>PORTFOLIO PERFORMANCE · มูลค่ารวมตามเวลา</span>
            <div className="seg-control">
              {[30, 90, 180, 365].map(d => (
                <button key={d} className={timeframe === d ? 'active' : ''} onClick={() => setTimeframe(d)}>
                  {d}D
                </button>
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
              ราคาในกราฟเป็นการจำลอง · ข้อมูลจริงจาก {fmtDateShort(series[0].date)} ถึง {fmtDateShort(series[series.length-1].date)}
            </div>
          </div>
        </div>

        {/* Donut allocation */}
        <div className="panel span-4">
          <div className="panel-header">
            <span>ALLOCATION · สัดส่วนพอร์ต</span>
            <span className="right">{summary.buckets.length} GROUPS</span>
          </div>
          <div style={{ padding: 16, display: 'grid', placeItems: 'center' }}>
            <Donut segments={segments} size={220} thickness={32} />
          </div>
          <div style={{ borderTop: '1px solid var(--border)' }}>
            {summary.buckets.map(b => (
              <div key={b.bucket} style={{
                display: 'grid', gridTemplateColumns: '12px 1fr auto auto',
                gap: 8, alignItems: 'center',
                padding: '8px 14px',
                borderBottom: '1px solid var(--border-soft)',
                cursor: 'pointer',
              }}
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
          {summary.buckets.map(b => (
            <div key={b.bucket}
              onClick={() => onNavigate('platform:' + b.bucket)}
              style={{
                border: '1px solid var(--border)',
                padding: 14,
                cursor: 'pointer',
                background: 'var(--surface-2)',
                borderLeft: `3px solid ${b.color}`,
                transition: 'transform 0.1s, border-color 0.1s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-bold)'; e.currentTarget.style.borderLeftColor = b.color; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.borderLeftColor = b.color; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="mono t-xs caps muted-2">{b.bucket}</span>
                <span className="mono t-xs muted">{b.holdings.length} สินทรัพย์</span>
              </div>
              <div style={{ fontSize: 11, marginBottom: 10, color: 'var(--text)' }}>{b.label}</div>
              <div className="mono tnum" style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.1 }}>
                {fmtTHB(b.value, 0)}
              </div>
              <div style={{ marginTop: 6 }}>
                <PLBlock value={b.pl} pct={b.plPct} size="sm" />
              </div>
              <div style={{ marginTop: 10 }}>
                <MiniBar segments={b.holdings.map((h, i) => ({
                  label: h.ticker,
                  value: h.currentValueTHB,
                  color: `hsl(${(i * 47) % 360}, 50%, 60%)`,
                }))} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* TOP HOLDINGS + RECENT TXNS */}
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
                {summary.activeHoldings.slice(0, 8).map(h => {
                  const spark = window.store.sparklineSeries(h.asset_type, h.ticker, 30);
                  const meta = window.store.BUCKET_META[window.store.platformBucket(h)];
                  return (
                    <tr key={h.key} className="row" onClick={() => onPickHolding(h)}>
                      <td>
                        <div className="ticker">{h.ticker}</div>
                        <div className="t-xs muted-2" style={{ fontSize: 10 }}>
                          {(window.MARKET_PRICES[h.ticker]?.name || '').slice(0, 28)}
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
                {recentTxns.map(t => {
                  const total = window.store.txnTHB(t);
                  return (
                    <tr key={t.id}>
                      <td className="mono t-xs">{fmtDateShort(t.date)}</td>
                      <td>
                        <span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`} style={{ marginRight: 6 }}>{t.type}</span>
                        <span className="ticker">{t.ticker}</span>
                      </td>
                      <td className="right mono tnum">{fmtTHB(t.quantity, t.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                      <td className="right mono tnum">{fmtTHB(total, 0)}</td>
                    </tr>
                  );
                })}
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

// ============================================================
// TRANSACTIONS VIEW
// ============================================================
function TransactionsView({ initialFilter, onPickHolding, onAdd, onEdit }) {
  const [q, setQ] = useState('');
  const [platform, setPlatform] = useState(initialFilter?.platform || 'ALL');
  const [type, setType] = useState('ALL');
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [_rev, force] = useState(0);

  const all = window.store.getAll();
  const filtered = useMemo(() => {
    let list = all;
    if (platform !== 'ALL') {
      list = list.filter(t => {
        if (platform === 'DIME-TH')   return t.platform === 'DIME' && t.asset_type === 'TH_STOCK';
        if (platform === 'DIME-US')   return t.platform === 'DIME' && t.asset_type === 'US_STOCK';
        if (platform === 'DIME-GOLD') return t.platform === 'DIME' && t.asset_type === 'GOLD';
        return t.platform === platform;
      });
    }
    if (type !== 'ALL') list = list.filter(t => t.type === type);
    if (q) {
      const Q = q.trim().toUpperCase();
      list = list.filter(t => t.ticker.includes(Q) || t.platform.includes(Q));
    }
    list = [...list].sort((a, b) => {
      const k = sort.key;
      let av = a[k], bv = b[k];
      if (k === 'total') { av = window.store.txnTHB(a); bv = window.store.txnTHB(b); }
      if (typeof av === 'string') return sort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sort.dir === 'asc' ? av - bv : bv - av;
    });
    return list;
  }, [all, q, platform, type, sort, _rev]);

  function changeSort(key) {
    setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' });
  }
  function SortHeader({ k, children, align }) {
    const active = sort.key === k;
    return (
      <th className={align} style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => changeSort(k)}>
        {children}
        <span style={{ marginLeft: 4, color: active ? 'var(--text)' : 'var(--text-3)' }}>
          {active ? (sort.dir === 'asc' ? '▲' : '▼') : '⇅'}
        </span>
      </th>
    );
  }

  function doDelete() {
    if (!confirmDelete) return;
    window.store.remove(confirmDelete.id);
    setConfirmDelete(null);
    force(x => x + 1);
    window.__toast && window.__toast({ msg: 'ลบธุรกรรมเรียบร้อย', kind: 'info' });
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">SCREEN · 02 TRANSACTIONS</div>
          <div className="page-heading">ธุรกรรมทั้งหมด</div>
          <div className="page-sub muted t-sm">
            แสดง <span className="mono">{filtered.length}</span> จาก <span className="mono">{all.length}</span> ธุรกรรม
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => window.store.downloadCSV()}>Export CSV</button>
          <button className="btn primary" onClick={onAdd}>+ เพิ่มธุรกรรม</button>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div style={{ padding: 12, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: 11 }} className="mono">⌕</span>
            <input className="input mono" value={q} onChange={e => setQ(e.target.value)} placeholder="ค้นหา ticker หรือแพลตฟอร์ม..." style={{ paddingLeft: 28 }} />
          </div>
          <select className="select" value={platform} onChange={e => setPlatform(e.target.value)} style={{ maxWidth: 220 }}>
            <option value="ALL">ทุกแพลตฟอร์ม</option>
            <option value="DIME-TH">DIME · หุ้นไทย</option>
            <option value="DIME-US">DIME · หุ้นเมกา</option>
            <option value="DIME-GOLD">DIME · ทอง</option>
            <option value="WEATHX">WEATHX · ETF</option>
            <option value="GOLDNOW">GOLDNOW · ทอง</option>
            <option value="BITKUB">BITKUB · Crypto</option>
          </select>
          <div className="seg-control">
            <button className={type === 'ALL' ? 'active' : ''} onClick={() => setType('ALL')}>ทั้งหมด</button>
            <button className={type === 'BUY' ? 'active buy' : ''} onClick={() => setType('BUY')}>BUY</button>
            <button className={type === 'SELL' ? 'active sell' : ''} onClick={() => setType('SELL')}>SELL</button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <SortHeader k="date">DATE</SortHeader>
                <th>TYPE</th>
                <th>SYMBOL</th>
                <th>PLATFORM</th>
                <SortHeader k="quantity" align="right">QTY</SortHeader>
                <SortHeader k="price" align="right">PRICE</SortHeader>
                <th className="right">FX</th>
                <th className="right">FEE+TAX</th>
                <SortHeader k="total" align="right">TOTAL THB</SortHeader>
                <th style={{ width: 90 }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => {
                const bucket = window.store.platformBucket(t);
                const meta = window.store.BUCKET_META[bucket];
                const total = window.store.txnTHB(t);
                return (
                  <tr key={t.id}>
                    <td className="mono t-xs">{t.date}</td>
                    <td><span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`}>{t.type}</span></td>
                    <td>
                      <a className="ticker" style={{ cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textDecorationColor: 'var(--text-3)' }}
                         onClick={() => onPickHolding({ key: window.store.holdingKey(t), platform: t.platform, asset_type: t.asset_type, ticker: t.ticker })}
                      >
                        {t.ticker}
                      </a>
                    </td>
                    <td>
                      <span className={`platform-dot ${meta?.cls}`} style={{ marginRight: 6 }} />
                      <span className="mono t-xs">{meta?.label || t.platform}</span>
                    </td>
                    <td className="right mono tnum">{fmtTHB(t.quantity, t.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                    <td className="right mono tnum">{fmtTHB(t.price, 2)}</td>
                    <td className="right mono tnum muted">{t.fx_rate ? fmtTHB(t.fx_rate, 2) : '—'}</td>
                    <td className="right mono tnum muted">{fmtTHB((t.fee || 0) + (t.tax || 0), 0)}</td>
                    <td className="right mono tnum" style={{ fontWeight: 500 }}>{fmtTHB(total, 2)}</td>
                    <td className="right">
                      <button className="btn ghost sm" onClick={() => onEdit(t)} title="แก้ไข">✎</button>
                      <button className="btn ghost sm" style={{ color: 'var(--neg)' }} onClick={() => setConfirmDelete(t)} title="ลบ">🗑</button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="10" className="empty">
                  <div className="ico">∅</div>
                  ไม่มีธุรกรรมที่ตรงกับเงื่อนไข
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDelete && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setConfirmDelete(null)}>
          <div className="modal" style={{ width: 'min(440px, 96vw)' }}>
            <div className="modal-header">
              <div className="modal-title">ยืนยันการลบธุรกรรม</div>
              <button className="icon-btn" onClick={() => setConfirmDelete(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="t-sm">
                คุณกำลังจะลบธุรกรรม <strong className="mono">{confirmDelete.ticker}</strong>{' '}
                <span className={`tag ${confirmDelete.type === 'BUY' ? 'buy' : 'sell'}`}>{confirmDelete.type}</span>{' '}
                จำนวน <span className="mono">{fmtTHB(confirmDelete.quantity, 2)}</span> หน่วย วันที่ <span className="mono">{confirmDelete.date}</span>
              </div>
              <div className="t-xs muted-2 mono" style={{ marginTop: 10 }}>การลบจะไม่สามารถยกเลิกได้</div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setConfirmDelete(null)}>ยกเลิก</button>
              <button className="btn danger" onClick={doDelete}>ลบธุรกรรม</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { Dashboard, TransactionsView, PLBlock, PlatformBadge });
