// ============================================================
// VIEW · 06 — Settings (reseed / clear / export).
// ============================================================

import { useState } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { downloadCSV } from '../lib/portfolio.js';

export function SettingsView() {
  const { transactions, reseed, clearAll, toast } = useStore();
  const [busy, setBusy] = useState(false);

  async function doReseed() {
    if (!confirm('โหลด mock data ใหม่ทั้งหมด — ข้อมูลปัจจุบันจะถูกแทนที่')) return;
    setBusy(true);
    try {
      await reseed();
      toast({ msg: 'โหลดข้อมูลตัวอย่างเรียบร้อย' });
    } catch (e) {
      toast({ msg: e.message, kind: 'err' });
    } finally {
      setBusy(false);
    }
  }

  async function doClear() {
    if (!confirm('ลบข้อมูลทั้งหมดออกจากฐานข้อมูล — ยืนยัน?')) return;
    setBusy(true);
    try {
      await clearAll();
      toast({ msg: 'ลบข้อมูลเรียบร้อย', kind: 'info' });
    } catch (e) {
      toast({ msg: e.message, kind: 'err' });
    } finally {
      setBusy(false);
    }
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
            <div><button className="btn" onClick={doReseed} disabled={busy}>↻ Reset to mock data</button></div>
          </div>
          <div className="form-row">
            <div className="form-label">
              ล้างข้อมูลทั้งหมด
              <span className="help">ลบทุกธุรกรรมออกจากฐานข้อมูล</span>
            </div>
            <div><button className="btn danger" onClick={doClear} disabled={busy}>🗑 Clear all transactions</button></div>
          </div>
          <div className="form-row">
            <div className="form-label">
              Export ข้อมูล
              <span className="help">ดาวน์โหลด transactions เป็น CSV/Excel</span>
            </div>
            <div><button className="btn" onClick={() => downloadCSV(transactions)}>↓ Download CSV</button></div>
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
            ข้อมูลเก็บใน SQLite ที่ backend (backend/data/investment1.db) — ทำงานบนเครื่อง localhost ไม่ส่งออกภายนอก
          </p>
        </div>
      </div>
    </div>
  );
}
