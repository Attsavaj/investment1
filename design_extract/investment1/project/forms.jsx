// ============================================================
// FORMS — Add/Edit Transaction (6 platform variants)
// Exports: window.TransactionModal, window.PLATFORM_CHOICES
// ============================================================

const PLATFORM_CHOICES = [
  { value: 'DIME-TH',   platform: 'DIME',    asset_type: 'TH_STOCK', label: 'DIME · หุ้นไทย',     hint: 'ราคา/ฟี/ภาษี เป็น THB' },
  { value: 'DIME-US',   platform: 'DIME',    asset_type: 'US_STOCK', label: 'DIME · หุ้นเมกา',    hint: 'ราคาเป็น USD ใส่ FX เอง' },
  { value: 'DIME-GOLD', platform: 'DIME',    asset_type: 'GOLD',     label: 'DIME · ทอง',         hint: 'น้ำหนัก กรัม หรือ บาททอง' },
  { value: 'WEATHX',    platform: 'WEATHX',  asset_type: 'ETF',      label: 'WEATHX · ETF/กองทุน', hint: 'จำนวนหน่วย × NAV' },
  { value: 'GOLDNOW',   platform: 'GOLDNOW', asset_type: 'GOLD',     label: 'GOLDNOW · ทองคำ',    hint: 'น้ำหนักทอง (กรัม)' },
  { value: 'BITKUB',    platform: 'BITKUB',  asset_type: 'CRYPTO',   label: 'BITKUB · Crypto',    hint: 'จำนวนเหรียญ × ราคา THB' },
];

// suggestion lists per platform/asset
const TICKER_SUGGESTIONS = {
  'DIME-TH':   ['PTT', 'KBANK', 'AOT', 'CPALL', 'ADVANC', 'SCB', 'GULF', 'BBL', 'BDMS', 'BTS', 'CPN', 'DELTA', 'EA', 'EGCO', 'GLOBAL', 'HMPRO', 'KTB', 'MINT', 'OR', 'PTTEP'],
  'DIME-US':   ['AAPL', 'MSFT', 'NVDA', 'TSLA', 'GOOGL', 'META', 'AMZN', 'JPM', 'V', 'WMT', 'BRK.B', 'AMD', 'NFLX', 'DIS'],
  'DIME-GOLD': ['DIME-GOLD-G'],
  'WEATHX':    ['SCBLEQ', 'SCBGOLD', 'K-USA', 'TMBGINFRA', 'KFGBRAND', 'KKP-INRMF', 'TMBPIPF', 'B-GLOB-INFRA'],
  'GOLDNOW':   ['GOLDNOW-G'],
  'BITKUB':    ['BTC', 'ETH', 'KUB', 'SOL', 'DOGE', 'USDT', 'ADA', 'XRP', 'BNB', 'MATIC', 'AVAX', 'LINK'],
};

function todayStr() { return new Date().toISOString().slice(0, 10); }

function TransactionModal({ open, editing, defaultPlatform, onClose, onSaved }) {
  const initial = () => {
    if (editing) {
      const bucket = window.store.platformBucket(editing);
      return {
        bucketKey: bucket,
        ticker: editing.ticker || '',
        quantity: editing.quantity ?? '',
        price: editing.price ?? '',
        fx_rate: editing.fx_rate ?? '',
        fee: editing.fee ?? 0,
        tax: editing.tax ?? 0,
        date: editing.date || todayStr(),
        type: editing.type || 'BUY',
        unit: editing.unit || 'กรัม',
      };
    }
    return {
      bucketKey: defaultPlatform || 'DIME-TH',
      ticker: '',
      quantity: '',
      price: '',
      fx_rate: window.CURRENT_FX,
      fee: 0,
      tax: 0,
      date: todayStr(),
      type: 'BUY',
      unit: 'กรัม',
    };
  };

  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);

  React.useEffect(() => {
    if (open) { setForm(initial()); setError(null); }
    // eslint-disable-next-line
  }, [open, editing, defaultPlatform]);

  if (!open) return null;

  const choice = PLATFORM_CHOICES.find(c => c.value === form.bucketKey) || PLATFORM_CHOICES[0];
  const suggestions = TICKER_SUGGESTIONS[form.bucketKey] || [];

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // computed THB value preview
  const preview = (() => {
    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.price) || 0;
    const fx = parseFloat(form.fx_rate) || window.CURRENT_FX;
    const fee = parseFloat(form.fee) || 0;
    const tax = parseFloat(form.tax) || 0;
    let priceTHB = price;
    if (choice.asset_type === 'US_STOCK') priceTHB = price * fx;
    const gross = qty * priceTHB;
    const total = form.type === 'BUY' ? gross + fee + tax : gross - fee - tax;
    return { gross, priceTHB, total, qty, fee, tax };
  })();

  function submit() {
    setError(null);
    const qty = parseFloat(form.quantity);
    const price = parseFloat(form.price);
    if (!form.ticker.trim()) return setError('กรุณากรอกชื่อสินทรัพย์');
    if (!qty || qty <= 0) return setError('จำนวนต้องมากกว่า 0');
    if (isNaN(price) || price < 0) return setError('ราคาต้องเป็นตัวเลข ≥ 0');
    const payload = {
      platform: choice.platform,
      asset_type: choice.asset_type,
      ticker: form.ticker.trim().toUpperCase(),
      quantity: qty,
      price: price,
      fee: parseFloat(form.fee) || 0,
      tax: parseFloat(form.tax) || 0,
      date: form.date,
      type: form.type,
    };
    if (choice.asset_type === 'US_STOCK') {
      const fx = parseFloat(form.fx_rate);
      if (!fx || fx <= 0) return setError('กรุณากรอกอัตราแลกเปลี่ยน USD/THB');
      payload.fx_rate = fx;
    }
    if (choice.asset_type === 'GOLD') {
      payload.unit = form.unit;
    }
    try {
      if (editing) window.store.update(editing.id, payload);
      else window.store.add(payload);
      onSaved && onSaved();
      onClose();
    } catch (e) {
      setError(e.message);
    }
  }

  // labels per platform
  const labels = (() => {
    switch (choice.value) {
      case 'DIME-TH':   return { ticker: 'ชื่อหุ้น (Ticker)', qty: 'จำนวนหุ้น', price: 'ราคาต่อหุ้น (THB)', qtyUnit: 'หุ้น', priceUnit: 'THB' };
      case 'DIME-US':   return { ticker: 'ชื่อหุ้น (Ticker)', qty: 'จำนวนหุ้น', price: 'ราคาต่อหุ้น (USD)', qtyUnit: 'หุ้น', priceUnit: 'USD' };
      case 'DIME-GOLD': return { ticker: 'รายการ',            qty: `น้ำหนักทอง (${form.unit})`, price: `ราคาต่อ${form.unit} (THB)`, qtyUnit: form.unit, priceUnit: 'THB' };
      case 'WEATHX':    return { ticker: 'ชื่อกองทุน',         qty: 'จำนวนหน่วย', price: 'ราคาต่อหน่วย (THB)', qtyUnit: 'หน่วย', priceUnit: 'THB' };
      case 'GOLDNOW':   return { ticker: 'รายการ',            qty: 'น้ำหนักทอง (กรัม)', price: 'ราคาต่อกรัม (THB)', qtyUnit: 'กรัม', priceUnit: 'THB' };
      case 'BITKUB':    return { ticker: 'ชื่อเหรียญ',         qty: 'จำนวนเหรียญ', price: 'ราคาต่อเหรียญ (THB)', qtyUnit: 'เหรียญ', priceUnit: 'THB' };
    }
  })();

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="modal-title">{editing ? 'แก้ไขธุรกรรม' : 'บันทึกธุรกรรมใหม่'}</div>
            {editing && <div className="t-xs muted-2 mono" style={{ marginTop: 4 }}>{editing.id}</div>}
          </div>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {/* platform picker — hidden when editing */}
          {!editing && (
            <div className="form-row">
              <div className="form-label">
                แพลตฟอร์ม<span className="req">*</span>
                <span className="help">/api · platform + asset_type</span>
              </div>
              <div>
                <select className="select" value={form.bucketKey} onChange={e => set('bucketKey', e.target.value)}>
                  {PLATFORM_CHOICES.map(c => (
                    <option key={c.value} value={c.value}>{c.label} — {c.hint}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* BUY/SELL */}
          <div className="form-row">
            <div className="form-label">ประเภทธุรกรรม<span className="req">*</span><span className="help">type</span></div>
            <div className="seg-control">
              <button className={form.type === 'BUY' ? 'active buy' : ''} onClick={() => set('type', 'BUY')}>ซื้อ (BUY)</button>
              <button className={form.type === 'SELL' ? 'active sell' : ''} onClick={() => set('type', 'SELL')}>ขาย (SELL)</button>
            </div>
          </div>

          {/* ticker */}
          <div className="form-row">
            <div className="form-label">{labels.ticker}<span className="req">*</span><span className="help">ticker</span></div>
            <div>
              <input
                className="input mono"
                value={form.ticker}
                onChange={e => set('ticker', e.target.value.toUpperCase())}
                list="ticker-list"
                placeholder={suggestions[0] || ''}
                autoFocus
              />
              <datalist id="ticker-list">
                {suggestions.map(s => <option key={s} value={s} />)}
              </datalist>
              {suggestions.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                  {suggestions.slice(0, 8).map(s => (
                    <button key={s} className="tag" style={{ cursor: 'pointer' }} onClick={() => set('ticker', s)}>{s}</button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* unit for gold */}
          {choice.asset_type === 'GOLD' && choice.value === 'DIME-GOLD' && (
            <div className="form-row">
              <div className="form-label">หน่วย<span className="help">unit</span></div>
              <div className="seg-control">
                <button className={form.unit === 'กรัม' ? 'active' : ''} onClick={() => set('unit', 'กรัม')}>กรัม</button>
                <button className={form.unit === 'บาททอง' ? 'active' : ''} onClick={() => set('unit', 'บาททอง')}>บาททอง</button>
              </div>
            </div>
          )}

          {/* quantity */}
          <div className="form-row">
            <div className="form-label">{labels.qty}<span className="req">*</span><span className="help">quantity</span></div>
            <div className="input-group">
              <input className="input mono" type="number" step="any" value={form.quantity} onChange={e => set('quantity', e.target.value)} placeholder="0" />
              <div className="addon">{labels.qtyUnit}</div>
            </div>
          </div>

          {/* price */}
          <div className="form-row">
            <div className="form-label">{labels.price}<span className="req">*</span><span className="help">price</span></div>
            <div className="input-group">
              <input className="input mono" type="number" step="any" value={form.price} onChange={e => set('price', e.target.value)} placeholder="0.00" />
              <div className="addon">{labels.priceUnit}</div>
            </div>
          </div>

          {/* FX rate for US stocks */}
          {choice.asset_type === 'US_STOCK' && (
            <div className="form-row">
              <div className="form-label">
                อัตราแลกเปลี่ยน<span className="req">*</span>
                <span className="help">fx_rate · USD/THB</span>
              </div>
              <div>
                <div className="input-group">
                  <input className="input mono" type="number" step="0.01" value={form.fx_rate} onChange={e => set('fx_rate', e.target.value)} placeholder="36.20" />
                  <div className="addon">THB/USD</div>
                </div>
                <div className="t-xs muted-2 mono" style={{ marginTop: 6 }}>
                  ระบบจะคำนวณราคาเป็น THB ให้อัตโนมัติ · {fmtTHB(preview.priceTHB, 2)} บาท/หุ้น
                </div>
              </div>
            </div>
          )}

          {/* fee */}
          <div className="form-row">
            <div className="form-label">ค่าธรรมเนียม<span className="help">fee · THB</span></div>
            <div className="input-group">
              <input className="input mono" type="number" step="any" value={form.fee} onChange={e => set('fee', e.target.value)} />
              <div className="addon">THB</div>
            </div>
          </div>

          {/* tax — hide for crypto + gold + ETF */}
          {(choice.asset_type === 'TH_STOCK' || choice.asset_type === 'US_STOCK') && (
            <div className="form-row">
              <div className="form-label">ภาษี<span className="help">tax · THB</span></div>
              <div className="input-group">
                <input className="input mono" type="number" step="any" value={form.tax} onChange={e => set('tax', e.target.value)} />
                <div className="addon">THB</div>
              </div>
            </div>
          )}

          {/* date */}
          <div className="form-row">
            <div className="form-label">วันที่<span className="req">*</span><span className="help">date · YYYY-MM-DD</span></div>
            <div><input className="input mono" type="date" value={form.date} onChange={e => set('date', e.target.value)} /></div>
          </div>

          {/* preview */}
          <div style={{
            marginTop: 14,
            padding: '12px 14px',
            background: 'var(--surface-2)',
            border: '1px dashed var(--border)',
          }}>
            <div className="t-xs caps mono muted-2" style={{ marginBottom: 8 }}>สรุปธุรกรรม (THB)</div>
            <div className="grid cols-3" style={{ gap: 10 }}>
              <div>
                <div className="t-xs muted">มูลค่ารวม (gross)</div>
                <div className="mono tnum t-lg">{fmtTHB(preview.gross, 2)}</div>
              </div>
              <div>
                <div className="t-xs muted">ค่าธรรมเนียม + ภาษี</div>
                <div className="mono tnum t-lg">{fmtTHB(preview.fee + preview.tax, 2)}</div>
              </div>
              <div>
                <div className="t-xs muted">{form.type === 'BUY' ? 'ต้นทุนสุทธิ' : 'รับจริง'} (net)</div>
                <div className="mono tnum t-lg" style={{ color: form.type === 'BUY' ? 'var(--neg)' : 'var(--pos)' }}>
                  {form.type === 'BUY' ? '−' : '+'}{fmtTHB(preview.total, 2)}
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 14, padding: '8px 12px', border: '1px solid var(--neg)', background: 'var(--neg-soft)', color: 'var(--neg)', fontSize: 12 }}>
              ⚠ {error}
            </div>
          )}
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className="btn primary" onClick={submit}>{editing ? 'บันทึกการแก้ไข' : 'บันทึกธุรกรรม'}</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { TransactionModal, PLATFORM_CHOICES, TICKER_SUGGESTIONS });
