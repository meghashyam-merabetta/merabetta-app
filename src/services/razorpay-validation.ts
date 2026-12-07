export type RazorpayLaunch = { key: string; order_id: string; amount: number; currency: string };
export type RazorpayResult = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

export function isRazorpayLaunch(value: RazorpayLaunch): boolean {
  return /^rzp_(?:test|live)_[A-Za-z0-9]+$/.test(value?.key || '') &&
    /^order_[A-Za-z0-9]+$/.test(value?.order_id || '') &&
    Number.isSafeInteger(value?.amount) && value.amount > 0 && value.currency === 'INR';
}
export function isRazorpayResult(value: RazorpayResult, expectedOrder: string): boolean {
  return value?.razorpay_order_id === expectedOrder &&
    /^pay_[A-Za-z0-9]+$/.test(value?.razorpay_payment_id || '') &&
    /^[a-f0-9]{64}$/i.test(value?.razorpay_signature || '');
}
