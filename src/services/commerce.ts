export type Coupon = { code: string; scope: "labs" | "products" | "both"; percent: number | string; max_discount_paise: number };
export function totals(
  items: { price: number; mrp: number; quantity: number }[],
  coupon: Coupon | null | false,
  scope: "labs" | "products" = "products",
) {
  const subtotalPaise = items.reduce((n, i) => n + Math.round(i.price * 100) * i.quantity, 0);
  const subtotal = subtotalPaise / 100;
  const mrp = items.reduce((n, i) => n + i.mrp * i.quantity, 0);
  const discount = coupon ? Math.min(subtotalPaise, Number(coupon.max_discount_paise), Math.ceil(subtotalPaise * Number(coupon.percent) / 10000) * 100) / 100 : 0;
  const delivery = scope === "labs" ? (items.length > 0 && Math.round((subtotal - discount) * 100) < 59900 ? 150 : 0) : (subtotal === 0 || subtotal >= 499 ? 0 : 40);
  return {
    subtotal,
    mrp,
    discount,
    delivery,
    total: Math.round((subtotal - discount + delivery) * 100) / 100,
    savings: mrp - subtotal + discount,
  };
}
export const isEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export function verifyDemoOtp(
  code: string,
  issuedAt: number,
  now = Date.now(),
) {
  return code === "123456" && now - issuedAt < 300000 && now >= issuedAt;
}
