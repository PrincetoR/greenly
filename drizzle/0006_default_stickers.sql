-- สติกเกอร์ตั้งต้นของป้ายขายดี/สินค้าใหม่บนการ์ด (พี่ต่อ 2026-12-14 — เดิมวาดตายตัวในโค้ด ย้ายมาเป็นสติกเกอร์ ปรับ/ปิดได้ที่ /admin/stamps)
-- รันครั้งเดียวต่อ DB · มีแล้ว (id ซ้ำ) ไม่ทับ · ลบทิ้งแล้วไม่กลับมาเอง
INSERT INTO "stamps" ("id", "name", "image", "corner", "size", "apply_all", "active", "sort_order", "design", "groups")
SELECT 's-bestseller', 'สินค้าขายดี', '', 'top-right', 18, false, true, COALESCE(MAX("sort_order"), 0) + 10,
  '{"style":"hang-ribbon","text":"{อันดับ}","tone":"media-sakura"}'::jsonb,
  '{"categoryIds":[],"collections":["bestsellers"]}'::jsonb
FROM "stamps"
ON CONFLICT ("id") DO NOTHING;--> statement-breakpoint
INSERT INTO "stamps" ("id", "name", "image", "corner", "size", "apply_all", "active", "sort_order", "design", "groups")
SELECT 's-new', 'สินค้าใหม่', '', 'top-right', 30, false, true, COALESCE(MAX("sort_order"), 0) + 10,
  '{"style":"corner-ribbon","text":"ใหม่","tone":"media-lavender"}'::jsonb,
  '{"categoryIds":[],"collections":["new"]}'::jsonb
FROM "stamps"
ON CONFLICT ("id") DO NOTHING;
