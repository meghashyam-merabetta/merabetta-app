import { request } from "./customer-api";

export type SeniorLivingService =
  | "assistedLiving"
  | "independentLiving"
  | "dementiaCare"
  | "palliativeCare"
  | "homeHospital"
  | "dayCareServices"
  | "meals"
  | "recreationalActivities"
  | "other";

export type OldAgeHome = {
  id: string;
  locked: boolean;
  organizationType: string;
  city: string;
  state: string;
  name?: string;
  subtitle?: string;
  homeName?: string;
  yearEstablished?: number | null;
  address?: string;
  pinCode?: string | null;
  website?: string | null;
  totalCapacity?: number | null;
  currentResidents?: number | null;
  availableCapacity?: number | null;
  medicalFacilities?: Record<string, boolean> | null;
  servicesOffered?: Record<string, boolean> | null;
  facilityPricing?: Record<string, { from?: number; to?: number }> | null;
  image?: string | null;
  images?: string[];
  video?: string | null;
  facilityPhotographs?: string[];
  facilityVideo?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type SeniorLivingPlan = {
  planId: string;
  planName: string;
  description: string;
  priceInr: number;
  mrpInr: number;
  amountPaise: number;
  currency: string;
  durationMonths: number;
  unlockLimit: number;
  searchRadiusKm: number;
  active: boolean;
};

export type SeniorLivingSubscription = {
  id: string;
  planId: string;
  status: string;
  isTest: boolean;
  priceInr: number;
  durationMonths: number;
  unlockLimit: number;
  searchRadiusKm: number;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  unlockedHomeIds: string[];
  startsAt: string;
  expiresAt: string;
  admissionHomeId: string | null;
  admissionStatus: string;
  admissionReportedAt: string | null;
  refundStatus: string;
  refundReference: string | null;
};

export type RazorpayLaunch = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
};

export type RazorpayConfirmation = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type SubscriptionCheckout = {
  checkoutId: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentProvider: string;
  isTestOrder: boolean;
  total: number;
  paymentUrl: string | null;
  paymentReturnUrl: string | null;
  receiptUrl: string | null;
  razorpay?: RazorpayLaunch;
  subscription: SeniorLivingSubscription | null;
};

export type SeniorLivingEnquiry = {
  id: string;
  homeId: string;
  homeName?: string;
  city?: string;
  state?: string;
  name: string;
  phone: string;
  email: string;
  residentRelation?: string;
  serviceInterested?: string;
  preferredVisitDate?: string;
  message?: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
};

export type ListHomesParams = {
  limit?: number;
  offset?: number;
  cursor?: string;
  city?: string;
  state?: string;
  service?: SeniorLivingService | "";
  q?: string;
};

export type CheckoutPayload = {
  requestKey: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
};

export type EnquiryPayload = {
  homeId: string;
  name: string;
  phone: string;
  email: string;
  residentRelation: string;
  serviceInterested: string;
  preferredVisitDate?: string;
  message?: string;
};

function toQuery(params: ListHomesParams): string {
  const qs = new URLSearchParams();
  if (params.limit !== undefined) qs.set("limit", String(params.limit));
  if (params.offset !== undefined) qs.set("offset", String(params.offset));
  if (params.cursor) qs.set("cursor", params.cursor);
  if (params.city?.trim()) qs.set("city", params.city.trim());
  if (params.state?.trim()) qs.set("state", params.state.trim());
  if (params.service) qs.set("service", params.service);
  if (params.q?.trim()) qs.set("q", params.q.trim());
  const str = qs.toString();
  return str ? `?${str}` : "";
}

/** Generate a UUID v4-shaped requestKey (36 chars, within 10..100). */
export function makeRequestKey(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const seniorLivingApi = {
  listHomes: (params: ListHomesParams = {}) =>
    request<{ data: OldAgeHome[]; total: number; nextCursor: string | null }>(
      `/old-age-homes${toQuery(params)}`
    ),

  getHome: (id: string) =>
    request<{ data: OldAgeHome }>(`/old-age-homes/${encodeURIComponent(id)}`),

  getPlan: () => request<{ data: SeniorLivingPlan }>("/senior-living/plan"),

  getSubscription: () =>
    request<{ data: SeniorLivingSubscription | null }>("/senior-living/subscription"),

  createCheckout: (body: CheckoutPayload) =>
    request<{ data: SubscriptionCheckout }>(
      "/senior-living/subscription/checkout",
      "POST",
      body
    ),

  getCheckoutStatus: (checkoutId: string) =>
    request<{ data: SubscriptionCheckout }>(
      `/senior-living/subscription/checkout/${encodeURIComponent(checkoutId)}`
    ),

  confirmPayment: (checkoutId: string, body: RazorpayConfirmation) =>
    request<{ data: SubscriptionCheckout }>(
      `/senior-living/subscription/checkout/${encodeURIComponent(checkoutId)}/payment-confirmation`,
      "POST",
      body
    ),

  confirmAdmission: (homeId: string, notes?: string) =>
    request<{ data: SeniorLivingSubscription }>(
      "/senior-living/subscription/admission-confirm",
      "POST",
      { homeId, ...(notes?.trim() ? { notes: notes.trim() } : {}) }
    ),

  submitEnquiry: (body: EnquiryPayload) =>
    request<{ data: SeniorLivingEnquiry }>("/senior-living/enquiries", "POST", body),

  listEnquiries: () =>
    request<{ data: SeniorLivingEnquiry[] }>("/senior-living/enquiries"),

  getWishlist: () => request<{ data: { id: string }[] }>("/wishlist"),

  saveHomeWishlist: (homeId: string) =>
    request<unknown>(`/wishlist/items/home:${encodeURIComponent(homeId)}`, "PUT", {}),

  removeHomeWishlist: (homeId: string) =>
    request<unknown>(`/wishlist/items/home:${encodeURIComponent(homeId)}`, "DELETE", {}),
};
