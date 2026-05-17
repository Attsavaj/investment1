// ============================================================
// COMMON — small shared presentational helpers.
// ============================================================

import { fmtTHB } from '../lib/format.js';
import { BUCKET_META } from '../lib/market-data.js';

// Signed P/L value with optional percentage.
export function PLBlock({ value, pct, size = 'md', noPct }) {
  const pos = value >= 0;
  const cls = pos ? 'pos' : 'neg';
  const sign = pos ? '+' : '−';
  const sizes = { sm: 12, md: 14, lg: 20 };
  return (
    <span className={`mono tnum ${cls}`} style={{ fontSize: sizes[size], fontWeight: 500 }}>
      {sign}
      {fmtTHB(Math.abs(value), 2)}
      {!noPct && pct != null && (
        <span className="t-xs" style={{ marginLeft: 6, opacity: 0.85 }}>
          ({pos ? '+' : '−'}
          {Math.abs(pct).toFixed(2)}%)
        </span>
      )}
    </span>
  );
}

export function PlatformBadge({ bucket }) {
  const meta = BUCKET_META[bucket];
  if (!meta) return <span className="tag mono">{bucket}</span>;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span className={`platform-dot ${meta.cls}`} />
      <span className="mono t-xs">{meta.label}</span>
    </span>
  );
}
