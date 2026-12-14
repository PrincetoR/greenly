import type { Product } from '@/lib/types';
import { shownStampsFor } from '@/lib/stamp-context';
import { StampOverlay } from './stamp-overlay';

/** ตราของสินค้า (server) — ที่ที่ไม่ได้คิดสติกเกอร์ไว้ก่อน เรียกใช้ตรง ๆ ได้ */
export async function ProductStamps({ product }: { product: Product }) {
  return <StampOverlay stamps={await shownStampsFor(product)} />;
}
