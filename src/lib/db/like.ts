/** คำค้นจากผู้ใช้ → pattern ของ ILIKE แบบ "มีคำนี้อยู่" — escape % _ \ ไม่ให้กลายเป็น wildcard */
export function likePattern(needle: string): string {
  return `%${needle.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
