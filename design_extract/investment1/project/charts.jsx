// ============================================================
// CHARTS — Donut, LineChart, Sparkline (SVG-based)
// Exports: window.Donut, window.LineChart, window.Sparkline, window.MiniBar
// ============================================================

const { useState, useRef, useMemo } = React;

// ============================================================
// DONUT — segments with hover, center totals slot via children
// ============================================================
function Donut({ segments, size = 240, thickness = 28, gap = 0.012, children }) {
  const [hover, setHover] = useState(null);
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = size / 2;
  const innerR = r - thickness;
  const cx = r, cy = r;

  let acc = 0;
  const arcs = segments.map((seg, i) => {
    const frac = total > 0 ? seg.value / total : 0;
    const start = acc;
    const end = acc + frac;
    acc = end;
    if (frac < 0.0001) return null;
    const a0 = start * Math.PI * 2 - Math.PI / 2 + gap / 2;
    const a1 = end * Math.PI * 2 - Math.PI / 2 - gap / 2;
    const large = (end - start) > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const xi0 = cx + innerR * Math.cos(a1), yi0 = cy + innerR * Math.sin(a1);
    const xi1 = cx + innerR * Math.cos(a0), yi1 = cy + innerR * Math.sin(a0);
    const d = `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} L ${xi0} ${yi0} A ${innerR} ${innerR} 0 ${large} 0 ${xi1} ${yi1} Z`;
    return { d, color: seg.color, label: seg.label, value: seg.value, pct: frac * 100, i };
  }).filter(Boolean);

  const hovered = hover != null ? arcs[hover] : null;

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ display: 'block' }}>
        {arcs.map((a) => (
          <path
            key={a.i}
            d={a.d}
            fill={a.color}
            opacity={hover == null || hover === a.i ? 1 : 0.35}
            style={{ transition: 'opacity 0.15s', cursor: 'pointer' }}
            onMouseEnter={() => setHover(a.i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'grid', placeItems: 'center',
        pointerEvents: 'none',
        textAlign: 'center',
      }}>
        {hovered ? (
          <div>
            <div className="t-xs mono caps muted-2" style={{ marginBottom: 4 }}>{hovered.label}</div>
            <div className="mono tnum" style={{ fontSize: 22, fontWeight: 500 }}>
              {fmtTHB(hovered.value, 0)}
            </div>
            <div className="mono t-sm muted" style={{ marginTop: 2 }}>
              {hovered.pct.toFixed(1)}%
            </div>
          </div>
        ) : (children || (
          <div>
            <div className="t-xs mono caps muted-2" style={{ marginBottom: 4 }}>TOTAL</div>
            <div className="mono tnum" style={{ fontSize: 22, fontWeight: 500 }}>{fmtTHB(total, 0)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// LINE CHART — with cost basis line + value line + crosshair
// data: [{ date, value, cost }]
// ============================================================
function LineChart({ data, height = 260, showCost = true }) {
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const [width, setWidth] = useState(800);

  React.useEffect(() => {
    function update() {
      if (svgRef.current?.parentElement) {
        setWidth(svgRef.current.parentElement.clientWidth);
      }
    }
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!data || data.length === 0) return null;

  const pad = { l: 56, r: 16, t: 16, b: 28 };
  const w = width;
  const h = height;
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  const values = data.map(d => d.value);
  const costs = data.map(d => d.cost);
  const allVals = showCost ? [...values, ...costs] : values;
  const min = Math.min(...allVals);
  const max = Math.max(...allVals);
  const span = (max - min) || 1;
  const yPad = span * 0.1;
  const y0 = min - yPad;
  const y1 = max + yPad;

  function x(i) { return pad.l + (i / (data.length - 1)) * iw; }
  function y(v) { return pad.t + ih - ((v - y0) / (y1 - y0)) * ih; }

  const valPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(' ');
  const costPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d.cost).toFixed(1)}`).join(' ');
  // area under value down to cost (gain/loss area)
  const areaPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(' ')
    + ' ' + data.slice().reverse().map((d, j) => {
      const i = data.length - 1 - j;
      return `L ${x(i).toFixed(1)} ${y(d.cost).toFixed(1)}`;
    }).join(' ') + ' Z';

  const last = data[data.length - 1];
  const isPos = last.value >= last.cost;
  const lineColor = isPos ? 'var(--pos)' : 'var(--neg)';
  const fillColor = isPos ? 'var(--pos-soft)' : 'var(--neg-soft)';

  // y-axis ticks
  const ticks = 5;
  const tickVals = [];
  for (let i = 0; i <= ticks; i++) tickVals.push(y0 + (y1 - y0) * (i / ticks));

  // x ticks - first, last, and 3 in between
  const xTickIdx = [0, Math.floor(data.length * 0.25), Math.floor(data.length * 0.5), Math.floor(data.length * 0.75), data.length - 1];

  function onMove(e) {
    const rect = svgRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    if (mx < pad.l || mx > w - pad.r) { setHover(null); return; }
    const idx = Math.round(((mx - pad.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, idx)));
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg ref={svgRef} width={w} height={h}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        style={{ display: 'block' }}
      >
        {/* grid */}
        {tickVals.map((tv, i) => (
          <g key={i}>
            <line x1={pad.l} x2={w - pad.r} y1={y(tv)} y2={y(tv)} stroke="var(--border-soft)" strokeWidth="1" />
            <text x={pad.l - 8} y={y(tv) + 3} fill="var(--text-3)" fontSize="10" fontFamily="IBM Plex Mono" textAnchor="end">
              {fmtCompact(tv)}
            </text>
          </g>
        ))}
        {/* x ticks */}
        {xTickIdx.map((i) => (
          <text key={i} x={x(i)} y={h - 10} fill="var(--text-3)" fontSize="10" fontFamily="IBM Plex Mono" textAnchor="middle">
            {fmtDateShort(data[i].date)}
          </text>
        ))}
        {/* gain area */}
        <path d={areaPath} fill={fillColor} />
        {/* cost line */}
        {showCost && <path d={costPath} fill="none" stroke="var(--text-3)" strokeWidth="1" strokeDasharray="3 3" />}
        {/* value line */}
        <path d={valPath} fill="none" stroke={lineColor} strokeWidth="1.5" />
        {/* hover */}
        {hover != null && (() => {
          const d = data[hover];
          const hx = x(hover);
          return (
            <g>
              <line x1={hx} x2={hx} y1={pad.t} y2={h - pad.b} stroke="var(--border-bold)" strokeWidth="1" strokeDasharray="2 2" />
              <circle cx={hx} cy={y(d.value)} r={4} fill={lineColor} stroke="var(--bg)" strokeWidth="1.5" />
              {showCost && <circle cx={hx} cy={y(d.cost)} r={3} fill="var(--text-3)" stroke="var(--bg)" strokeWidth="1.5" />}
            </g>
          );
        })()}
      </svg>
      {hover != null && (() => {
        const d = data[hover];
        const hx = x(hover);
        const left = hx > w * 0.6 ? hx - 180 : hx + 10;
        return (
          <div className="chart-tooltip" style={{ left, top: pad.t + 4 }}>
            <div className="muted-2 t-xs">{fmtDateFull(d.date)}</div>
            <div style={{ marginTop: 6 }}>
              <span className="muted t-xs">มูลค่า&nbsp;</span>
              <strong style={{ color: lineColor }}>{fmtTHB(d.value, 0)}</strong>
            </div>
            <div>
              <span className="muted t-xs">ต้นทุน&nbsp;</span>
              <strong>{fmtTHB(d.cost, 0)}</strong>
            </div>
            <div>
              <span className="muted t-xs">กำไร/ขาดทุน&nbsp;</span>
              <strong style={{ color: lineColor }}>
                {d.value - d.cost >= 0 ? '+' : ''}{fmtTHB(d.value - d.cost, 0)}
              </strong>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ============================================================
// SPARKLINE — small inline trend
// ============================================================
function Sparkline({ data, width = 80, height = 26, positive }) {
  if (!data || data.length < 2) return <span className="muted-2 mono t-xs">—</span>;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = (max - min) || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / span) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const color = positive == null
    ? (data[data.length - 1] >= data[0] ? 'var(--pos)' : 'var(--neg)')
    : (positive ? 'var(--pos)' : 'var(--neg)');
  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.25" />
      <circle cx={width} cy={height - ((data[data.length - 1] - min) / span) * height} r="1.8" fill={color} />
    </svg>
  );
}

// ============================================================
// MiniBar — horizontal stacked allocation bar
// ============================================================
function MiniBar({ segments, height = 8 }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div style={{ display: 'flex', width: '100%', height, background: 'var(--surface-2)' }}>
      {segments.map((s, i) => (
        <div key={i}
          title={`${s.label}: ${fmtTHB(s.value, 0)}`}
          style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
        />
      ))}
    </div>
  );
}

// ============================================================
// formatters
// ============================================================
function fmtTHB(n, digits = 2) {
  if (n == null || isNaN(n)) return '—';
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
function fmtPct(n, digits = 2) {
  if (n == null || isNaN(n)) return '—';
  const sign = n >= 0 ? '+' : '';
  return sign + n.toFixed(digits) + '%';
}
function fmtSigned(n, digits = 2) {
  if (n == null || isNaN(n)) return '—';
  const sign = n > 0 ? '+' : (n < 0 ? '-' : '');
  return sign + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
function fmtCompact(n) {
  if (n == null || isNaN(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toFixed(0);
}
function fmtDateShort(d) {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short' }).toUpperCase();
}
function fmtDateFull(d) {
  const date = new Date(d);
  return date.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtDateThai(d) {
  const date = new Date(d);
  const months = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear() + 543}`;
}

Object.assign(window, {
  Donut, LineChart, Sparkline, MiniBar,
  fmtTHB, fmtPct, fmtSigned, fmtCompact, fmtDateShort, fmtDateFull, fmtDateThai,
});
