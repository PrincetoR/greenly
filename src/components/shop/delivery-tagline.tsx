import type { CSSProperties } from 'react';
import { SideIcon } from '@/components/side-icons';

/**
 * สโลแกนบนแถบสถานะ: รถส่งของ (ไอคอนเดียวกับเมนูจัดส่ง) วิ่งไปทางขวา ข้อความค่อย ๆ โผล่ตามท้ายรถ (พี่ต่อสั่ง)
 * จอดค้างให้อ่าน แล้วรถหันตัว 90° จนเห็นเป็นขีดและจางหาย ข้อความจางตาม พอเกือบหายรถค่อยแล่นเข้าจากซ้ายแล้ววิ่งออกมา
 * ท่าอยู่ใน app/side-icons.css (.delivery-*)
 */
export function DeliveryTagline({ text }: { text: string }) {
  return (
    <p className="delivery relative min-w-0 pr-9 font-medium whitespace-nowrap">
      <span className="relative inline-block">
        <span className="delivery-text block">{text}</span>
        {/* ราง = กว้างเท่าข้อความ เลื่อนราง 100% รถจึงวิ่งจากตัวแรกไปจอดท้ายตัวสุดท้ายพอดี */}
        <span className="delivery-track pointer-events-none absolute inset-0" aria-hidden>
          {/* เส้นความเร็วอยู่ในช่องว่างระหว่างข้อความกับรถ — เห็นเฉพาะตอนวิ่ง */}
          <span className="delivery-lines absolute top-1/2 left-0.5 flex w-3 -translate-y-1/2 flex-col items-end gap-[2px] opacity-0">
            <i className="h-px w-2 bg-current" />
            <i className="h-px w-3 bg-current" />
            <i className="h-px w-1.5 bg-current" />
          </span>
          {/* ตัวรถตอนมองจากท้าย (หันไปแล้ว 90°) = ขีดตั้งกลางตัวรถ */}
          <span className="delivery-edge absolute top-1/2 left-[23px] h-3 w-0.5 -translate-y-1/2 rounded-full bg-current opacity-0" />
          <span className="delivery-truck icon-live absolute top-1/2 left-4 -translate-y-1/2 [&>svg]:size-4" style={{ '--si-duration': '0.65s' } as CSSProperties}>
            <SideIcon name="shipping" />
          </span>
        </span>
      </span>
    </p>
  );
}
