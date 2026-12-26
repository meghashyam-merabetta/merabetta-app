import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import type { Gender, SavedAddress } from "./recipients";
export type Customer = { id: string; name: string; firstName: string; lastName: string; phone: string; email: string; dateOfBirth: string | null; gender: string | null; profileCompleted: boolean };
export type Account = { user: Customer; identities: { method: "phone" | "email"; contact: string }[]; addresses: SavedAddress[]; members: { id: string; name: string; relationship: "Self" | "Mother" | "Father" | "Spouse" | "Grandparent" | "Other"; phone: string; dateOfBirth?: string | null; age?: number | null; gender?: Gender | null }[]; token?: string };
const developmentHost = Constants.expoConfig?.hostUri?.split(":")[0];
const developmentBase = Platform.OS === "web" ? "http://localhost:3000" : `http://${developmentHost || (Platform.OS === "android" ? "10.0.2.2" : "localhost")}:3000`;
// Local web and API must share a site so browser session cookies survive login.
// Native builds continue to use the production/customer API configuration.
const localWeb = Platform.OS === "web" && __DEV__ &&
  typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const localWebBase = localWeb ? `${window.location.protocol}//${window.location.hostname}:3000` : '';
// TEMPORARY local override: prioritize EXPO_PUBLIC_CUSTOMER_API_URL over localWebBase (revert before pushing).
const base = (process.env.EXPO_PUBLIC_CUSTOMER_API_URL || (localWeb ? localWebBase : (__DEV__ ? developmentBase : ""))).replace(/\/$/, "");
const key = "merabetta-customer-token";
let token: string | null = null;
let sessionVersion = 0;
const expiredListeners = new Set<() => void>();
export function onSessionExpired(listener: () => void) {
  expiredListeners.add(listener);
  return () => { expiredListeners.delete(listener); };
}
export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public checkoutId?: string) { super(message); }
}
export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  if (!base) throw new Error("Set EXPO_PUBLIC_CUSTOMER_API_URL for this app build.");
  if (Platform.OS !== "web" && !token) token = await SecureStore.getItemAsync(key);
  const requestVersion = sessionVersion;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), path === "/redcliffe/catalog" || path.startsWith("/healthians/catalog") ? 120000 : path.includes("/report") ? 45000 : (path.startsWith("/lab-bookings") || path.startsWith("/orders")) && method === "POST" ? 45000 : 15000);
  try {
    const response = await fetch(base + "/api/app" + path, {
      method, signal: controller.signal, credentials: Platform.OS === "web" ? "include" : "omit",
      headers: {
        "Content-Type": "application/json",
        ...(Platform.OS !== "web" ? { "X-App-Client": "native", ...(token ? { Authorization: `Bearer ${token}` } : {}) } : {}),
        ...(extraHeaders ?? {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 401 && !path.startsWith('/auth/otp/') && requestVersion === sessionVersion) {
      // Ignore failures from requests belonging to an older login.
      const clearing = clearToken();
      expiredListeners.forEach(listener => listener());
      await clearing;
    }
    const data = response.status === 204 ? undefined : await response.json();
    if (!response.ok) throw new ApiError(data?.details?.[0]?.message || data?.error || "Request failed", response.status,
      typeof data?.code === 'string' ? data.code : undefined,
      typeof data?.checkoutId === 'string' && /^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(data.checkoutId) ? data.checkoutId : undefined);
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error("Could not reach the API. Check your connection and API server URL.");
  } finally { clearTimeout(timer); }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function parsePdfDispositionFilename(disposition: string | null, fallback: string): string {
  if (!disposition) return fallback;
  const quoted = disposition.match(/filename\s*=\s*"([^"\r\n]+)"/i)?.[1];
  const bare = disposition.match(/filename\s*=\s*([^;\r\n]+)/i)?.[1];
  const candidate = (quoted || bare || "").trim().replace(/^["']|["']$/g, "");
  if (candidate && /^[a-zA-Z0-9_. -]+\.pdf$/i.test(candidate)) {
    return candidate;
  }
  return fallback;
}

export async function requestPdf(
  path: string,
  fallbackFilename: string,
): Promise<{ base64: string; filename: string; isTestInvoice: boolean }> {
  if (!base) throw new Error("Set EXPO_PUBLIC_CUSTOMER_API_URL for this app build.");
  if (Platform.OS !== "web" && !token) token = await SecureStore.getItemAsync(key);
  const requestVersion = sessionVersion;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(base + "/api/app" + path, {
      method: "GET",
      signal: controller.signal,
      credentials: Platform.OS === "web" ? "include" : "omit",
      headers: {
        Accept: "application/pdf",
        ...(Platform.OS !== "web"
          ? { "X-App-Client": "native", ...(token ? { Authorization: `Bearer ${token}` } : {}) }
          : {}),
      },
    });
    if (response.status === 401 && requestVersion === sessionVersion) {
      const clearing = clearToken();
      expiredListeners.forEach((listener) => listener());
      await clearing;
    }
    if (!response.ok) {
      let parsed: { error?: string; details?: { message?: string }[] } | undefined;
      try {
        parsed = await response.json();
      } catch {
        // Non-JSON error response.
      }
      throw new ApiError(
        parsed?.details?.[0]?.message || parsed?.error || "Request failed",
        response.status,
      );
    }
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    const bytes = new Uint8Array(await response.arrayBuffer());
    const hasPdfHeader =
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d;
    if (!contentType.includes("application/pdf") || !hasPdfHeader) {
      throw new ApiError("The invoice PDF could not be verified. Please try again later.", 502);
    }
    const filename = parsePdfDispositionFilename(
      response.headers.get("content-disposition"),
      fallbackFilename,
    );
    const invoiceType = (response.headers.get("x-invoice-type") || "").trim().toLowerCase();
    const isTestInvoice = invoiceType === "test" || /^test-/i.test(filename);
    return { base64: bytesToBase64(bytes), filename, isTestInvoice };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error("Could not reach the API. Check your connection and API server URL.");
  } finally {
    clearTimeout(timer);
  }
}
export async function saveAccountSession(data: Account): Promise<Account> {
  ++sessionVersion;
  if (Platform.OS !== "web" && data.token) {
    token = data.token;
    await SecureStore.setItemAsync(key, token);
  }
  delete data.token;
  return data;
}
export const customerApi = {
  requestOtp: (method: "phone" | "email", contact: string) => request<{ challengeId: string; devCode?: string; expiresIn: number; resendAfter: number }>("/auth/otp/request", "POST", { method, contact }),
  verifyOtp: async (challengeId: string, code: string) => {
    const data = await request<Account>("/auth/otp/verify", "POST", { challengeId, code, deviceInfo: { platform: Platform.OS, osVersion: String(Platform.Version) } });
    ++sessionVersion;
    if (Platform.OS !== "web" && data.token) { token = data.token; await SecureStore.setItemAsync(key, token); }
    delete data.token;
    return data;
  },
  me: () => request<Account>("/auth/me"),
  profile: (body: unknown) => request<Account>("/customers/me/profile", "PUT", body),
  saveAddress: (body: unknown, id?: string) => request<Account>("/customers/me/addresses" + (id ? `/${id}` : ""), id ? "PUT" : "POST", body),
  saveMember: (body: unknown, id?: string) => request<Account>("/customers/me/family-members" + (id ? `/${id}` : ""), id ? "PUT" : "POST", body),
  deleteAddress: (id: string) => request<Account>(`/customers/me/addresses/${id}`, "DELETE", {}),
  deleteMember: (id: string) => request<Account>(`/customers/me/family-members/${id}`, "DELETE", {}),
  logout: async () => {
    try { await (await import("./push-device")).unlinkPushDevice(); } catch {}
    await request("/auth/logout-all", "POST", {});
    await clearToken();
  },
  deleteAccount: async () => { await request("/customers/me", "DELETE", {}); await clearToken(); },
};
export async function clearToken() {
  ++sessionVersion;
  token = null;
  if (Platform.OS !== "web") await SecureStore.deleteItemAsync(key);
  try { (await import("./order-invoice")).clearInvoiceCache(); } catch {}
}
