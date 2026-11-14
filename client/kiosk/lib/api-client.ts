// Same-origin by default. In production every request goes to a RELATIVE path (/api/...,
// /media/..., /ws/...) on whatever origin the page was loaded from, and this app's own Next
// server proxies it to the API (see next.config.js rewrites). That is the whole point: the public
// hostname is a Cloudflare quick tunnel that changes whenever cloudflared restarts, and a
// NEXT_PUBLIC_* value is inlined into the JS bundle at build time, so any hostname baked in
// here goes stale without a redeploy (Phase 6 §6.4).
//
// NEXT_PUBLIC_API_URL is now a DEVELOPMENT override only (.env.local points it at the local API
// so `next dev` works without the proxy). Leave it unset for production builds.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

/** Turn an API-returned asset URL into something an <img src> can use. */
export function assetUrl(url: string): string {
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

const BASE = API_BASE;

// In-memory access token — never stored in localStorage
let _accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  _accessToken = token;
}
export function getAccessToken() {
  return _accessToken;
}

type FetchOptions = RequestInit & {
  skipAuth?: boolean;
  /**
   * Phase 3 §3.1: "always pair [a loading button] with a timeout/error fallback so a
   * hung request doesn't spin forever with no escape." Every call site already clears
   * its own `isLoading` state in a `finally` block — the missing piece was that nothing
   * made a genuinely hung request (server accepts the connection, then never responds;
   * no network error, nothing for `finally` to react to) ever settle at all. 20s by
   * default; raised per-call for endpoints that legitimately take longer — the kiosk's
   * own capture-upload calls in particular, which send a real photo over whatever wifi
   * the kiosk PC has.
   */
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 20_000;

/** Fetch that rejects with a clear, catchable error after `timeoutMs` instead of hanging. */
function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

async function apiFetch<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const { skipAuth, timeoutMs = DEFAULT_TIMEOUT_MS, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (!skipAuth && _accessToken) {
    headers["Authorization"] = `Bearer ${_accessToken}`;
  }

  if (!(fetchOptions.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${BASE}${path}`,
      { ...fetchOptions, headers, credentials: "include" }, // send refresh-token cookie
      timeoutMs,
    );
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw Object.assign(new Error("The request timed out. Check your connection and try again."), {
        status: 0,
        timedOut: true,
      });
    }
    throw e;
  }

  if (res.status === 401 && !skipAuth && path !== "/api/auth/refresh") {
    // Try silent token refresh
    const refreshed = await silentRefresh();

    if (refreshed) {
      headers["Authorization"] = `Bearer ${_accessToken}`;
      const retry = await fetchWithTimeout(
        `${BASE}${path}`,
        { ...fetchOptions, headers, credentials: "include" },
        timeoutMs,
      );

      if (!retry.ok) {
        const err = await retry
          .json()
          .catch(() => ({ message: "Request failed" }));
        throw Object.assign(new Error(err.message ?? "Request failed"), {
          status: retry.status,
        });
      }
      return retry.json() as Promise<T>;
    }
    // Refresh failed — clear token, caller should redirect to login
    _accessToken = null;
    throw Object.assign(new Error("Session expired"), { status: 401 });
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request failed" }));
    throw Object.assign(new Error(err.message ?? "Request failed"), {
      status: res.status,
      errors: err.errors,
    });
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

async function silentRefresh(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      `${BASE}/api/auth/refresh`,
      { method: "POST", credentials: "include" },
      DEFAULT_TIMEOUT_MS,
    );
    if (!res.ok) return false;
    const data = await res.json();
    _accessToken = data.accessToken;
    return true;
  } catch {
    return false;
  }
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (body: {
    email: string;
    password: string;
    fullName: string;
    role: string;
  }) =>
    apiFetch<{ user: ApiUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
      skipAuth: true,
    }),

  login: (body: { email: string; password: string }) =>
    apiFetch<{ accessToken: string; user: ApiUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
      skipAuth: true,
    }),

  logout: () => apiFetch<void>("/api/auth/logout", { method: "POST" }),

  me: () => apiFetch<{ user: ApiUser }>("/api/auth/me"),
};

// ─── Items ────────────────────────────────────────────────────────────────────
export const itemsApi = {
  browse: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; items: ApiItem[] }>(`/api/items${qs}`);
  },

  getById: (id: string) => apiFetch<{ item: ApiItem }>(`/api/items/${id}`),

  /** Phase 5D: counts over ACTIVE items, per category and per price band (GET /api/items/summary, public). */
  summary: () =>
    apiFetch<{ total: number; categories: { name: string; count: number }[]; priceBuckets: { max: number; count: number }[] }>(
      "/api/items/summary",
    ),

  // Kiosk sell flow — no auth required
  // `open: false` checks the code without opening the locker; the "Open locker" button
  // calls it again with `open: true` (5 s per press, 2026-10-29).
  verifySellerCode: (code: string, open = true) =>
    // collect / collected (additive, Phase 5E E11.22): the rental ended with the item inside, so this opening is to take it back;
    // collected once the door really opened and the locker was freed.
    apiFetch<{ item: ApiItem; unlocked: boolean; collect?: boolean; collected?: boolean }>(
      "/api/items/verify-seller-code",
      {
        method: "POST",
        body: JSON.stringify({ code, open }),
        skipAuth: true,
      },
    ),

  subscriptionPlans: () =>
    apiFetch<{ plans: ApiLockerPlan[] }>("/api/items/plans", {
      skipAuth: true,
    }),

  myListings: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; items: ApiItem[] }>(
      `/api/items/my/listings${qs}`,
    );
  },

  create: (form: FormData) =>
    apiFetch<{ item: ApiItem }>("/api/items", {
      method: "POST",
      body: form,
      timeoutMs: 45_000,
    }),

  activate: (id: string) =>
    apiFetch<{ item: ApiItem }>(`/api/items/${id}/activate`, {
      method: "PATCH",
    }),

  remove: (id: string) =>
    apiFetch<{ item: ApiItem }>(`/api/items/${id}`, { method: "DELETE" }),

  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; items: ApiItem[] }>(
      `/api/items/admin/all${qs}`,
    );
  },
};

// ─── Wallet ───────────────────────────────────────────────────────────────────
export const walletApi = {
  balance: () => apiFetch<{ balance: string }>("/api/wallet/balance"),

  transactions: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; transactions: ApiWalletTxn[] }>(
      `/api/wallet/transactions${qs}`,
    );
  },

  topUp: (body: { amount: number; successUrl: string; cancelUrl: string }) =>
    apiFetch<{
      checkoutSessionId: string;
      checkoutUrl: string;
      amount: number;
    }>("/api/wallet/top-up", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

// ─── Orders ───────────────────────────────────────────────────────────────────
/** On a return: what the buyer gets back (verify-personal-code's optional `refund`, kiosk-return's `refund`). */
export interface ApiKioskRefund {
  status: "REQUESTED" | "PROCESSING" | "APPROVED" | "PARTIAL_APPROVED" | "DENIED";
  policy: "FULL" | "PARTIAL" | "DENY";
  buyerRefundAmount: string;
  requestedAt: string;
}

export const ordersApi = {
  myPurchases: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; orders: ApiOrder[] }>(
      `/api/orders/my/purchases${qs}`,
    );
  },

  mySales: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; orders: ApiOrder[] }>(
      `/api/orders/my/sales${qs}`,
    );
  },

  getById: (id: string) => apiFetch<{ order: ApiOrder }>(`/api/orders/${id}`),

  create: (itemId: string) =>
    apiFetch<{ order: ApiOrder }>("/api/orders", {
      method: "POST",
      body: JSON.stringify({ itemId }),
    }),

  // Kiosk pickup/return — no auth required, the code is the credential. Matches an order
  // in HELD (pickup) or REFUND_REQUESTED (return); real ESP unlock is a side effect,
  // reported honestly via `unlocked` (false when no ESP32 is attached, e.g. local dev).
  verifyPersonalCode: (code: string, open = true) =>
    apiFetch<{ order: ApiOrder; unlocked: boolean; refund?: ApiKioskRefund }>(
      "/api/orders/verify-personal-code",
      {
        method: "POST",
        body: JSON.stringify({ code, open }),
        skipAuth: true,
      },
    ),

  // The buyer finished the kiosk return (2026-11-08): the item is back, the refund waits for an admin (PROCESSING). A return
  // photo does the same on the API side; this is idempotent, so the kiosk calls it at the end either way. No money moves.
  kioskReturn: (code: string) =>
    apiFetch<{ refund: ApiKioskRefund & { id: string }; slotId: string }>("/api/orders/kiosk-return", {
      method: "POST",
      body: JSON.stringify({ code }),
      skipAuth: true,
    }),

  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; orders: ApiOrder[] }>(
      `/api/orders/admin/all${qs}`,
    );
  },

  complete: (id: string) =>
    apiFetch<{ order: ApiOrder }>(`/api/orders/${id}/complete`, {
      method: "POST",
    }),
};

// ─── Kiosk attract-loop ad slides (Phase 4 §4.2) ───────────────────────────────
export interface ApiKioskAdSlide {
  id: string;
  kind: "HOW_IT_WORKS" | "RECENT_ITEMS" | "SAFETY" | "QR";
  order: number;
  active: boolean;
  durationMs: number;
  heading: string;
  content: Record<string, unknown> | null;
}

/** Phase 5D: a seller's rating for the kiosk item screen (GET /api/reviews?sellerId=, public). */
export const reviewsApi = {
  forSeller: (sellerId: string) =>
    apiFetch<{ reviews: unknown[]; avgRating: number; totalReviews: number }>(`/api/reviews?sellerId=${encodeURIComponent(sellerId)}`),
};

/** The shop's public address right now (the tunnel hostname changes on every restart); url is null when the server does not know it. */
export const shopUrlApi = {
  get: () => apiFetch<{ url: string | null }>("/api/config/shop-url"),
};

export const kioskAdSlidesApi = {
  active: () => apiFetch<{ slides: ApiKioskAdSlide[] }>("/api/kiosk-ad-slides"),
};

// ─── Lockers ──────────────────────────────────────────────────────────────────
export const lockersApi = {
  all: () => apiFetch<{ slots: ApiLockerSlot[] }>("/api/lockers"),

  plans: () => apiFetch<{ plans: ApiLockerPlan[] }>("/api/lockers/plans"),

  getSlot: (slotId: string) =>
    apiFetch<{ slot: ApiLockerSlot }>(`/api/lockers/${slotId}`),

  updateStatus: (slotId: string, status: string) =>
    apiFetch<{ slot: ApiLockerSlot }>(`/api/lockers/${slotId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Kiosk camera capture — browser getUserMedia captures a frame, uploads it here.
  // No auth: the kiosk sell/return flows are code-based, not logged in (same as
  // verify-seller-code / verify-personal-code), so this route re-checks the code itself
  // instead of requiring a Bearer token. captureType PLACEMENT (sell) never runs
  // classification inline; RETURN does, comparing against the PLACEMENT capture on file.
  kioskCapture: (
    slotId: string,
    body: { image: Blob; captureType: "PLACEMENT" | "RETURN"; code: string },
  ) => {
    const form = new FormData();
    form.append("image", body.image, "capture.jpg");
    form.append("captureType", body.captureType);
    form.append("code", body.code);
    return apiFetch<{
      capture: { id: string; imagePath: string };
      classificationResult?: Record<string, unknown>;
    }>(`/api/lockers/${slotId}/kiosk-capture`, {
      method: "POST",
      body: form,
      skipAuth: true,
      // A real photo upload plus, for RETURN, an inline classification call on the API
      // side — the default 20s is tuned for ordinary JSON calls, not this.
      timeoutMs: 45_000,
    });
  },

  // The same photo taken by the kiosk PC's camera_server from the slot's own USB camera, for when the kiosk browser cannot
  // open a camera (2026-11-08: the kiosk display loads the app over plain http, where browsers block camera access). Same
  // code check and response as kioskCapture; 503 (the thrown error.status) when the camera service is offline or the camera fails.
  kioskCaptureLockerCamera: (slotId: string, body: { captureType: "PLACEMENT" | "RETURN"; code: string }) =>
    apiFetch<{
      capture: { id: string; imagePath: string };
      classificationResult?: Record<string, unknown>;
    }>(`/api/lockers/${slotId}/kiosk-capture/locker-camera`, {
      method: "POST",
      body: JSON.stringify(body),
      skipAuth: true,
      timeoutMs: 45_000,
    }),
};

// ─── Refunds ──────────────────────────────────────────────────────────────────
export const refundsApi = {
  request: (body: { orderId: string; reason: string }) =>
    apiFetch<{ refund: ApiRefund }>("/api/refunds", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getById: (id: string) =>
    apiFetch<{ refund: ApiRefund }>(`/api/refunds/${id}`),

  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; refunds: ApiRefund[] }>(
      `/api/refunds/admin/all${qs}`,
    );
  },

  process: (id: string, body: { approved: boolean; adminNotes?: string }) =>
    apiFetch<{ refund: ApiRefund }>(`/api/refunds/${id}/process`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

// ─── Users (admin) ────────────────────────────────────────────────────────────
export const usersApi = {
  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; users: ApiUser[] }>(
      `/api/users/admin/all${qs}`,
    );
  },

  getById: (id: string) =>
    apiFetch<{ user: ApiUser }>(`/api/users/admin/${id}`),

  update: (id: string, body: { role?: string; isVerified?: boolean }) =>
    apiFetch<{ user: ApiUser }>(`/api/users/admin/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  updateMe: (body: { fullName?: string }) =>
    apiFetch<{ user: ApiUser }>("/api/users/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

// ─── Reports (admin) ──────────────────────────────────────────────────────────
export const reportsApi = {
  overview: () => apiFetch<{ overview: ApiOverview }>("/api/reports/overview"),

  transactions: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; transactions: ApiWalletTxn[] }>(
      `/api/reports/transactions${qs}`,
    );
  },

  auditLogs: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; logs: ApiAuditLog[] }>(
      `/api/reports/audit-logs${qs}`,
    );
  },
};

// ─── API Types ─────────────────────────────────────────────────────────────────
export interface ApiUser {
  id: string;
  email: string;
  fullName: string;
  role: "BUYER" | "SELLER" | "ADMIN";
  walletBalance: string;
  isVerified: boolean;
  createdAt: string;
}

export interface ApiItem {
  id: string;
  title: string;
  category: string;
  condition: string;
  price: string;
  displayPrice: number; // price + 5% service fee — what the buyer pays
  serviceFee: number; // the 5% service fee amount
  /** Item detail only: how many students saved it, and whether / when it was photographed on drop-off. */
  savedCount?: number;
  verifiedOnPlacement?: boolean;
  verifiedAt?: string | null;
  description: string;
  imageUrl?: string;
  /** Phase 5E E11.3: every photo in order (imageUrl is the first); null on listings from before it. */
  imageUrls?: string[] | null;
  /** Phase 5E E11.3: the listing's optional video. */
  videoUrl?: string | null;
  sellerCode?: string; // shown in My Listings so seller can deposit at kiosk
  sellerId: string;
  seller?: { id: string; fullName: string };
  status: string;
  slotId?: string;
  slot?: { slotId: string; status: string };
  subscriptionPlan?: ApiLockerPlan;
  subscriptionEndsAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiOrder {
  id: string;
  itemId: string;
  item?: ApiItem;
  buyerId: string;
  buyer?: { id: string; fullName: string; email: string };
  sellerId: string;
  seller?: { id: string; fullName: string; email: string };
  amount: string;
  status: string;
  slotId: string;
  personalCode: string;
  holdEndsAt: string;
  createdAt: string;
  refund?: ApiRefund;
  events?: ApiOrderEvent[];
}

export interface ApiOrderEvent {
  id: string;
  event: string;
  actor: string;
  createdAt: string;
}

export interface ApiWalletTxn {
  id: string;
  userId: string;
  user?: { id: string; fullName: string; email: string };
  type: string;
  amount: string;
  referenceId?: string;
  description?: string;
  createdAt: string;
}

export interface ApiLockerSlot {
  slotId: string;
  status: string;
  /** Rented by a seller (an active rental), even while still empty: not free for a new listing. */
  rented?: boolean;
  lastEvent?: string;
  cameraIndex?: number | null;
  currentItem?: ApiItem;
  events?: ApiLockerEvent[];
}

export interface ApiLockerEvent {
  id: string;
  slotId: string;
  eventType: string;
  source: string;
  createdAt: string;
}

export interface ApiLockerPlan {
  id: string;
  planKey: string;
  name: string;
  durationDays: number;
  price: string;
  dailyRate?: number; // price / durationDays — computed by the API
  highlight: boolean;
}

export interface ApiRefund {
  id: string;
  orderId: string;
  buyerId: string;
  buyer?: { id: string; fullName: string; email: string };
  sellerId: string;
  seller?: { id: string; fullName: string; email: string };
  amount: string;
  policy: string;
  buyerRefundAmount: string;
  sellerFeeAmount: string;
  status: string;
  adminNotes?: string;
  requestedAt: string;
  processedAt?: string;
}

export interface ApiOverview {
  totalUsers: number;
  totalItems: number;
  activeItems: number;
  totalOrders: number;
  completedOrders: number;
  pendingRefunds: number;
  totalSlots: number;
  occupiedSlots: number;
  platformRevenue: string | number;
}

export interface ApiAuditLog {
  id: string;
  type: string;
  actor: string;
  entity: string;
  action: string;
  metadata?: unknown;
  createdAt: string;
}
