'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { buyNow } from '@/lib/actions/cart';
import type { CartActionState } from '@/lib/actions/cart';
import { Button } from '@/components/ui/button';

/**
 * ปุ่มหลักหน้าสินค้า "ซื้อสินค้า" (พี่ต่อ 2026-12-13 — แทนปุ่มใหญ่ใส่ตะกร้า) ใส่ตะกร้าแล้วพาไปหน้าชำระเงิน
 * · ใส่ตะกร้าเฉย ๆ เป็นปุ่มเล็กข้างหัวใจ (QuickAddButton size="bar")
 */
export function BuyNow({ productId, stock, refId }: { productId: string; stock: number; /** id บทความลูกค้าที่พามา */ refId?: string }) {
  const [state, action, pending] = useActionState<CartActionState, FormData>(buyNow, {});
  const soldOut = stock <= 0;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      {refId && <input type="hidden" name="ref" value={refId} />}
      <Button type="submit" size="lg" disabled={soldOut || pending} className="w-full gap-2">
        {soldOut ? 'สินค้าหมด' : pending ? <Loader2 className="size-5 animate-spin" aria-label="กำลังไปหน้าชำระเงิน" /> : 'ซื้อสินค้า'}
      </Button>
      {state.message && (
        <p role="status" className="self-start rounded-card bg-danger-soft px-2 py-1 text-sm text-danger-ink">
          {state.message}
        </p>
      )}
    </form>
  );
}
