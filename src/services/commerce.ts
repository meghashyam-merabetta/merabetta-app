export type PricingSettings = { product_delivery_charge_paise: number; product_delivery_below_paise: number; product_handling_charge_paise: number; product_handling_below_paise: number; lab_collection_charge_paise: number; lab_collection_below_paise: number; lab_markup_percent: number };
export type Coupon = { code: string; scope: "labs" | "products" | "both"; percent: number | string; max_discount_paise: number };
export function totals(
  items: { price: number; mrp: number; quantity: number; couponEligible?: boolean; labId?: string }[],
  coupon: Coupon | null | false,
  scope: "labs" | "products" = "products",
  settings?: PricingSettings,
) {
  const subtotalPaise = items.reduce((n, i) => n + Math.round(i.price * 100) * i.quantity, 0);
  const subtotal = subtotalPaise / 100;
  const mrp = items.reduce((n, i) => n + i.mrp * i.quantity, 0);
  const eligiblePaise = scope === "labs"
    ? items.reduce((n, i) => n + (i.couponEligible === true ? Math.round(i.price * 100) * i.quantity : 0), 0)
    : subtotalPaise;
  const discount = coupon ? Math.min(eligiblePaise, Number(coupon.max_discount_paise), Math.ceil(eligiblePaise * Number(coupon.percent) / 10000) * 100) / 100 : 0;
  const rules = settings || { product_delivery_charge_paise: 4000, product_delivery_below_paise: 49900, product_handling_charge_paise: 0, product_handling_below_paise: 0, lab_collection_charge_paise: 15000, lab_collection_below_paise: 59900 };
  const handling = scope === "products" && items.length > 0 && subtotalPaise < rules.product_handling_below_paise ? rules.product_handling_charge_paise / 100 : 0;
  const delivery = scope === "labs" ? (items.length > 0 && Math.round((subtotal - discount) * 100) < rules.lab_collection_below_paise ? rules.lab_collection_charge_paise / 100 : 0) : (items.length === 0 || subtotalPaise >= rules.product_delivery_below_paise ? 0 : rules.product_delivery_charge_paise / 100);
  const exactTotal = Math.round((subtotal - discount + delivery + handling) * 100) / 100;
  // Healthians accepts only integer rupees in discounted_price.
  const total = scope === 'labs' && items.length > 0 && items.every(item => item.labId === 'healthians') ? Math.round(exactTotal) : exactTotal;
  return {
    subtotal,
    mrp,
    discount,
    delivery,
    handling,
    total,
    ...(total !== exactTotal ? { roundOff: Math.round((total - exactTotal) * 100) / 100 } : {}),
    savings: Math.max(0, mrp - subtotal + discount),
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
