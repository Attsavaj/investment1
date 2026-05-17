// ============================================================
// VIEW · 05 — API Documentation (live "Try it now" against backend).
// ============================================================

import { useState } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { api } from '../lib/api.js';

export function ApiDocsView() {
  const { token, regenerateToken, transactions, refresh, toast } = useStore();
  const [tab, setTab] = useState('POST /api/transaction');
  const [tryReq, setTryReq] = useState({});
  const [tryRes, setTryRes] = useState(null);
  const [busy, setBusy] = useState(false);

  async function regen() {
    if (!confirm('สร้าง token ใหม่ — token เก่าจะใช้งานไม่ได้อีก')) return;
    await regenerateToken();
    toast({ msg: 'สร้าง token ใหม่เรียบร้อย', kind: 'info' });
  }

  const endpoints = [
    {
      key: 'POST /api/transaction',
      method: 'POST',
      path: '/api/transaction',
      desc: 'บันทึกธุรกรรมใหม่ลงในระบบ',
      body: {
        platform: 'BITKUB',
        asset_type: 'CRYPTO',
        ticker: 'BTC',
        quantity: 0.001,
        price: 2_500_000,
        fee: 25,
        tax: 0,
        date: new Date().toISOString().slice(0, 10),
        type: 'BUY',
      },
    },
    {
      key: 'GET /api/portfolio/summary',
      method: 'GET',
      path: '/api/portfolio/summary',
      desc: 'ดึงข้อมูลสรุปพอร์ต — มูลค่ารวม, P/L, สัดส่วน',
      body: null,
    },
    {
      key: 'GET /api/transactions',
      method: 'GET',
      path: '/api/transactions?platform=DIME&limit=50',
      desc: 'ดึงรายการธุรกรรมทั้งหมด · filter ด้วย platform และ limit',
      body: null,
    },
    {
      key: 'PUT /api/transaction/:id',
      method: 'PUT',
      path: '/api/transaction/{id}',
      desc: 'แก้ไขธุรกรรมที่บันทึกแล้ว',
      body: { quantity: 0.002, price: 2_510_000 },
    },
    {
      key: 'DELETE /api/transaction/:id',
      method: 'DELETE',
      path: '/api/transaction/{id}',
      desc: 'ลบธุรกรรม',
      body: null,
    },
  ];

  async function tryIt(ep) {
    const id = transactions[0]?.id || 't_example';
    let path = ep.path;
    if (path.includes('{id}')) path = path.replace('{id}', id);
    setBusy(true);
    setTryReq({ method: ep.method, path, body: ep.body, ep: ep.key });
    try {
      const res = await api.rawRequest(ep.method, path, ep.body, token);
      setTryRes(res);
      // POST / PUT / DELETE mutate the backend — keep the UI in sync.
      if (ep.method !== 'GET' && res.status >= 200 && res.status < 300) {
        await refresh();
        toast({ msg: `${ep.method} สำเร็จ — ข้อมูลถูกอัปเดตแล้ว`, kind: 'info' });
      }
    } finally {
      setBusy(false);
    }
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
          <div className="page-sub muted t-sm">5 endpoints · Bearer token authentication · JSON request/response · http://localhost:3000</div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-header">
          <span>API KEY · Bearer Token</span>
          <span className="right">เก็บใน SQLite ของ backend</span>
        </div>
        <div style={{ padding: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="input-group" style={{ flex: 1, minWidth: 280 }}>
            <input className="input mono" value={token} readOnly />
            <div className="addon">SECRET</div>
          </div>
          <button
            className="btn"
            onClick={() => {
              navigator.clipboard.writeText(token);
              toast({ msg: 'คัดลอก token เรียบร้อย', kind: 'info' });
            }}
          >
            📋 Copy
          </button>
          <button className="btn danger" onClick={regen}>↻ Regenerate</button>
        </div>
        <div style={{ padding: '0 14px 14px', fontSize: 11 }} className="muted-2 mono">
          ส่ง token นี้ใน header ของทุก request: <span className="amber">Authorization: Bearer {token.slice(0, 12)}...</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 14, borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
        {endpoints.map((ep) => (
          <button
            key={ep.key}
            className={'btn ghost' + (tab === ep.key ? ' active' : '')}
            onClick={() => {
              setTab(ep.key);
              setTryRes(null);
            }}
            style={{
              borderBottom: tab === ep.key ? '2px solid var(--amber)' : '2px solid transparent',
              borderRadius: 0,
              padding: '8px 12px',
              color: tab === ep.key ? 'var(--text)' : 'var(--text-2)',
              whiteSpace: 'nowrap',
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: 12,
            }}
          >
            <span className={`method ${ep.method}`} style={{ marginRight: 6 }}>{ep.method}</span>
            {ep.path.replace(/\{id\}/, ':id').split('?')[0]}
          </button>
        ))}
      </div>

      {endpoints
        .filter((ep) => ep.key === tab)
        .map((ep) => (
          <div key={ep.key} className="endpoint">
            <div className="endpoint-head">
              <span className={`method ${ep.method}`}>{ep.method}</span>
              <span style={{ flex: 1 }}>{ep.path}</span>
              <button className="btn primary sm" onClick={() => tryIt(ep)} disabled={busy}>
                {busy && tryReq.ep === ep.key ? '… กำลังเรียก' : '▶ Try it now'}
              </button>
            </div>
            <div className="endpoint-body">
              <p style={{ marginBottom: 14 }}>{ep.desc}</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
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

                <div>
                  <div className="caps t-xs mono muted-2" style={{ marginBottom: 6 }}>RESPONSE</div>
                  {tryRes && tryReq.ep === ep.key ? (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <span
                          className="tag"
                          style={{
                            color: tryRes.status >= 200 && tryRes.status < 300 ? 'var(--pos)' : 'var(--neg)',
                            borderColor: tryRes.status >= 200 && tryRes.status < 300 ? 'var(--pos)' : 'var(--neg)',
                          }}
                        >
                          {tryRes.status}
                        </span>
                        <span className="t-xs mono muted">{tryRes.status >= 200 && tryRes.status < 300 ? 'OK' : 'ERROR'}</span>
                      </div>
                      <pre className="code" style={{ maxHeight: 400 }}>{JSON.stringify(tryRes.body, null, 2)}</pre>
                    </div>
                  ) : (
                    <div className="empty t-xs muted-2" style={{ padding: 30 }}>
                      กด <strong>Try it now</strong> เพื่อทดสอบ endpoint นี้กับ backend จริง
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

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
              <tr>
                <td><span className="tag" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>400</span></td>
                <td>request ไม่ถูกต้อง</td>
                <td className="mono t-xs">"จำนวน (quantity) ต้องเป็นตัวเลขมากกว่า 0"</td>
              </tr>
              <tr>
                <td><span className="tag" style={{ color: 'var(--neg)', borderColor: 'var(--neg)' }}>401</span></td>
                <td>ไม่ได้ส่ง token หรือ token ผิด</td>
                <td className="mono t-xs">"ไม่ได้รับอนุญาต — Authorization header ต้องเป็น `Bearer &lt;token&gt;`"</td>
              </tr>
              <tr>
                <td><span className="tag" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>404</span></td>
                <td>ไม่พบ endpoint หรือ id</td>
                <td className="mono t-xs">"ไม่พบธุรกรรม"</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
