/**
 * ลำดับใหม่หลังลาก — รายการที่ลากอาจเป็นแค่ส่วนหนึ่ง (กรองค้นหา/ชิปชนิด) จึงวางลำดับใหม่ลงช่องเดิมที่ส่วนนั้นเคยครอง
 * ส่วนที่ไม่ได้แสดงอยู่ที่เดิม · id แปลก ๆ ที่ไม่มีในรายการถูกทิ้ง (ส่งมาจาก client เชื่อไม่ได้)
 */
export function mergeOrder(allIds: string[], reordered: string[]): string[] {
  const all = new Set(allIds);
  const picked = reordered.filter((id, i) => all.has(id) && reordered.indexOf(id) === i);
  const pickedSet = new Set(picked);
  let k = 0;
  return allIds.map((id) => (pickedSet.has(id) ? picked[k++] : id));
}

/** เลขลำดับที่เก็บ: ห่างกันทีละ 10 (1 → 10, 2 → 20 …) */
export const orderValue = (index: number) => (index + 1) * 10;

/** รายการใหม่ต่อท้ายสุด */
export const nextOrder = (current: number[]) => (current.length ? Math.max(...current) : 0) + 10;
