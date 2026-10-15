export function totals(
  items: { price: number; mrp: number; quantity: number }[],
  coupon: boolean,
) {
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const mrp = items.reduce((n, i) => n + i.mrp * i.quantity, 0);
  const discount = coupon ? Math.min(200, Math.round(subtotal * 0.2)) : 0;
  const delivery = subtotal === 0 || subtotal >= 499 ? 0 : 40;
  return {
    subtotal,
    mrp,
    discount,
    delivery,
    total: subtotal - discount + delivery,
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
