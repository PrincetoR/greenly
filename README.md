# E-commerce

เว็บขายสินค้า + ระบบหลังบ้าน + โปรโมชันตั้งเวลา/จำกัดจำนวน — Next.js 16 + PostgreSQL (Drizzle)

## เริ่มใช้งาน (ในเครื่อง)

ต้องมี Node 24 และ Docker (ใช้รัน Postgres)

```bash
npm install
cp .env.example .env.local   # แล้วใส่ SESSION_SECRET (openssl rand -hex 32)
npm run db:up                # Postgres ใน Docker (docker-compose.yml)
npm run db:migrate           # สร้างตารางจาก drizzle/
npm run seed                 # ข้อมูลสาธิต (8 หมวด · 30 สินค้า · 8 โปร · 6 บทความ · ประวัติออเดอร์ 24 เดือน)
npm run dev                  # http://localhost:3000
```

บัญชีสาธิต (มีเฉพาะข้อมูลจาก `npm run seed` · หน้า login โชว์รหัสเฉพาะตอน `DEMO_MODE=true`):

| ส่วน | URL | บัญชี |
|---|---|---|
| หน้าร้าน | `/` | `customer` / `customer1234` (login จากหน้าโปรไฟล์) |
| หลังบ้าน | `/admin` | `admin` / `admin1234` (ทุกสิทธิ์) · `staff` / `staff1234` (สินค้า หมวด คำสั่งซื้อ บทความ) |

## ความสามารถ

**หน้าร้าน** — หน้าแรก (สไลด์แบนเนอร์ + ป๊อปอัปตอนเข้าเว็บ ตั้งจากหลังบ้าน · การ์ดหมวดหมู่ · สินค้าขายดี) · สินค้าทั้งหมด/ค้นหา/เรียง · หมวดหมู่ · รายละเอียดสินค้า · โปรโมชัน · ตะกร้า · คูปอง · checkout (ชำระผ่าน **Beam** จำลอง — PromptPay/บัตร/Mobile Banking/E-Wallet/ผ่อน หรือเก็บเงินปลายทาง) · หน้าออเดอร์มี **ขั้นตอน + ติดตามพัสดุ** (ไทม์ไลน์ขนส่งจำลอง ลิงก์เว็บขนส่ง) · เมนูบัญชี (จุดสามจุด): **โปรไฟล์ · รายการโปรด · ประวัติการสั่งซื้อ** (ไม่ต้อง login — ระบบจำเบราว์เซอร์ไว้ 1 ปี, เครื่องอื่นค้นด้วยเลขที่+เบอร์โทร) · responsive ทุกอุปกรณ์

**หลังบ้าน** — แดชบอร์ด (KPI + สถิติยอดขายราย วัน/เดือน/ปี · โปรกระตุ้นยอดขายไหม · หมวด/สินค้าขายดี) · สินค้า (อัปโหลดรูปหลายรูป) · หมวดหมู่ · โปรโมชัน · คำสั่งซื้อ (วงจร รอชำระ → รอแพ็ค → กำลังแพ็ค → จัดส่งแล้ว → ถึงมือลูกค้า · ตีกลับ/ส่งใหม่ · ยกเลิกคืน stock + คืนเงิน · ประวัติ/โน้ต · คัดลอกที่อยู่) · **จัดส่ง** (คิวแพ็ค เลือกหลายใบ **พิมพ์ใบปะหน้ากล่อง** ใส่เลขพัสดุ ซิงก์สถานะพัสดุ ตั้งค่าผู้ส่ง/ขนส่ง) · **หน้าแรก** (สไลด์: รูป/ข้อความ/ลิงก์คลิก/ลำดับ/เวลาเลื่อน · ป๊อปอัป: รูป/ข้อความ/ปุ่ม/ความกว้าง/ความถี่) · **การชำระเงิน** (ledger Beam: ยอด/ค่าธรรมเนียม/สัดส่วนช่องทาง/COD · คืนเงินเต็ม/บางส่วน · ตั้งค่า Beam 10 ช่องทาง + webhook) · ผู้ใช้ (admin/staff) · ตั้งค่าร้าน

**โหมดสาธิต (`DEMO_MODE`)** — ของจำลองทั้งหมดเปิดเฉพาะเมื่อ `DEMO_MODE=true`: ชำระออนไลน์ (`/pay/[id]` + `POST /api/payments/beam/webhook`) · ไทม์ไลน์พัสดุกลางทาง + ปุ่มซิงก์สถานะ · บัญชีสาธิต/ปุ่ม social/สมัครสมาชิกบนหน้า login · ทดสอบการเชื่อมต่อ Beam
ปิด (production) = **รับชำระได้แค่ COD** จนกว่าจะเชื่อม Beam API จริง (ดู `src/lib/payments/service.ts`) · ไทม์ไลน์พัสดุแสดงเฉพาะเหตุการณ์ที่ร้านบันทึก + ลิงก์เว็บขนส่ง

**โปรโมชัน 3 ชนิด** — ลดราคา (%/บาท ต่อสินค้าหรือหมวด) · คูปองโค้ด (ลด/ส่งฟรี/ยอดขั้นต่ำ) · ซื้อ X แถม Y
**ตั้งเวลา** เริ่ม–สิ้นสุด (โผล่/หายบนหน้าร้านเอง) · **จำกัดจำนวน** 3 แบบ: สิทธิ์รวม · ชิ้นต่อสินค้า · ครั้งต่อลูกค้า (นับจากเบอร์โทร)

## โครงสร้าง

```
drizzle/              migration SQL (สร้างจาก schema ด้วย npm run db:generate — commit ทุกไฟล์)
public/seed/          รูป placeholder ของข้อมูลสาธิต · public/uploads/ = รูปที่อัปโหลดในเครื่อง (gitignore)
scripts/              migrate · seed · create-admin · import-json (ย้ายจาก JSON สมัย prototype) · db-collection (e2e)
e2e/                  ทดสอบ end-to-end ด้วย Playwright + Chrome
.github/workflows/    CI: lint · typecheck · test · migrate · build
src/proxy.ts          กัน /admin/* (Next 16 ใช้ proxy แทน middleware)
src/lib/types.ts      domain types
src/lib/money.ts      เงินเป็นสตางค์ (integer) ทั้งระบบ
src/lib/pricing/      pricing engine — pure function + unit tests (โปรทุกชนิดคิดที่นี่ที่เดียว)
src/lib/env.ts        ตัวแปรแวดล้อมทั้งหมด ตรวจด้วย zod (production ขาดตัวสำคัญ = ไม่ขึ้น)
src/lib/db/           ชั้นเดียวที่แตะ DB: schema.ts (ตาราง) · client.ts (pool) · mappers.ts (แถว ↔ domain) · โมดูลต่อ entity
src/lib/auth/         scrypt password · HMAC session cookie · roles/permissions
src/lib/actions/      server actions (ทุกตัวตรวจสิทธิ์เอง)
src/components/       ui · shop · admin
src/app/(shop)/       หน้าร้าน · src/app/admin/ หลังบ้าน
```

## คำสั่ง

```bash
npm run dev          # dev server
npm run build        # production build
npm run start        # รัน production build
npm run lint         # eslint
npm run typecheck    # next typegen + tsc
npm run test         # unit tests pricing engine + analytics (node --test)
npm run db:up        # Postgres ในเครื่อง (Docker)
npm run db:generate  # แก้ src/lib/db/schema.ts แล้ว → สร้าง migration ใหม่ใน drizzle/
npm run db:migrate   # ใช้ migration กับ DATABASE_URL
npm run seed         # ล้างทุกตารางแล้วใส่ข้อมูลสาธิต (DB นอกเครื่องต้องใส่ -- --yes-wipe-remote)
npm run seed:clean   # เหมือน seed แต่ orders ว่าง (e2e ใช้ เพราะเทสต์นับออเดอร์)
npm run admin:create # สร้าง/รีเซ็ตผู้ดูแลระบบ: ADMIN_PASSWORD='…' npm run admin:create -- owner "เจ้าของร้าน"
npm run db:import-json -- ./data   # นำเข้าไฟล์ JSON สมัย prototype
npm run e2e          # e2e ทุกไฟล์ (ต้องมี dev server รันอยู่ · ตั้ง BASE=http://localhost:3000 ได้)
```

## แนวคิดสำคัญ

- **usage ของโปรคำนวณจาก orders** (ไม่นับ cancelled) — ไม่มี counter แยก ยกเลิกออเดอร์แล้วสิทธิ์คืนเอง
- **ราคาทุกที่มาจาก `quote()`** ตัวเดียว: การ์ดสินค้า หน้าสินค้า ตะกร้า checkout จึงตรงกันเสมอ
- **checkout คิดราคาใหม่ด้วยเบอร์โทร** — ถ้าสิทธิ์ต่อลูกค้าทำให้ยอด/ของแถมเปลี่ยน จะให้ลูกค้ายืนยันอีกครั้งก่อนสร้างออเดอร์
- **ตัด stock + สร้างออเดอร์ใน transaction เดียว** (all-or-nothing รวมของแถม · `UPDATE … WHERE stock >= qty` สั่งพร้อมกันก็ไม่ติดลบ) · เลขที่ออเดอร์นับด้วยตาราง `order_counters`
- **ลูกค้าไม่ต้อง login** — cookie `ec_guest` (1 ปี) ผูกตะกร้า (`carts`) รายการโปรด (`wishlist_items`) และคำสั่งซื้อ (`orders.guest_ids`) · เปลี่ยนเครื่องแล้วยืนยันด้วยเลขที่ + เบอร์โทร ระบบจะผูกเครื่องใหม่ให้
- env ทั้งหมดอธิบายใน `.env.example` และตรวจที่ `src/lib/env.ts`

## Deploy บน Vercel

| ตั้งค่า | ที่ Vercel | env | หมายเหตุ |
|---|---|---|---|
| **Neon** (Postgres) | Project → Storage → Neon | `DATABASE_URL` | ใช้ connection string แบบ pooled · region ใกล้ function (`vercel.json` = `sin1`) |
| **Blob** | Project → Storage → Blob | `BLOB_READ_WRITE_TOKEN` | รูปที่อัปโหลดจากหลังบ้าน — ไม่ตั้ง = อัปโหลดไม่ได้ |
| `SESSION_SECRET` | Settings → Environment Variables | — | ≥ 32 ตัว คนละค่ากับในเครื่อง |
| `DEMO_MODE` | Settings → Environment Variables | — | เว็บสาธิตตั้ง `true` · ร้านจริงไม่ต้องตั้ง |

ทุก deploy รัน `npm run vercel-build` = **migrate ก่อน build** อัตโนมัติ · เปิดร้านจริงครั้งแรก: DB ว่าง (ไม่มีบัญชีสาธิต) → สร้างผู้ดูแลระบบจากเครื่องตัวเองโดยชี้ `DATABASE_URL` ไปที่ Neon:

```bash
DATABASE_URL='<neon url>' ADMIN_PASSWORD='…' npm run admin:create -- owner "เจ้าของร้าน"
```

เว็บสาธิต: `DATABASE_URL='<neon url>' npm run seed -- --yes-wipe-remote` · ตรวจสุขภาพ: `GET /api/health` (อ่านอย่างเดียว)
