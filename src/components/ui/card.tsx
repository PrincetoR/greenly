import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/** กล่องพื้นขาวขอบบาง — หน่วยพื้นฐานของทั้งหน้าร้านและหลังบ้าน */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  // cap: ขอบบนโค้งตอนเลื่อนจมใต้ header/แถวเครื่องมือ (globals.css) — ห้ามใส่ padding ที่ Card เอง (ขอบโค้งไปไม่ถึงท้ายการ์ด) ใส่ที่กล่องข้างใน
  return <div className={cn('cap rounded-card bg-surface border border-line', className)} {...rest} />;
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      {/* กล่องหัวข้อขอพื้นที่อย่างน้อย 240px แล้วขยายเต็ม — คำอธิบายยาวจะตัดบรรทัดในกล่อง ไม่ดัน action ตกไปบรรทัดใหม่ (จอแคบยังตกได้) */}
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
