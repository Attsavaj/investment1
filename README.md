# INVESTMENT1 · Portfolio Tracker

ระบบติดตามการลงทุนส่วนตัว สไตล์ Bloomberg Terminal — ภาษาไทย รองรับ 6 ประเภท
สินทรัพย์ใน 4 แพลตฟอร์ม (DIME หุ้นไทย/หุ้นเมกา/ทอง · WEATHX · GOLDNOW · BITKUB)
พร้อม REST API สำหรับ AI agent (OpenClaw).

implemented จาก Claude Design handoff bundle (`Portfolio Tracker.html`).

## โครงสร้าง

```
INVESTMENT1/
├── frontend/      Vite + React app (UI)
└── backend/       Node.js + Express + SQLite (REST API)
```

- **Frontend** — React 18 + Vite. 6 หน้า: Dashboard, Transactions, Platform,
  Asset Detail, API Docs, Settings. Dark/Light theme, donut + line + sparkline
  charts (SVG เขียนเอง), keyboard shortcuts (`D`/`T`/`A`/`S` · `N` เพิ่มธุรกรรม).
- **Backend** — Express REST API. ข้อมูลเก็บใน SQLite (`backend/data/investment1.db`)
  ผ่าน Node's built-in `node:sqlite` — ไม่ต้องคอมไพล์ native module.
  WAC (Weighted Average Cost), realized/unrealized P/L, Bearer-token auth.

## ความต้องการของระบบ

- **Node.js ≥ 22.5** (จำเป็น — ใช้โมดูล `node:sqlite` ที่มาในตัว)

## ติดตั้งและรัน

ต้องเปิด **2 terminal** — backend และ frontend.

### 1. Backend (REST API)

```bash
cd backend
npm install
npm start
```

รันที่ `http://localhost:3000` ครั้งแรกจะ seed ข้อมูลตัวอย่าง + สร้าง API token
อัตโนมัติ (token จะพิมพ์ออกมาที่ console).

### 2. Frontend (UI)

```bash
cd frontend
npm install
npm run dev
```

เปิดเบราว์เซอร์ที่ `http://localhost:5173`
(Vite จะ proxy `/api` ไปที่ backend port 3000 ให้อัตโนมัติ)

## REST API สำหรับ OpenClaw

ทุก endpoint (ยกเว้น token management) ต้องส่ง header:
`Authorization: Bearer <token>`

ดู / คัดลอก / สร้าง token ใหม่ได้ที่หน้า **API Documentation** ในแอป หรือ:

```bash
curl http://localhost:3000/api/auth/token
```

### Endpoints

| Method | Path | คำอธิบาย |
|--------|------|----------|
| POST   | `/api/transaction`        | บันทึกธุรกรรมใหม่ |
| GET    | `/api/transactions`       | ดึงธุรกรรมทั้งหมด (`?platform=DIME&limit=50`) |
| GET    | `/api/portfolio/summary`  | สรุปพอร์ต — มูลค่ารวม, P/L, สัดส่วน |
| PUT    | `/api/transaction/:id`    | แก้ไขธุรกรรม |
| DELETE | `/api/transaction/:id`    | ลบธุรกรรม |

### ตัวอย่างการเรียก

บันทึกธุรกรรม:

```bash
curl -X POST http://localhost:3000/api/transaction \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "BITKUB",
    "asset_type": "CRYPTO",
    "ticker": "BTC",
    "quantity": 0.001,
    "price": 2500000,
    "fee": 25,
    "tax": 0,
    "date": "2026-05-16",
    "type": "BUY"
  }'
```

หุ้นเมกา (US_STOCK) ต้องส่ง `fx_rate` ด้วย:

```bash
curl -X POST http://localhost:3000/api/transaction \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"platform":"DIME","asset_type":"US_STOCK","ticker":"AAPL","quantity":2,"price":235.4,"fx_rate":36.2,"fee":25,"tax":0,"date":"2026-05-16","type":"BUY"}'
```

ดึงสรุปพอร์ต:

```bash
curl http://localhost:3000/api/portfolio/summary \
  -H "Authorization: Bearer <token>"
```

### รูปแบบ error

ตอบกลับเป็น JSON `{ "error": "<ข้อความภาษาไทย>" }` พร้อม HTTP status:

| Status | เมื่อไหร่ |
|--------|-----------|
| 400 | request body ไม่ถูกต้อง (เช่น `quantity` ≤ 0, ไม่มี `fx_rate` สำหรับหุ้นเมกา) |
| 401 | ไม่ได้ส่ง token หรือ token ผิด |
| 404 | ไม่พบ endpoint หรือ `id` |

### ฟิลด์ของ transaction

| ฟิลด์ | จำเป็น | หมายเหตุ |
|-------|--------|----------|
| `platform`   | ✓ | `DIME` / `WEATHX` / `GOLDNOW` / `BITKUB` |
| `asset_type` | ✓ | `TH_STOCK` / `US_STOCK` / `GOLD` / `ETF` / `CRYPTO` |
| `ticker`     | ✓ | ชื่อสินทรัพย์ |
| `quantity`   | ✓ | ตัวเลข > 0 |
| `price`      | ✓ | ราคาต่อหน่วย (USD สำหรับ `US_STOCK`, อื่น ๆ เป็น THB) |
| `fx_rate`    | เฉพาะ `US_STOCK` | อัตราแลกเปลี่ยน USD/THB |
| `fee`        |   | ค่าธรรมเนียม (THB) — default 0 |
| `tax`        |   | ภาษี (THB) — default 0 |
| `date`       | ✓ | `YYYY-MM-DD` |
| `type`       | ✓ | `BUY` / `SELL` |
| `unit`       |   | สำหรับ `GOLD` — `กรัม` / `บาททอง` |

## หมายเหตุ

- ราคาตลาด "ปัจจุบัน" เป็น mock fixed (`market-data.js`) — production จริงควรต่อ
  live price feed. กราฟ timeline จำลองด้วย sine-wave noise.
- Endpoint `/api/auth/token` (ดู/สร้าง token) ไม่ต้อง auth — เป็น admin helper
  สำหรับใช้บน localhost ของเจ้าของเครื่องเท่านั้น.
- ข้อมูลเก็บใน `backend/data/` (อยู่ใน `.gitignore`) — ไม่ส่งออกภายนอก.
