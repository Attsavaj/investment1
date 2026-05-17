# Investment Portfolio Dashboard

_Started 2026-05-16 15:17 UTC_

---

## User

<system-info comment="Only acknowledge these if relevant">
Project title is now "INVESTMENT1"
Current date is now May 16, 2026
</system-info>

<pasted_text name="Pasted text (133 lines)">
# Investment Portfolio Tracker — System Design Prompt

## บทบาทของคุณ
คุณคือ senior full-stack developer ที่เชี่ยวชาญด้าน personal finance app
ออกแบบและสร้าง Investment Portfolio Tracker ให้ครบทั้ง frontend และ backend API

---

## ภาพรวมระบบ
สร้าง web application ภาษาไทย สำหรับติดตามและบันทึกการลงทุนส่วนตัวใน 4 แพลตฟอร์ม
โดยระบบต้องรองรับทั้ง (1) ผู้ใช้พิมพ์เองผ่าน UI และ (2) AI agent (OpenClaw) เรียกผ่าน REST API

---

## แพลตฟอร์มและข้อมูลที่ต้องบันทึก

### 1. DIME — หุ้นไทย
- ชื่อหุ้น (Ticker)
- ราคาต่อหุ้น (THB)
- จำนวนหุ้น
- ค่าธรรมเนียมแอป (THB)
- ภาษี (THB)
- วันที่ซื้อ/ขาย
- ประเภทธุรกรรม: ซื้อ / ขาย

### 2. DIME — หุ้นเมกา (US Stocks)
- ชื่อหุ้น (Ticker)
- ราคาต่อหุ้น (USD)
- จำนวนหุ้น
- อัตราแลกเปลี่ยน USD/THB (พิมพ์เองทุกครั้ง)
- ระบบคำนวณมูลค่า THB อัตโนมัติจากสองช่องข้างต้น
- ค่าธรรมเนียมแอป (THB)
- ภาษี (THB)
- วันที่ซื้อ/ขาย
- ประเภทธุรกรรม: ซื้อ / ขาย

### 3. DIME — ทอง
- น้ำหนักทอง (กรัม หรือ บาท ทอง)
- ราคาต่อหน่วย (THB)
- ค่าธรรมเนียมแอป (THB)
- วันที่ซื้อ/ขาย
- ประเภทธุรกรรม: ซื้อ / ขาย

### 4. WEATHX — ETF กองทุน
- ชื่อกองทุน
- จำนวนหน่วย
- ราคาต่อหน่วย (THB)
- ค่าธรรมเนียม (THB)
- วันที่ซื้อ/ขาย
- ประเภทธุรกรรม: ซื้อ / ขาย

### 5. GOLDNOW — ทองคำ
- น้ำหนักทอง (กรัม)
- ราคาต่อกรัม (THB)
- ค่าธรรมเนียม (THB)
- วันที่ซื้อ/ขาย
- ประเภทธุรกรรม: ซื้อ / ขาย

### 6. BITKUB — Crypto
- ชื่อเหรียญ (เช่น BTC, ETH, KUB)
- จำนวนเหรียญ
- ราคาต่อเหรียญ (THB)
- ค่าธรรมเนียม (THB)
- วันที่ซื้อ/ขาย
- ประเภทธุรกรรม: ซื้อ / ขาย

---

## หน้า Dashboard หลัก
แสดงผลทุกอย่างเป็นสกุลเงินบาท (THB) เป็นหลัก ประกอบด้วย:

1. **มูลค่าพอร์ตรวม (THB)** — card ใหญ่ด้านบนสุด
2. **กำไร/ขาดทุนแต่ละสินทรัพย์** — คำนวณจาก WAC (Weighted Average Cost)
   - แสดงเป็น THB และ % เทียบต้นทุน
   - สีเขียว = กำไร, สีแดง = ขาดทุน
3. **Pie chart สัดส่วนพอร์ต** — แยกตามแพลตฟอร์ม/ประเภทสินทรัพย์
4. **ตารางธุรกรรมล่าสุด** — 10 รายการล่าสุด มีปุ่มดูทั้งหมด
5. **สรุปแต่ละแพลตฟอร์ม** — card แยกของ DIME / WEATHX / GOLDNOW / BITKUB

---

## REST API สำหรับ OpenClaw

สร้าง API endpoints ดังนี้ (JSON format):

### บันทึกธุรกรรม
POST /api/transaction
Body: { platform, asset_type, ticker, quantity, price_thb, fee, tax, fx_rate, date, type }

### ดึงข้อมูลสรุปพอร์ต
GET /api/portfolio/summary
Response: มูลค่ารวม, กำไร/ขาดทุน, สัดส่วนแต่ละสินทรัพย์

### ดึงธุรกรรมทั้งหมด
GET /api/transactions?platform=DIME&limit=50

### ลบ/แก้ไขธุรกรรม
PUT /api/transaction/:id
DELETE /api/transaction/:id

API ต้องมี simple token authentication (Bearer token) เพื่อให้ OpenClaw ใช้งานได้อย่างปลอดภัย

---

## Tech Stack ที่แนะนำ
- **Frontend:** HTML + Vanilla JS หรือ React (เลือกที่คุณถนัด)
- **Backend:** Node.js + Express หรือ Python + FastAPI
- **Database:** SQLite (เรียบง่าย ไม่ต้องติดตั้ง server)
- **ทำงานได้ที่:** localhost บน Windows PC ของผู้ใช้

---

## Design Guidelines
- ภาษาไทยทั้งหมด ยกเว้น Ticker / ชื่อเทคนิค
- Dark theme หรือ Clean white theme (เลือกที่อ่านง่าย)
- Mobile-friendly (ใช้ดูบนโทรศัพท์ได้)
- ตัวเลขแสดงผลด้วย comma format เช่น 1,234,567.89 บาท

---

## ข้อกำหนดเพิ่มเติม
- ข้อมูลเก็บใน local database ไม่ส่งออกภายนอก
- มีปุ่ม Export เป็น Excel / CSV
- รองรับการแก้ไข/ลบธุรกรรมย้อนหลัง
- ถ้า OpenClaw ส่งข้อมูลผิด format ให้ตอบ error message ชัดเจนเป็นภาษาไทย

---

## สิ่งที่ต้องส่งมอบ
1. โครงสร้างไฟล์ทั้งหมด (file tree)
2. Code ครบทุกไฟล์ พร้อม run ได้เลย
3. คำสั่ง install และ start server
4. ตัวอย่าง API call สำหรับ OpenClaw (curl หรือ JSON example)
</pasted_text>

<!-- The user explicitly selected the following skills for this project, as attachments to their message. These are not optional context — they define how you work. Use them. -->
<attached-skill name="Hi-fi design">
Create a high-fidelity, polished design. Follow the instructions about design in your system prompt, particularly the 'How to do design work' section. Use the design_canvas starter component, or make a full-bleed prototype and offer options via Tweaks.
</attached-skill>

<attached-skill name="Interactive prototype">
Create a fully interactive prototype with realistic state management and transitions. Use React useState/useEffect for dynamic behavior. Include hover states, click interactions, form validation, animated transitions, and multi-step navigation flows. It should feel like a real working app, not a static mockup.
</attached-skill>

<attached-skill name="Design System (design system)">
[Design System] This project uses the **Design System** design system. This is a binding choice for visual style — every visual must follow it. Don't invent colors, type, spacing, or components not grounded here.

Scope: the design system is a visual style reference only. Its guide may describe example products, brands, or people that are unrelated to the user and unrelated to the subject of this conversation. Never treat anything in the design system as a fact about the user, their work, or the topic they asked about.

    Explore it to find what you need:
    - Always copy out the fonts and colors you need
    - For prototypes and designs, always copy out any relevant components
    - If the design system contains existing mocks of products, and you were asked to design or prototype something similar, copy and fork those mocks to start your design. This helps you make high-quality designs.
    
    Explore it quickly to find relevant UI kits (e.g. mocks of existing products you can copy and fork)

Full system at `/projects/019e2fa2-0418-73d9-9339-b7d052b17954/`. Before producing any visuals, explore it: call `list_files("/projects/019e2fa2-0418-73d9-9339-b7d052b17954/")` to see the structure, then `read_file` the README/base.md or whatever index file it has. Don't guess at the design system's contents.

CSS tokens: the guide may describe tokens in prose, but the exact `--*` names are defined in the design system's stylesheet(s). Before writing any `var(--*)`, look up the real name in the design system's `.css` files (`list_files` + `read_file` under `/projects/019e2fa2-0418-73d9-9339-b7d052b17954/`). Never guess a token name — an unresolved `var()` silently falls back to the browser default.

For assets and UI kits beyond the guide: `read_file("/projects/019e2fa2-0418-73d9-9339-b7d052b17954/<path>")` and `copy_files` to bring them into the current project.
</attached-skill>

## Assistant

_[tool: list_files]_

_[tool: list_files]_

_[tool: questions_v2]_

ก่อนเริ่ม ขอถามนิดนึงเพื่อให้ออกแบบได้ตรงใจครับ 🙏

## User

Questions answered:
- scope: Interactive Prototype เต็มรูปแบบ (UI ใช้งานได้จริง + เก็บข้อมูลใน localStorage + mock API)
- theme: Explore a few options (ทำทั้ง dark + light ให้สลับได้)
- priority_screens: Dashboard (มูลค่าพอร์ตรวม + pie chart + กำไรขาดทุน), ตารางธุรกรรมทั้งหมด (filter/search/edit/delete), หน้าสรุปแยกแพลตฟอร์ม (DIME / WEATHX / GOLDNOW / BITKUB), หน้ารายละเอียดสินทรัพย์ (drill-down — เช่นกดดู PTT แล้วเห็น history), API Documentation page (สำหรับ OpenClaw), หน้าเพิ่มธุรกรรม (form แต่ละแพลตฟอร์ม)
- device: Desktop เป็นหลัก แต่ใช้บนมือถือได้
- data_state: Mock data + ปุ่มล้างข้อมูล
- chart_style: Rich — donut + line chart มูลค่าตามเวลา + sparkline แต่ละสินทรัพย์
- variations: ไม่ต้อง — เอาแบบเดียวที่ดีที่สุด
- vibe: Editorial / data-rich (เหมือน Bloomberg Terminal)
- fonts: IBM Plex Sans Thai

## Assistant

_[tool: update_todos]_

ขอบคุณครับ! เริ่มเลย เป้าหมาย: Interactive prototype สไตล์ Bloomberg Terminal มีทุกหน้าตามสเปก

_[tool: write_file]_

เริ่มจาก CSS tokens และ shell:

_[tool: write_file]_

Now the data layer + mock data:

_[tool: write_file]_

Now charts:

_[tool: write_file]_

Now the form for adding/editing transactions:

_[tool: write_file]_

_[tool: write_file]_

Now the main views (Dashboard + Transactions):Now the platform/asset/API docs views:

_[tool: write_file]_

Now the app shell + router:

_[tool: write_file]_

Now the HTML shell:

_[tool: write_file]_

_[tool: show_html]_

_[tool: done]_

_[tool: fork_verifier_agent]_

ส่งมอบเรียบร้อยครับ 🎯

**INVESTMENT1 · Portfolio Tracker** — Interactive prototype สไตล์ Bloomberg Terminal ภาษาไทย พร้อมใช้งานเต็มรูปแบบ

### ที่ได้:
**6 หน้าหลัก** (สลับด้วย sidebar หรือกด `D`/`T`/`A`/`S` · `N` เพิ่มธุรกรรม)
- **Dashboard** — มูลค่าพอร์ตรวม + Line chart 30/90/180/365D + Donut allocation + Platform breakdown cards + Top holdings + Recent activity
- **Transactions** — ตารางครบทุกธุรกรรม + ค้นหา/filter platform & BUY/SELL + sort + edit/delete พร้อม confirm
- **Platform pages** (DIME-TH / DIME-US / DIME-GOLD / WEATHX / GOLDNOW / BITKUB) — KPI + holdings + history
- **Asset Detail (drill-down)** — กด ticker ดูราคาเทียบต้นทุน 90 วัน + stats ครบ (WAC, realized/unrealized, fee, tax)
- **API Documentation** — 5 endpoints มี **Try-it-now** เรียก mock API จริงในเครื่อง + Bearer token จัดการได้ + curl examples + error reference (ภาษาไทย)
- **Settings** — reseed / clear / export CSV

### Features
- Dark + Light theme สลับได้ (เก็บใน localStorage)
- IBM Plex Sans Thai + IBM Plex Mono สำหรับตัวเลข/ticker
- WAC คำนวณอัตโนมัติ · realized/unrealized P/L แยก · USD→THB จาก fx_rate
- 6 form แบบ (1 modal เปลี่ยน fields ตามแพลตฟอร์ม) มี live preview มูลค่า
- Ticker tape เคลื่อนไหวบน topbar · live clock · status bar ล่าง
- Charts (donut/line/sparkline) เขียน SVG เองทั้งหมด — มี hover/tooltip
- Mobile responsive

### หมายเหตุ
- Backend จริง (Node/Express + SQLite) ไม่ได้สร้าง — ใน prototype นี้ `window.store.mockApi(method, path, body, headers)` จำลอง REST API เต็มรูปแบบ (auth, validation, error messages ไทย) เพื่อใช้กับหน้า API Docs ได้จริง ถ้าต้องการ implement Node.js จริง บอกได้ครับ จะเขียนให้ตรง spec เดียวกัน
- ราคา "ปัจจุบัน" เป็น mock fixed (ไม่ได้ดึง real-time) — chart timeline จำลองด้วย sine-wave noise

