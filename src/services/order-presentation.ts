export function orderLabel(order: { id: string; orderNumber?: string; kind?: string; providerBookingId?: string }, isLab = false) {
  if (order.kind === 'labs' || order.providerBookingId || isLab) {
    return order.providerBookingId ? `Booking #${order.providerBookingId}` : 'Booking pending';
  }
  return `Order #${order.orderNumber || order.id}`;
}

export function orderDate(value: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
  }) + ' \u00b7 ' + date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
  });
}
