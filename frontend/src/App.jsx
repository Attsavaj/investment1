// ============================================================
// APP — shell + router + keyboard shortcuts + transaction modal.
// ============================================================

import { useState, useEffect } from 'react';
import { useStore } from './store/StoreContext.jsx';
import { Topbar, Sidebar, StatusBar, ToastStack } from './components/Shell.jsx';
import { TransactionModal } from './components/TransactionModal.jsx';
import { Dashboard } from './views/Dashboard.jsx';
import { TransactionsView } from './views/TransactionsView.jsx';
import { PlatformView } from './views/PlatformView.jsx';
import { AssetDetailView } from './views/AssetDetailView.jsx';
import { ApiDocsView } from './views/ApiDocsView.jsx';
import { SettingsView } from './views/SettingsView.jsx';

function LoadingScreen({ message, error }) {
  return (
    <div style={{ height: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center', maxWidth: 460, padding: 24 }}>
        <div className="brand-mark" style={{ width: 40, height: 40, margin: '0 auto 16px', fontSize: 18 }}>$1</div>
        <div className="brand-name" style={{ fontSize: 16, marginBottom: 8 }}>
          INVESTMENT<span className="dot">1</span>
        </div>
        {error ? (
          <>
            <div className="t-sm neg" style={{ marginBottom: 8 }}>เชื่อมต่อ backend ไม่ได้</div>
            <div className="t-xs muted-2 mono" style={{ lineHeight: 1.6 }}>{error}</div>
            <div className="t-xs muted" style={{ marginTop: 14 }}>
              ตรวจสอบว่า backend ทำงานอยู่ — รัน <span className="mono amber">npm start</span> ในโฟลเดอร์ <span className="mono">backend/</span>
            </div>
          </>
        ) : (
          <div className="t-sm muted">{message || 'กำลังโหลดข้อมูล…'}</div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { loading, error, toasts, toast } = useStore();
  const [route, setRoute] = useState('dashboard');
  const [pickedHolding, setPickedHolding] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [defaultPlatform, setDefaultPlatform] = useState(null);

  function openAdd(bucket) {
    setEditing(null);
    setDefaultPlatform(typeof bucket === 'string' ? bucket : null);
    setModalOpen(true);
  }
  function openEdit(txn) {
    setEditing(txn);
    setDefaultPlatform(null);
    setModalOpen(true);
  }

  // keyboard shortcuts
  useEffect(() => {
    function onKey(e) {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'd') setRoute('dashboard');
      else if (k === 't') setRoute('transactions');
      else if (k === 'a') setRoute('api');
      else if (k === 's') setRoute('settings');
      else if (k === 'n') openAdd();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function navigate(r) {
    setRoute(r);
    setPickedHolding(null);
    document.querySelector('.main')?.scrollTo(0, 0);
  }

  function pickHolding(h) {
    setPickedHolding(h);
    setRoute('asset');
  }

  if (loading) return <LoadingScreen />;
  if (error) return <LoadingScreen error={error} />;

  let body;
  if (route === 'dashboard') {
    body = <Dashboard onNavigate={navigate} onAdd={() => openAdd()} onPickHolding={pickHolding} />;
  } else if (route === 'transactions') {
    body = <TransactionsView onPickHolding={pickHolding} onAdd={() => openAdd()} onEdit={openEdit} />;
  } else if (route.startsWith('platform:')) {
    body = <PlatformView bucket={route.slice('platform:'.length)} onPickHolding={pickHolding} onAdd={openAdd} onNavigate={navigate} />;
  } else if (route === 'asset' && pickedHolding) {
    body = <AssetDetailView holding={pickedHolding} onNavigate={navigate} onAdd={openAdd} onEdit={openEdit} />;
  } else if (route === 'api') {
    body = <ApiDocsView />;
  } else if (route === 'settings') {
    body = <SettingsView />;
  } else {
    body = <Dashboard onNavigate={navigate} onAdd={() => openAdd()} onPickHolding={pickHolding} />;
  }

  return (
    <div className="app">
      <Topbar onAdd={() => openAdd()} />
      <Sidebar route={route} onNavigate={navigate} />
      <main className="main">{body}</main>
      <StatusBar />
      <TransactionModal
        open={modalOpen}
        editing={editing}
        defaultPlatform={defaultPlatform}
        onClose={() => setModalOpen(false)}
        onSaved={() => toast({ msg: editing ? 'แก้ไขเรียบร้อย' : 'บันทึกธุรกรรมเรียบร้อย' })}
      />
      <ToastStack toasts={toasts} />
    </div>
  );
}
