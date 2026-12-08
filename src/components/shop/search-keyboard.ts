/**
 * iOS เปิดคีย์บอร์ดให้เฉพาะตอน focus() เกิดในจังหวะนิ้วแตะ แต่ช่องค้นหาจริงมาหลังเปลี่ยนหน้าเสร็จ
 * จึงโฟกัสช่องล่องหนไว้ก่อนตอนกด (คีย์บอร์ดขึ้นทันที) แล้วส่งต่อให้ช่องจริงตอนหน้า /search มาถึง
 */
const ID = 'search-keyboard-holder';

export function holdKeyboard() {
  document.getElementById(ID)?.remove();
  const holder = document.createElement('input');
  holder.id = ID;
  holder.type = 'search';
  holder.setAttribute('aria-label', 'คำค้น');
  // ตัวอักษร 16px กัน iOS ซูมหน้าเข้าตอนโฟกัส · ห้ามบีบช่องให้เล็ก Chrome จะวางตัวอักษรไทยสลับตำแหน่ง
  holder.style.cssText = 'position:fixed;top:0;left:0;width:200px;opacity:0;pointer-events:none;font-size:16px;';
  document.body.appendChild(holder);
  holder.focus();
  // เผื่อเปลี่ยนหน้าไม่สำเร็จ ไม่ให้ช่องล่องหนค้าง
  setTimeout(() => holder.remove(), 8000);
}

/** คืนคำที่รับต่อมาจากช่องล่องหน (ว่าง = ไม่มี) */
export function handOverKeyboard(target: HTMLInputElement | null): string {
  if (!target) return '';
  const holder = document.getElementById(ID) as HTMLInputElement | null;
  // ต้องโฟกัสช่องจริงก่อนลบช่องล่องหน ไม่งั้นคีย์บอร์ดหุบ
  target.focus();
  if (!holder) return '';
  const typed = holder.value;
  holder.remove();
  if (!typed) return '';
  const value = typed + target.value;
  // พิมพ์ทันก่อนหน้ามา: ใส่ค่าผ่าน setter ของเบราว์เซอร์ให้ onChange ของ React ทำงาน
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(target, value);
  target.dispatchEvent(new Event('input', { bubbles: true }));
  return value;
}
