// ============================================================
// VIEWS — Platform, AssetDetail, ApiDocs, Settings
// Exports: window.PlatformView, window.AssetDetailView, window.ApiDocsView, window.SettingsView
// ============================================================

// ============================================================
// PLATFORM VIEW
// ============================================================
function PlatformView({ bucket, onPickHolding, onAdd, onNavigate }) {
  const meta = window.store.BUCKET_META[bucket];
  const summary = useMemo(() => window.store.portfolioSummary(), [window.__rev]);
  const bucketData = summary.buckets.find(b => b.bucket === bucket);
  const allTxns = window.store.getAll().filter(t => window.store.platformBucket(t) === bucket);

  if (!meta) return <div className="page"><div className="empty">ไม่พบแพลตฟอร์ม</div></div>;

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

      {/* KPIs */}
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

      {/* HOLDINGS TABLE */}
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
            {holdings.map(h => {
              const spark = window.store.sparklineSeries(h.asset_type, h.ticker, 30);
              const mkt = window.MARKET_PRICES[h.ticker] || {};
              const unit = h.asset_type === 'CRYPTO' ? 'เหรียญ' :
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
              <tr><td colSpan="8" className="empty">
                <div className="ico">∅</div>
                ยังไม่มีสินทรัพย์ในแพลตฟอร์มนี้
                <div style={{ marginTop: 16 }}>
                  <button className="btn primary" onClick={() => onAdd(bucket)}>+ เพิ่มธุรกรรมแรก</button>
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* All transactions for this platform */}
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
              {allTxns.map(t => (
                <tr key={t.id}>
                  <td className="mono t-xs">{t.date}</td>
                  <td><span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`}>{t.type}</span></td>
                  <td className="ticker">{t.ticker}</td>
                  <td className="right mono tnum">{fmtTHB(t.quantity, t.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                  <td className="right mono tnum">{fmtTHB(t.price, 2)}</td>
                  <td className="right mono tnum">{fmtTHB(window.store.txnTHB(t), 2)}</td>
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

// ============================================================
// ASSET DETAIL VIEW
// ============================================================
function AssetDetailView({ holding, onNavigate, onAdd, onEdit }) {
  const summary = useMemo(() => window.store.portfolioSummary(), [window.__rev]);
  const h = summary.holdings.find(x => x.key === holding.key) || summary.holdings.find(x =>
    x.platform === holding.platform && x.asset_type === holding.asset_type && x.ticker === holding.ticker
  );

  if (!h) return <div className="page"><div className="empty">ไม่พบสินทรัพย์</div></div>;

  const mkt = window.MARKET_PRICES[h.ticker] || {};
  const bucket = window.store.platformBucket(h);
  const meta = window.store.BUCKET_META[bucket];
  const spark = window.store.sparklineSeries(h.asset_type, h.ticker, 90);
  const series = spark.map((v, i) => ({
    date: (() => { const d = new Date(); d.setDate(d.getDate() - (spark.length - 1 - i)); return d.toISOString().slice(0, 10); })(),
    value: h.currentQty * v,
    cost: h.costBasisTHB,
  }));
  const unit = h.asset_type === 'CRYPTO' ? 'เหรียญ' :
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

      {/* Price + KPI strip */}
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
            {fmtPct(h.unrealizedPLPct)}{h.realizedPL !== 0 && <span className="muted-2 t-xs"> · REALIZED {fmtSigned(h.realizedPL, 0)}</span>}
          </div>
        </div>
      </div>

      {/* Chart + buy/sell stats */}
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

      {/* Transaction history */}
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
            {h.txns.slice().reverse().map(t => (
              <tr key={t.id}>
                <td className="mono t-xs">{t.date}</td>
                <td><span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`}>{t.type}</span></td>
                <td className="right mono tnum">{fmtTHB(t.quantity, h.asset_type === 'CRYPTO' ? 4 : 2)}</td>
                <td className="right mono tnum">{fmtTHB(t.price, 2)}</td>
                <td className="right mono tnum muted">{t.fx_rate ? fmtTHB(t.fx_rate, 2) : '—'}</td>
                <td className="right mono tnum muted">{fmtTHB((t.fee || 0) + (t.tax || 0), 2)}</td>
                <td className="right mono tnum">{fmtTHB(window.store.txnTHB(t), 2)}</td>
                <td className="right"><button className="btn ghost sm" onClick={() => onEdit(t)}>✎</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================
// API DOCS
// ============================================================
function ApiDocsView() {
  const [token, setToken] = useState(window.store.getToken());
  const [tab, setTab] = useState('POST /api/transaction');
  const [tryReq, setTryReq] = useState({});
  const [tryRes, setTryRes] = useState(null);

  function regen() {
    if (!confirm('สร้าง token ใหม่ — token เก่าจะใช้งานไม่ได้อีก')) return;
    setToken(window.store.regenerateToken());
  }

  const endpoints = [
    {
      key: 'POST /api/transaction',
      method: 'POST', path: '/api/transaction',
      desc: 'บันทึกธุรกรรมใหม่ลงในระบบ',
      body: {
        platform: 'BITKUB',
        asset_type: 'CRYPTO',
        ticker: 'BTC',
        quantity: 0.001,
        price: 2_500_000,
        fee: 25,
        tax: 0,
        date: new Date().toISOString().slice(0,10),
        type: 'BUY',
      },
    },
    {
      key: 'GET /api/portfolio/summary',
      method: 'GET', path: '/api/portfolio/summary',
      desc: 'ดึงข้อมูลสรุปพอร์ต — มูลค่ารวม, P/L, สัดส่วน',
      body: null,
    },
    {
      key: 'GET /api/transactions',
      method: 'GET', path: '/api/transactions?platform=DIME&limit=50',
      desc: 'ดึงรายการธุรกรรมทั้งหมด · filter ด้วย platform และ limit',
      body: null,
    },
    {
      key: 'PUT /api/transaction/:id',
      method: 'PUT', path: '/api/transaction/{id}',
      desc: 'แก้ไขธุรกรรมที่บันทึกแล้ว',
      body: { quantity: 0.002, price: 2_510_000 },
    },
    {
      key: 'DELETE /api/transaction/:id',
      method: 'DELETE', path: '/api/transaction/{id}',
      desc: 'ลบธุรกรรม',
      body: null,
    },
  ];

  function tryIt(ep) {
    const id = window.store.getAll()[0]?.id || 't_example';
    let path = ep.path;
    if (path.includes('{id}')) path = path.replace('{id}', id);
    const res = window.store.mockApi(ep.method, path, ep.body, { Authorization: 'Bearer ' + token });
    setTryReq({ method: ep.method, path, body: ep.body, ep: ep.key });
    setTryRes(res);
  }

  function buildCurl(ep) {
    const base = 'http://localhost:3000';
    let path = ep.path;
    if (path.includes('{id}')) path = path.replace('{id}', 't_xxxx');
    let cmd = `curl -X ${ep.method} ${base}${path} \\\n  -H "Authorization: Bearer ${token}"`;
    if (ep.body) {
      cmd += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(ep.body, null, 2).replace(/\n/g, '\n  ')}'`;
    }
    return cmd;
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">SCREEN · 05 API DOCUMENTATION</div>
          <div className="page-heading">REST API สำหรับ OpenClaw</div>
          <div className="page-sub muted t-sm">5 endpoints · Bearer token authentication · JSON request/response</div>
        </div>
      </div>

      {/* Token panel */}
      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-header">
          <span>API KEY · Bearer Token</span>
          <span className="right">เก็บใน localStorage ของเครื่องนี้</span>
        </div>
        <div style={{ padding: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="input-group" style={{ flex: 1, minWidth: 280 }}>
            <input className="input mono" value={token} readOnly />
            <div className="addon">SECRET</div>
          </div>
          <button className="btn" onClick={() => { navigator.clipboard.writeText(token); window.__toast && window.__toast({ msg: 'คัดลอก token เรียบร้อย', kind: 'info' }); }}>📋 Copy</button>
          <button className="btn danger" onClick={regen}>↻ Regenerate</button>
        </div>
        <div style={{ padding: '0 14px 14px', fontSize: 11 }} className="muted-2 mono">
          ส่ง token นี้ใน header ของทุก request: <span className="amber">Authorization: Bearer {token.slice(0, 12)}...</span>
        </div>
      </div>

      {/* Endpoint tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14, borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
        {endpoints.map(ep => (
          <button key={ep.key}
            className={'btn ghost' + (tab === ep.key ? ' active' : '')}
            onClick={() => { setTab(ep.key); setTryRes(null); }}
            style={{
              borderBottom: tab === ep.key ? '2px solid var(--amber)' : '2px solid transparent',
              borderRadius: 0, padding: '8px 12px',
              color: tab === ep.key ? 'var(--text)' : 'var(--text-2)',
              whiteSpace: 'nowrap', fontFamily: 'IBM Plex Mono, monospace', fontSize: 12,
            }}>
            <span className={`method ${ep.method}`} style={{ marginRight: 6 }}>{ep.method}</span>
            {ep.path.replace(/\{id\}/, ':id').split('?')[0]}
          </button>
        ))}
      </div>

      {/* Active endpoint */}
      {endpoints.filter(ep => ep.key === tab).map(ep => (
        <div key={ep.key} className="endpoint">
          <div className="endpoint-head">
            <span className={`method ${ep.method}`}>{ep.method}</span>
            <span style={{ flex: 1 }}>{ep.path}</span>
            <button className="btn primary sm" onClick={() => tryIt(ep)}>▶ Try it now</button>
          </div>
          <div className="endpoint-body">
            <p style={{ marginBottom: 14 }}>{ep.desc}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {/* Request */}
              <div>
                <div className="caps t-xs mono muted-2" style={{ marginBottom: 6 }}>REQUEST · curl</div>
                <pre className="code">{buildCurl(ep)}</pre>

                {ep.body && (
                  <>
                    <div className="caps t-xs mono muted-2" style={{ margin: '14px 0 6px' }}>BODY · JSON</div>
                    <pre className="code">{JSON.stringify(ep.body, null, 2)}</pre>
                  </>
                )}
              </div>

              {/* Response */}
              <div>
                <div className="caps t-xs mono muted-2" style={{ marginBottom: 6 }}>RESPONSE</div>
                {tryRes && tryReq.ep === ep.key ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <span className="tag" style={{
                        color: tryRes.status < 300 ? 'var(--pos)' : 'var(--neg)',
                        borderColor: tryRes.status < 300 ? 'var(--pos)' : 'var(--neg)',
                      }}>{tryRes.status}</span>
                      <span className="t-xs mono muted">{tryRes.status < 300 ? 'OK' : 'ERROR'}</span>
                    </div>
                    <pre className="code" style={{ maxHeight: 400 }}>{JSON.stringify(tryRes.body, null, 2)}</pre>
                  </div>
                ) : (
                  <div className="empty t-xs muted-2" style={{ padding: 30 }}>
                    กด <strong>Try it now</strong> เพื่อทดสอบ endpoint นี้กับข้อมูลจริงในเครื่อง
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Error reference */}
      <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel-header"><span>ERROR REFERENCE · รูปแบบ error response</span></div>
        <div style={{ padding: 14 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 80 }}>STATUS</th>
                <th>เมื่อไหร่</th>
                <th>ข้อความตัวอย่าง</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><span className="tag" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>400</span></td><td>request ไม่ถูกต้อง</td><td className="mono t-xs">"จำนวน (quantity) ต้องเป็นตัวเลขมากกว่า 0"</td></tr>
              <tr><td><span className="tag" style={{ color: 'var(--neg)', borderColor: 'var(--neg)' }}>401</span></td><td>ไม่ได้ส่ง token หรือ token ผิด</td><td className="mono t-xs">"ไม่ได้รับอนุญาต — Authorization header ต้องเป็น `Bearer &lt;token&gt;`"</td></tr>
              <tr><td><span className="tag" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>404</span></td><td>ไม่พบ endpoint หรือ id</td><td className="mono t-xs">"ไม่พบธุรกรรม"</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SETTINGS
// ============================================================
function SettingsView({ onNavigate }) {
  const [_, force] = useState(0);
  function reseed() {
    if (!confirm('โหลด mock data ใหม่ทั้งหมด — ข้อมูลปัจจุบันจะถูกแทนที่')) return;
    window.store.reseed();
    force(x => x + 1);
    window.__toast && window.__toast({ msg: 'โหลดข้อมูลตัวอย่างเรียบร้อย' });
  }
  function clearAll() {
    if (!confirm('ลบข้อมูลทั้งหมดออกจากเครื่อง — ยืนยัน?')) return;
    window.store.clearAll();
    force(x => x + 1);
    window.__toast && window.__toast({ msg: 'ลบข้อมูลเรียบร้อย', kind: 'info' });
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">SCREEN · 06 SETTINGS</div>
          <div className="page-heading">การตั้งค่า</div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-header"><span>DATA · จัดการข้อมูล</span></div>
        <div style={{ padding: 14 }}>
          <div className="form-row">
            <div className="form-label">
              โหลดข้อมูลตัวอย่าง
              <span className="help">แทนที่ข้อมูลปัจจุบันด้วย mock data ชุดเดิม</span>
            </div>
            <div><button className="btn" onClick={reseed}>↻ Reset to mock data</button></div>
          </div>
          <div className="form-row">
            <div className="form-label">
              ล้างข้อมูลทั้งหมด
              <span className="help">ลบทุกธุรกรรมออกจากเครื่อง</span>
            </div>
            <div><button className="btn danger" onClick={clearAll}>🗑 Clear all transactions</button></div>
          </div>
          <div className="form-row">
            <div className="form-label">
              Export ข้อมูล
              <span className="help">ดาวน์โหลด transactions เป็น CSV/Excel</span>
            </div>
            <div><button className="btn" onClick={() => window.store.downloadCSV()}>↓ Download CSV</button></div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header"><span>ABOUT · เกี่ยวกับระบบ</span></div>
        <div style={{ padding: 14 }} className="t-sm">
          <p style={{ marginBottom: 10 }}><strong>INVESTMENT1</strong> — Personal Investment Portfolio Tracker</p>
          <p className="muted" style={{ marginBottom: 10 }}>
            ระบบติดตามการลงทุนส่วนตัวสำหรับ 6 ประเภทสินทรัพย์ ใน 4 แพลตฟอร์ม:
            DIME (หุ้นไทย / หุ้นเมกา / ทอง), WEATHX (ETF/กองทุน), GOLDNOW (ทองคำ), BITKUB (Crypto)
          </p>
          <p className="t-xs muted-2 mono">
            ข้อมูลทั้งหมดเก็บใน localStorage ของเบราว์เซอร์ — ไม่ส่งออกภายนอก
          </p>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { PlatformView, AssetDetailView, ApiDocsView, SettingsView });
