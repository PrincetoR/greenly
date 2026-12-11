import { STICKY_BAR } from '@/components/admin/sticky-bar';
import { Bone, BoneCard, times } from './parts';

/*
 * โครงหลังบ้านตอนเปลี่ยนหน้าช้า (พี่ต่อ 2026-12-10) — แทนเฉพาะคอลัมน์เนื้อหา แผงเมนูซ้ายยังอยู่
 * แบ่งตามรูปหน้า 3 แบบ: รายการ (แถวเครื่องมือ + ตาราง) · ภาพรวม (KPI + การ์ด) · ฟอร์ม (หน้าเพิ่ม/แก้ไข/ตั้งค่า)
 * ระยะลอกจากหน้าจริง (STICKY_BAR · การ์ดห่าง 12) — แก้หน้าหลังบ้านให้แก้ที่นี่ตาม
 */

function Toolbar() {
  return (
    <div className={`flex gap-3 ${STICKY_BAR}`}>
      <Bone className="h-10 flex-1" />
      <Bone className="hidden h-10 w-40 sm:block" />
      <Bone className="h-10 w-28" />
    </div>
  );
}

function List() {
  return (
    <>
      <Toolbar />
      <BoneCard>
        {times(8, (i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line px-3 py-3 last:border-b-0">
            <Bone className="size-10 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Bone className="h-3.5 w-2/3 max-w-80" />
              <Bone className="h-3 w-24" />
            </div>
            <Bone className="hidden h-4 w-20 sm:block" />
            <Bone className="h-7 w-16" />
          </div>
        ))}
      </BoneCard>
    </>
  );
}

function Overview({ toolbar }: { toolbar?: boolean }) {
  return (
    <>
      {toolbar && (
        <div className={`flex gap-2 ${STICKY_BAR}`}>
          {times(3, (i) => (
            <Bone key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {times(4, (i) => (
            <BoneCard key={i} className="flex flex-col gap-2 p-4">
              <Bone className="h-3 w-20" />
              <Bone className="h-7 w-28" />
              <Bone className="h-3 w-16" />
            </BoneCard>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {times(2, (i) => (
            <BoneCard key={i} className="flex flex-col gap-4 p-5">
              <Bone className="h-4 w-32" />
              {times(5, (j) => (
                <Bone key={j} className="h-3 w-full" />
              ))}
            </BoneCard>
          ))}
        </div>
      </div>
    </>
  );
}

function Form() {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex flex-col gap-3">
        {times(2, (i) => (
          <BoneCard key={i} className="flex flex-col gap-4 p-5">
            <Bone className="h-4 w-32" />
            {times(3, (j) => (
              <div key={j} className="flex flex-col gap-2">
                <Bone className="h-3 w-24" />
                <Bone className="h-11 w-full" />
              </div>
            ))}
          </BoneCard>
        ))}
      </div>
      <BoneCard className="flex flex-col gap-3 p-5">
        <Bone className="aspect-square w-full" />
        <Bone className="h-10 w-full" />
      </BoneCard>
    </div>
  );
}

/** โครงของหน้าหลังบ้านปลายทาง · null = หน้านั้นไม่ต้องมีโครง */
export function adminSkeletonFor(path: string) {
  if (!path.startsWith('/admin') || path.startsWith('/admin/login') || path.startsWith('/admin/forbidden') || path.startsWith('/admin/shipping/labels')) return null;
  const parts = path.split('/').filter(Boolean); // ['admin', 'products', 'new']
  if (parts.length === 1) return <Overview />;
  if (parts[1] === 'accounting') return parts.length === 2 ? <Overview toolbar /> : <List />;
  if (parts[1] === 'payments') return <Overview toolbar />;
  // หน้าเพิ่ม/แก้ไข (/admin/x/new · /admin/x/<id>) และหน้าตั้งค่าเป็นฟอร์ม
  if (parts.length >= 3 || parts[1] === 'settings' || parts[1] === 'theme') return <Form />;
  return <List />;
}
