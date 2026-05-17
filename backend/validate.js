// ============================================================
// VALIDATION — transaction payload checks (Thai error messages).
// Returns an error string, or null when the payload is valid.
// ============================================================

export function validateTransaction(t) {
  if (!t || typeof t !== 'object') return 'รูปแบบ request ไม่ถูกต้อง — ต้องเป็น JSON object';
  if (!t.platform) return 'ต้องระบุแพลตฟอร์ม (platform)';
  if (!t.asset_type) return 'ต้องระบุประเภทสินทรัพย์ (asset_type)';
  if (!t.ticker) return 'ต้องระบุชื่อสินทรัพย์ (ticker)';
  if (typeof t.quantity !== 'number' || isNaN(t.quantity) || t.quantity <= 0)
    return 'จำนวน (quantity) ต้องเป็นตัวเลขมากกว่า 0';
  if (typeof t.price !== 'number' || isNaN(t.price) || t.price < 0)
    return 'ราคา (price) ต้องเป็นตัวเลข ≥ 0';
  if (t.asset_type === 'US_STOCK' && (typeof t.fx_rate !== 'number' || t.fx_rate <= 0))
    return 'หุ้นเมกา (US_STOCK): ต้องระบุอัตราแลกเปลี่ยน (fx_rate) เป็นตัวเลขมากกว่า 0';
  if (!t.date || !/^\d{4}-\d{2}-\d{2}$/.test(t.date))
    return 'รูปแบบวันที่ (date) ผิด — ต้องเป็น YYYY-MM-DD';
  if (!['BUY', 'SELL'].includes(t.type))
    return 'ประเภทธุรกรรม (type) ต้องเป็น BUY หรือ SELL';
  return null;
}
