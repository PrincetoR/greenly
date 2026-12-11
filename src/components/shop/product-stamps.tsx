import type { Product } from '@/lib/types';
import { loadStamps } from '@/lib/db/stamps';
import { stampsForProduct } from '@/lib/stamps';
import { StampOverlay } from './stamp-overlay';

/** ตราของสินค้า (server) — การ์ดสินค้าเรียกใช้ตรง ๆ ไม่ต้องส่ง stamps ผ่านทุกหน้า */
export async function ProductStamps({ product }: { product: Product }) {
  return <StampOverlay stamps={stampsForProduct(product, await loadStamps())} />;
}
