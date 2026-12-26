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

export function orderLabId(order: {
  labId?: string;
  items?: Array<{ id?: string; snapshot?: { lab?: boolean; labId?: string } }>;
}): string {
  if (order.labId) return order.labId.toLowerCase();
  if (
    order.items?.some(
      (i) =>
        i.id?.startsWith('healthians:') ||
        i.snapshot?.labId?.toLowerCase() === 'healthians',
    )
  ) {
    return 'healthians';
  }
  return 'redcliffe';
}

export function labBookingMessage(order: {
  labId?: string;
  items?: Array<{ id?: string; snapshot?: { lab?: boolean; labId?: string } }>;
}): string {
  return orderLabId(order) === 'healthians'
    ? 'Your Healthians booking is confirmed. Payment will be collected by Healthians.'
    : 'Your Redcliffe booking is confirmed. Payment will be collected by Redcliffe.';
}

export function newestOrdersFirst<T extends { date: string }>(orders: T[]): T[] {
  const timestamp = (value: string) => {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
  };
  return [...orders].sort((a, b) => timestamp(b.date) - timestamp(a.date));
}
