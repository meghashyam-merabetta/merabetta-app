export type Delivery = { status?: string | null; deliveredAt?: string | null; returnWindowDays?: number; returnEligibleUntil?: string | null };
export function orderDelivery(order: { status: string; deliveryTracking?: Delivery }, tracking?: Delivery) {
  const status = String(tracking?.status || '').trim().toLowerCase();
  const savedStatus = String(order.deliveryTracking?.status || '').trim().toLowerCase();
  return {
    delivered: ['delivered', 'dl'].includes(status) || ['delivered', 'dl'].includes(savedStatus) || order.status.trim().toLowerCase() === 'delivered',
    deliveredAt: tracking?.deliveredAt || order.deliveryTracking?.deliveredAt || null,
    returnEligibleUntil: tracking?.returnEligibleUntil || order.deliveryTracking?.returnEligibleUntil || null,
    returnWindowDays: tracking?.returnWindowDays ?? order.deliveryTracking?.returnWindowDays,
  };
}
