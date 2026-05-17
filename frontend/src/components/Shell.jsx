// ============================================================
// SHELL — Topbar, Sidebar, StatusBar, ToastStack.
// ============================================================

import { useState, useEffect } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { fmtTHB, fmtPct } from '../lib/format.js';
import { CURRENT_FX } from '../lib/market-data.js';

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = now.toLocaleTimeString('en-GB', { hour12: false });
  const d = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase();
  return <span className="clock">{d} · {t} ICT</span>;
}

function TickerTape() {
  const items = [
    { sym: 'SET', val: '1,278.42', chg: +4.2 },
    { sym: 'USD/THB', val: '36.20', chg: -0.08 },
    { sym: 'GOLD', val: '2,710', chg: +18 },
    { sym: 'BTC', val: '2,485,000', chg: +58_400 },
    { sym: 'ETH', val: '92,400', chg: +1_640 },
    { sym: 'PTT', val: '36.75', chg: +0.42 },
    { sym: 'KBANK', val: '152.50', chg: -1.15 },
    { sym: 'AAPL', val: '235.40', chg: +1.35 },
    { sym: 'NVDA', val: '138.50', chg: +3.4 },
    { sym: 'TSLA', val: '248.10', chg: -2.1 },
    { sym: 'SOL', val: '7,850', chg: +420 },
  ];
  const all = [...items, ...items];
  return (
    <div className="ticker-tape">
      <div className="ticker-track">
        {all.map((it, i) => (
          <span key={i} className="ticker-item">
            <span className="sym">{it.sym}</span>
            <span className="muted">{it.val}</span>
            <span className={it.chg >= 0 ? 'pos' : 'neg'}>
              {it.chg >= 0 ? '▲' : '▼'} {Math.abs(it.chg).toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Topbar({ onAdd }) {
  const { theme, toggleTheme } = useStore();
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">$1</div>
        <div>
          <div className="brand-name">INVESTMENT<span className="dot">1</span></div>
          <div className="t-xs mono muted-2" style={{ fontSize: 9, lineHeight: 1, marginTop: 1 }}>v1.0 · TERMINAL</div>
        </div>
      </div>
      <TickerTape />
      <div className="topbar-right">
        <span className="live-dot" />
        <span className="t-xs mono muted">LIVE</span>
        <Clock />
        <button className="btn primary sm" onClick={onAdd}>+ TXN</button>
        <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
          {theme === 'dark' ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M13 8.5A5.5 5.5 0 1 1 7.5 3a4 4 0 0 0 5.5 5.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}

export function Sidebar({ route, onNavigate }) {
  const { summary } = useStore();

  const navItems = [
    { route: 'dashboard', label: 'Dashboard', icon: '◐', kbd: 'D' },
    { route: 'transactions', label: 'ธุรกรรมทั้งหมด', icon: '≣', kbd: 'T', badge: summary.txnCount },
  ];
  const platformItems = summary.buckets.map((b) => ({
    route: 'platform:' + b.bucket,
    label: b.label,
    cls: b.cls,
    weight: b.weight,
  }));
  const otherItems = [
    { route: 'api', label: 'API Documentation', icon: '⟨/⟩', kbd: 'A' },
    { route: 'settings', label: 'การตั้งค่า', icon: '⚙', kbd: 'S' },
  ];

  return (
    <aside className="sidebar">
      <div className="nav-section">MAIN</div>
      {navItems.map((item) => (
        <div
          key={item.route}
          className={'nav-item' + (route === item.route ? ' active' : '')}
          onClick={() => onNavigate(item.route)}
        >
          <span className="mono" style={{ width: 14, textAlign: 'center', color: 'var(--text-3)' }}>{item.icon}</span>
          <span>{item.label}</span>
          {item.badge != null && <span className="badge-pill">{item.badge}</span>}
          {item.kbd && <span className="kbd">{item.kbd}</span>}
        </div>
      ))}

      <div className="nav-section">PLATFORMS</div>
      <div className="nav-sub">
        {platformItems.map((item) => (
          <div
            key={item.route}
            className={'nav-item' + (route === item.route ? ' active' : '')}
            onClick={() => onNavigate(item.route)}
          >
            <span className={`platform-dot ${item.cls}`} style={{ width: 6, height: 6 }} />
            <span style={{ flex: 1 }}>{item.label}</span>
            <span className="badge-pill">{(item.weight * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>

      <div className="nav-section">MORE</div>
      {otherItems.map((item) => (
        <div
          key={item.route}
          className={'nav-item' + (route === item.route ? ' active' : '')}
          onClick={() => onNavigate(item.route)}
        >
          <span className="mono" style={{ width: 14, textAlign: 'center', color: 'var(--text-3)' }}>{item.icon}</span>
          <span>{item.label}</span>
          {item.kbd && <span className="kbd">{item.kbd}</span>}
        </div>
      ))}

      <div style={{ flex: 1 }} />

      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div className="t-xs mono caps muted-2" style={{ marginBottom: 4 }}>PORTFOLIO NAV</div>
        <div className="mono tnum" style={{ fontSize: 18, fontWeight: 500 }}>{fmtTHB(summary.totalValue, 0)}</div>
        <div className={'mono t-xs ' + (summary.unrealized >= 0 ? 'pos' : 'neg')}>
          {summary.unrealized >= 0 ? '+' : '−'}{fmtTHB(Math.abs(summary.unrealized), 0)} ({fmtPct(summary.unrealizedPct)})
        </div>
      </div>
    </aside>
  );
}

export function StatusBar() {
  const { summary } = useStore();
  return (
    <div className="statusbar">
      <span className="seg"><span className="lbl">NAV</span><span className="val mono">{fmtTHB(summary.totalValue, 2)} THB</span></span>
      <span className="seg">
        <span className="lbl">P/L</span>
        <span className={'val mono ' + (summary.unrealized >= 0 ? 'pos' : 'neg')}>
          {summary.unrealized >= 0 ? '+' : ''}{fmtTHB(summary.unrealized, 0)} ({fmtPct(summary.unrealizedPct)})
        </span>
      </span>
      <span className="seg"><span className="lbl">HOLDINGS</span><span className="val mono">{summary.activeHoldings.length}</span></span>
      <span className="seg"><span className="lbl">TXNS</span><span className="val mono">{summary.txnCount}</span></span>
      <span className="spacer" />
      <span className="seg"><span className="lbl">FX</span><span className="val mono">USD/THB {CURRENT_FX.toFixed(2)}</span></span>
      <span className="seg"><span className="lbl">MARKET</span><span className="val pos">● OPEN</span></span>
    </div>
  );
}

export function ToastStack({ toasts }) {
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className={'toast ' + (t.kind || 'ok')}>
          <span style={{ color: t.kind === 'err' ? 'var(--neg)' : t.kind === 'info' ? 'var(--cyan)' : 'var(--pos)' }}>
            {t.kind === 'err' ? '✕' : t.kind === 'info' ? 'ⓘ' : '✓'}
          </span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
