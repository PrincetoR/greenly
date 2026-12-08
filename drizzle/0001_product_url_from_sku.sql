-- URL สินค้าเปลี่ยนจาก slug ชื่อ เป็น SKU (พี่ต่อสั่ง 2026-12-08) — ย้ายสินค้าเดิมให้เป็นรูปแบบเดียวกัน
-- SKU ไม่เคยถูกกันซ้ำ: ตัวที่ซ้ำต่อท้ายด้วย id ไม่ให้ชน unique แล้ว deploy ล้ม
WITH base AS (
  SELECT "id", "created_at", COALESCE(NULLIF(trim(both '-' from regexp_replace(lower("sku"), '[^a-z0-9ก-๙]+', '-', 'g')), ''), "id") AS s
  FROM "products"
), ranked AS (
  SELECT "id", s, row_number() OVER (PARTITION BY s ORDER BY "created_at", "id") AS n FROM base
)
UPDATE "products" AS p
SET "slug" = CASE WHEN r.n = 1 THEN r.s ELSE r.s || '-' || r."id" END
FROM ranked AS r
WHERE p."id" = r."id";
