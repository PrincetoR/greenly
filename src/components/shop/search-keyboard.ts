/**
 * ช่องค้นหาตัวแทนที่ขึ้นทันทีตอนแตะปุ่ม (พี่ต่อ 2026-12-09: หน้านี้ไม่มีเนื้อหา ต้องไม่รอเน็ต)
 * วางทับตำแหน่งช่องจริงพอดี พิมพ์ได้เลย แล้วส่งคำและโฟกัสต่อให้ช่องจริงตอนหน้า /search มาถึง
 * ต้องสร้างและ focus ในจังหวะนิ้วแตะ ไม่งั้น iOS ไม่เปิดคีย์บอร์ดให้
 */
const ID = 'search-keyboard-holder';
/** บอกคนฟัง (แว่นขยายของโปรไฟล์) ว่าช่องค้นหาเพิ่งโผล่หรือหายไป */
export const SEARCH_BOX_EVENT = 'search:box';
const announce = () => window.dispatchEvent(new Event(SEARCH_BOX_EVENT));
const ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>';

export function dropKeyboard() {
  document.getElementById(ID)?.parentElement?.remove();
  announce();
}

export function holdKeyboard() {
  dropKeyboard();
  const box = document.createElement('div');
  // ตำแหน่ง = ใต้ header 16px เท่าช่องจริงในหน้า /search
  box.className = 'fixed inset-x-4 top-[calc(81px+var(--bar-h))] z-30 md:hidden';
  box.innerHTML = ICON;
  const holder = document.createElement('input');
  holder.id = ID;
  holder.type = 'search';
  holder.autocomplete = 'off';
  holder.placeholder = 'ค้นหาสินค้าและโปรโมชัน';
  holder.setAttribute('aria-label', 'คำค้น');
  // หน้าตาเดียวกับช่องใน SearchBox — ตัวอักษร 16px กัน iOS ซูมหน้าเข้าตอนโฟกัส
  holder.className = 'h-12 pr-10! pl-10! text-base [&::-webkit-search-cancel-button]:hidden';
  box.prepend(holder);
  document.body.appendChild(box);
  holder.focus();
  announce();
  // เผื่อเปลี่ยนหน้าไม่สำเร็จ ไม่ให้ช่องตัวแทนค้าง
  setTimeout(() => box.remove(), 20000);
}

/** คืนคำที่รับต่อมาจากช่องตัวแทน (ว่าง = ไม่มี) */
export function handOverKeyboard(target: HTMLInputElement | null): string {
  if (!target) return '';
  const holder = document.getElementById(ID) as HTMLInputElement | null;
  // ต้องโฟกัสช่องจริงก่อนลบช่องตัวแทน ไม่งั้นคีย์บอร์ดหุบ
  target.focus();
  if (!holder) return '';
  const typed = holder.value;
  dropKeyboard();
  if (!typed) return '';
  const value = typed + target.value;
  // พิมพ์ทันก่อนหน้ามา: ใส่ค่าผ่าน setter ของเบราว์เซอร์ให้ onChange ของ React ทำงาน
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(target, value);
  target.dispatchEvent(new Event('input', { bubbles: true }));
  return value;
}
