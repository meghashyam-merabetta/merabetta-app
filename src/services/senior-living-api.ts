import { ImageSourcePropType } from "react-native";
import { ApiError, request, requestPdf } from "./customer-api";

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
  medicalFacilities?: Record<string, boolean | string> | null;
  servicesOffered?: Record<string, boolean | string> | null;
  facilityPricing?: Record<string, { from?: number; to?: number }> | null;
  image?: string | null;
  images?: string[];
  localImages?: ImageSourcePropType[];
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

export type SeniorLivingSubscriptionPurchase = {
  subscriptionId: string;
  checkoutId: string;
  planCode: string;
  planName: string;
  subscriptionStatus: string;
  paymentStatus: string;
  purchaseDate: string;
  startsAt: string | null;
  expiresAt: string | null;
  amountPaidPaise: number;
  currency: string;
  isTestOrder: boolean;
  invoiceAvailable: boolean;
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

export type OwnerEnquiryPayload = {
  ownerName: string;
  phone: string;
  email: string;
  homeName: string;
  totalCapacity?: number | null;
  city?: string | null;
  state?: string | null;
  organizationType?: "Government" | "Private" | "Trust/NGO" | "Other" | null;
  message?: string | null;
};

export const SENIOR_LIVING_SERVICE_LABELS: Record<string, string> = {
  assistedLiving: "Assisted Living",
  independentLiving: "Independent Living",
  dementiaCare: "Dementia Care",
  palliativeCare: "Palliative Care",
  homeHospital: "Home Hospital",
  dayCareServices: "Day Care Services",
  meals: "Nutritious Meals",
  recreationalActivities: "Recreational Activities",
  other: "Other Services",
};

export function isPreviewHomeId(id: string): boolean {
  return id.startsWith("preview-home-") || id.startsWith("preview-locked-");
}

function otherDetailsText(record?: Record<string, boolean | string> | null): string {
  return typeof record?.otherDetails === "string" ? record.otherDetails.trim() : "";
}

/** Human-readable label for a service or medical facility key, resolving "other" via otherDetails. */
export function seniorLivingItemLabel(
  record: Record<string, boolean | string> | null | undefined,
  key: string
): string {
  if (key === "other") {
    const custom = otherDetailsText(record);
    if (custom) return custom;
  }
  if (SENIOR_LIVING_SERVICE_LABELS[key]) return SENIOR_LIVING_SERVICE_LABELS[key];
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

/** Enabled keys of servicesOffered/medicalFacilities, ignoring *Details metadata keys. */
export function enabledSeniorLivingKeys(
  record?: Record<string, boolean | string> | null
): string[] {
  return Object.entries(record ?? {})
    .filter(
      ([key]) =>
        !/details$/i.test(key) && (key !== "other" || otherDetailsText(record).length > 0 || record?.other === true)
    )
    .filter(
      ([, value]) =>
        value === true ||
        (typeof value === "string" &&
          value.trim() !== "" &&
          !/^(false|no|0)$/i.test(value.trim()))
    )
    .map(([key]) => key);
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

  getSubscriptions: () =>
    request<{ data: SeniorLivingSubscriptionPurchase[] }>("/senior-living/subscriptions"),

  downloadInvoice: (checkoutId: string, isTestOrder = false) => {
    const trimmed = checkoutId.trim();
    if (!trimmed) {
      return Promise.reject(
        new ApiError(
          "This subscription checkout reference is not valid for invoice download.",
          422
        )
      );
    }
    const safeId = trimmed.replace(/[^a-zA-Z0-9._-]/g, "_") || "subscription";
    const fallback = `${isTestOrder ? "Test-" : ""}Senior-Living-Invoice-${safeId}.pdf`;
    return requestPdf(
      `/senior-living/subscription/checkout/${encodeURIComponent(trimmed)}/invoice`,
      fallback
    );
  },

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

  submitContactEnquiry: (body: {
    name: string;
    email: string;
    phone: string;
    message: string;
  }) => request<{ enquiryId: string; message: string }>("/contact-enquiries", "POST", body),

  submitOwnerEnquiry: (body: OwnerEnquiryPayload) =>
    request<{ id: string; createdAt: string; message: string }>(
      "/old-age-homes/owner-enquiries",
      "POST",
      body
    ),

  listEnquiries: () =>
    request<{ data: SeniorLivingEnquiry[] }>("/senior-living/enquiries"),

  getWishlist: () => request<{ data: { id: string }[] }>("/wishlist"),

  saveHomeWishlist: (homeId: string) =>
    request<unknown>(`/wishlist/items/home:${encodeURIComponent(homeId)}`, "PUT", {}),

  removeHomeWishlist: (homeId: string) =>
    request<unknown>(`/wishlist/items/home:${encodeURIComponent(homeId)}`, "DELETE", {}),
};
