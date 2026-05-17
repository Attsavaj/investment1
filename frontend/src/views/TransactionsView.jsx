// ============================================================
// VIEW · 02 — Transactions (search / filter / sort / edit / delete).
// ============================================================

import { useState, useMemo } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { fmtTHB } from '../lib/format.js';
import { BUCKET_META } from '../lib/market-data.js';
import { txnTHB, platformBucket, holdingKey, downloadCSV } from '../lib/portfolio.js';

export function TransactionsView({ initialFilter, onPickHolding, onAdd, onEdit }) {
  const { transactions, deleteTxn, toast } = useStore();
  const [q, setQ] = useState('');
  const [platform, setPlatform] = useState(initialFilter?.platform || 'ALL');
  const [type, setType] = useState('ALL');
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    let list = transactions;
    if (platform !== 'ALL') {
      list = list.filter((t) => {
        if (platform === 'DIME-TH') return t.platform === 'DIME' && t.asset_type === 'TH_STOCK';
        if (platform === 'DIME-US') return t.platform === 'DIME' && t.asset_type === 'US_STOCK';
        if (platform === 'DIME-GOLD') return t.platform === 'DIME' && t.asset_type === 'GOLD';
        return t.platform === platform;
      });
    }
    if (type !== 'ALL') list = list.filter((t) => t.type === type);
    if (q) {
      const Q = q.trim().toUpperCase();
      list = list.filter((t) => t.ticker.includes(Q) || t.platform.includes(Q));
    }
    list = [...list].sort((a, b) => {
      const k = sort.key;
      let av = a[k];
      let bv = b[k];
      if (k === 'total') {
        av = txnTHB(a);
        bv = txnTHB(b);
      }
      if (typeof av === 'string') return sort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sort.dir === 'asc' ? av - bv : bv - av;
    });
    return list;
  }, [transactions, q, platform, type, sort]);

  function changeSort(key) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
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

  async function doDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteTxn(confirmDelete.id);
      toast({ msg: 'ลบธุรกรรมเรียบร้อย', kind: 'info' });
    } catch (e) {
      toast({ msg: e.message, kind: 'err' });
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">SCREEN · 02 TRANSACTIONS</div>
          <div className="page-heading">ธุรกรรมทั้งหมด</div>
          <div className="page-sub muted t-sm">
            แสดง <span className="mono">{filtered.length}</span> จาก <span className="mono">{transactions.length}</span> ธุรกรรม
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => downloadCSV(transactions)}>Export CSV</button>
          <button className="btn primary" onClick={onAdd}>+ เพิ่มธุรกรรม</button>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div style={{ padding: 12, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <span className="mono" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: 11 }}>⌕</span>
            <input className="input mono" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา ticker หรือแพลตฟอร์ม..." style={{ paddingLeft: 28 }} />
          </div>
          <select className="select" value={platform} onChange={(e) => setPlatform(e.target.value)} style={{ maxWidth: 220 }}>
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
              {filtered.map((t) => {
                const meta = BUCKET_META[platformBucket(t)];
                return (
                  <tr key={t.id}>
                    <td className="mono t-xs">{t.date}</td>
                    <td><span className={`tag ${t.type === 'BUY' ? 'buy' : 'sell'}`}>{t.type}</span></td>
                    <td>
                      <a
                        className="ticker"
                        style={{ cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textDecorationColor: 'var(--text-3)' }}
                        onClick={() => onPickHolding({ key: holdingKey(t), platform: t.platform, asset_type: t.asset_type, ticker: t.ticker })}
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
                    <td className="right mono tnum" style={{ fontWeight: 500 }}>{fmtTHB(txnTHB(t), 2)}</td>
                    <td className="right">
                      <button className="btn ghost sm" onClick={() => onEdit(t)} title="แก้ไข">✎</button>
                      <button className="btn ghost sm" style={{ color: 'var(--neg)' }} onClick={() => setConfirmDelete(t)} title="ลบ">🗑</button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="10" className="empty">
                    <div className="ico">∅</div>
                    ไม่มีธุรกรรมที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDelete && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setConfirmDelete(null)}>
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
              <button className="btn" onClick={() => setConfirmDelete(null)} disabled={deleting}>ยกเลิก</button>
              <button className="btn danger" onClick={doDelete} disabled={deleting}>{deleting ? 'กำลังลบ…' : 'ลบธุรกรรม'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
