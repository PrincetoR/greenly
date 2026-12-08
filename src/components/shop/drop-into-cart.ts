/**
 * ของชิ้นเล็กหล่นลงตะกร้ามุมขวาบน แล้วตะกร้ายุบเด้งรับ — เรียกหลังใส่ตะกร้าสำเร็จเท่านั้น
 * เล่นอยู่ตรงไอคอนอย่างเดียว (พี่ต่อ: รูปย่อแล้ววิ่งข้ามจอไปหาตะกร้าดูโบราณ ห้ามทำกลับ)
 */
export function dropIntoCart() {
  const cart = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!cart || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const box = cart.getBoundingClientRect();
  const item = document.createElement('span');
  item.setAttribute('aria-hidden', 'true');
  item.dataset.cartDrop = '';
  item.className = 'pointer-events-none fixed z-[70] size-2.5 rounded-[3px] bg-aqua';
  // จุดปลายทาง = ปากตะกร้า (กลางไอคอน เยื้องซ้ายนิดเพราะมีป้ายจำนวนมุมขวาบน)
  Object.assign(item.style, { left: `${box.left + box.width / 2 - 5}px`, top: `${box.top + box.height / 2 - 7}px` });
  document.body.append(item);

  const fall = item.animate(
    [
      { transform: 'translateY(-30px) rotate(-30deg) scale(0)', opacity: 0 },
      { transform: 'translateY(-28px) rotate(0) scale(1.2)', opacity: 1, offset: 0.3 },
      { transform: 'translateY(-26px) rotate(10deg) scale(1)', opacity: 1, offset: 0.45, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
      { transform: 'translateY(0) rotate(90deg) scale(0.8)', opacity: 1, offset: 0.9 },
      { transform: 'translateY(3px) rotate(100deg) scale(0.3)', opacity: 0 },
    ],
    { duration: 520 },
  );
  fall.onfinish = () => {
    item.remove();
    cart.animate(
      [
        { transform: 'translateY(0) scale(1, 1)' },
        { transform: 'translateY(3px) scale(1.2, 0.78)', offset: 0.2 },
        { transform: 'translateY(-3px) scale(0.9, 1.14)', offset: 0.45 },
        { transform: 'translateY(1px) scale(1.06, 0.95)', offset: 0.7 },
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: 480, easing: 'ease-out' },
    );
  };
  fall.oncancel = () => item.remove();
}
