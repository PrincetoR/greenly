-- สติกเกอร์สินค้าแนะนำ = ตรามือยกนิ้วโป้ง (พี่ต่อ 2026-12-14) ผูกกลุ่มสินค้าแนะนำทั้งกลุ่ม · มุมซ้ายล่าง ไม่ชนริบบิ้นขายดี/ใหม่ (ขวาบน)
-- รันครั้งเดียวต่อ DB · มีแล้ว (id ซ้ำ) ไม่ทับ · ลบทิ้งแล้วไม่กลับมาเอง
INSERT INTO "stamps" ("id", "name", "image", "corner", "size", "apply_all", "active", "sort_order", "design", "groups")
SELECT 's-featured', 'สินค้าแนะนำ', '', 'bottom-left', 24, false, true, COALESCE(MAX("sort_order"), 0) + 10,
  '{"style":"thumb","text":"แนะนำ","tone":"media-aqua"}'::jsonb,
  '{"categoryIds":[],"collections":["featured"]}'::jsonb
FROM "stamps"
ON CONFLICT ("id") DO NOTHING;
