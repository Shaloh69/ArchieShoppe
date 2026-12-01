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
   * default; raised per-call for endpoints that legitimately take longer (photo
   * uploads on slow campus wifi).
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
    // Phase 5E E8.3: an admin deactivated this account mid-session. Its token is refused from now on: drop it and show the
    // sign-in page's notice (not for the sign-in request itself, whose form shows the notice in place).
    if (res.status === 403 && err.code === "ACCOUNT_DEACTIVATED" && path !== "/api/auth/login" && typeof window !== "undefined") {
      _accessToken = null;
      window.location.assign("/auth/login?deactivated=1");
    }
    throw Object.assign(new Error(err.message ?? "Request failed"), {
      status: res.status,
      errors: err.errors,
      // Phase 5E E7.2: the chat send refuses with a machine code (409 LOOKS_LIKE_CODE) and, when muted, the mute's end.
      ...(err.code ? { code: err.code } : {}),
      ...(err.mutedUntil ? { mutedUntil: err.mutedUntil } : {}),
    });
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

let _refreshPromise: Promise<boolean> | null = null;

export async function silentRefresh(): Promise<boolean> {
  if (_refreshPromise) return _refreshPromise;
  _refreshPromise = (async () => {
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
    } finally {
      _refreshPromise = null;
    }
  })();
  return _refreshPromise;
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

  /** Real counts for the shop front: ACTIVE items per category and per price band (docs/decisions/items-summary.md). */
  summary: () =>
    apiFetch<{ total: number; categories: { name: string; count: number }[]; priceBuckets: { max: number; count: number }[] }>(
      "/api/items/summary",
    ),

  myListings: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; items: ApiItem[] }>(
      `/api/items/my/listings${qs}`,
    );
  },

  create: (form: FormData) =>
    // Photo upload over whatever connection the seller has — the default 20s is tuned
    // for ordinary JSON calls, not a multi-MB image on slow campus wifi.
    apiFetch<{ item: ApiItem }>("/api/items", {
      method: "POST",
      body: form,
      timeoutMs: 45_000,
    }),

  activate: (id: string) =>
    apiFetch<{ item: ApiItem }>(`/api/items/${id}/activate`, {
      method: "PATCH",
    }),

  /** Phase 5E E8.4: the seller edits their own DRAFT or ACTIVE listing (docs/decisions/listing-edit.md). */
  edit: (id: string, body: { title?: string; description?: string; price?: number; category?: string; condition?: string }) =>
    apiFetch<{ item: ApiItem }>(`/api/items/${id}`, { method: "PATCH", body: JSON.stringify(body) }),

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

  /** Where to send money for a top-up, and the limits. Top-ups are admin-approved only. */
  paymentOptions: () => apiFetch<ApiPaymentOptions>("/api/wallet/payment-options"),

  /** Records a top-up request and returns instructions and a reference code. An admin's
   *  approval is what credits the wallet (docs/decisions/manual-money-only.md). */
  topUp: (body: { amount: number }) =>
    apiFetch<ApiTopUpResponse>("/api/wallet/top-up", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Top-up requests and PayMongo payments, newest first. Manual rows have paymentMethod "manual". */
  payments: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; payments: ApiTopUpPayment[] }>(`/api/wallet/payments${qs}`);
  },


  requestCashout: (body: { amount: number; method: string; accountNumber: string; accountName: string }) =>
    apiFetch<{ request: ApiCashoutRequest }>("/api/wallet/cashout", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Phase 5E E11.25: withdraw a request nobody has answered. A cash-out's money returns to the wallet in one row. */
  cancelTopUp: (id: string) => apiFetch<{ id: string; status: string }>(`/api/wallet/top-up/${id}/cancel`, { method: "POST" }),
  cancelCashout: (id: string) => apiFetch<{ request: ApiCashoutRequest }>(`/api/wallet/cashout/${id}/cancel`, { method: "POST" }),

  myCashouts: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; requests: ApiCashoutRequest[] }>(`/api/wallet/cashouts${qs}`);
  },
};

// ─── Orders ───────────────────────────────────────────────────────────────────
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

  /** Phase 5E E11.19: cancel before the locker was opened for you; free, everything paid comes back to the wallet. */
  cancel: (id: string) => apiFetch<{ order: ApiOrder; refunded: number }>(`/api/orders/${id}/cancel`, { method: "POST" }),

  /** Phase 5E E11.15: "All good" after the pickup; the sale completes now and the seller is paid. */
  confirm: (id: string) => apiFetch<{ order: ApiOrder }>(`/api/orders/${id}/confirm`, { method: "POST" }),

  // Phase 5E E5: `quantity` only for a stocked listing (omitted = one, as before).
  create: (itemId: string, quantity?: number) =>
    apiFetch<{ order: ApiOrder }>("/api/orders", {
      method: "POST",
      body: JSON.stringify(quantity && quantity > 1 ? { itemId, quantity } : { itemId }),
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

// ─── Lockers ──────────────────────────────────────────────────────────────────
/**
 * Platform config. Public (no auth) — confirmed in the Phase 0 API audit.
 *
 * The fee percentage is stored in PlatformConfig and is admin-editable, so anywhere it is
 * shown to a user it must be READ, never hardcoded. The landing page quotes it publicly;
 * quoting a stale number there is a claim about what the platform charges.
 */
export const configApi = {
  platformFee: () => apiFetch<{ feePct: number }>("/api/config/platform-fee"),
};

/** Phase 5E E5.2: a seller's stock tools for a stocked listing (docs/decisions/locker-stock.md). */
export const stockApi = {
  restock: (itemId: string, add: number) => apiFetch<{ item: ApiItem }>(`/api/items/${itemId}/restock`, { method: "POST", body: JSON.stringify({ add }) }),
  count: (itemId: string, counted: number, note?: string) =>
    apiFetch<{ count: ApiStockCount }>(`/api/items/${itemId}/stock/count`, { method: "POST", body: JSON.stringify({ counted, note }) }),
  view: (itemId: string) => apiFetch<StockView>(`/api/items/${itemId}/stock`),
};

export interface ApiStockCount {
  id: string;
  expected: number;
  counted: number;
  shortfall: number;
  status: "NONE" | "OPEN" | "RESOLVED";
  note: string | null;
  createdAt: string;
}

export interface StockView {
  stock: number | null;
  counts: ApiStockCount[];
  openReport: ApiStockCount | null;
  openingsSinceLastCount: { id: string; role: string; unlockedAt: string; recordingStatus: string; user: { fullName: string } | null }[];
}

/** Phase 5E E3: penalties (docs/decisions/penalties-and-manual-payments.md). */
export const penaltiesApi = {
  mine: () => apiFetch<MyPenalties>("/api/penalties/mine"),
  pay: (id: string) => apiFetch<{ penalty: ApiPenalty }>(`/api/penalties/${id}/pay`, { method: "POST" }),
  requestReview: () => apiFetch<MyPenalties>("/api/penalties/review-request", { method: "POST" }),
  /** Phase 5E E11.17: your side of an open penalty, once (10 to 500 characters). */
  dispute: (id: string, text: string) => apiFetch<{ penalty: ApiPenalty }>(`/api/penalties/${id}/dispute`, { method: "POST", body: JSON.stringify({ text }) }),
};

export interface ApiPenalty {
  id: string;
  kind: string;
  amount: string;
  status: "OPEN" | "PAID" | "WAIVED";
  reason: string;
  /** Phase 5E E11.6 (additive): what the penalty is about (no recording here: it is for admins and the locker's seller). */
  evidence?: {
    item: { id: string; title: string } | null;
    order: { id: string; status: string; slotId: string } | null;
    opening: { id: string; slotId: string; role: string; unlockedAt: string; recorded: boolean } | null;
  };
  createdAt: string;
  paidAt: string | null;
  waivedAt: string | null;
  /** "WALLET" or "GCASH" once paid. */
  paidVia?: string | null;
  /** Phase 5E E6: the latest GCash proof sent for this penalty, if any. */
  proof?: ApiPaymentProof | null;
  /** Phase 5E E11.17: the person's dispute (once, while owed) and the admin's answer. */
  disputeText?: string | null;
  disputedAt?: string | null;
  disputeDecision?: "UPHELD" | "WAIVED" | null;
  disputeNote?: string | null;
}

export interface MyPenalties {
  penalties: ApiPenalty[];
  owed: number;
  restricted: boolean;
  restrictedSince: string | null;
  reviewRequestedAt: string | null;
}

/** Phase 5E E2: lockers a user rents, independent of any one listing (docs/decisions/locker-subscriptions.md). */
export const subscriptionsApi = {
  mine: () => apiFetch<{ subscriptions: ApiSubscription[] }>("/api/subscriptions/mine"),
  // autoRenew (owner 2026-12-01): a new rental renews itself from the wallet unless false.
  rent: (planId: string, autoRenew = true) =>
    apiFetch<{ subscription: ApiSubscription }>("/api/subscriptions", { method: "POST", body: JSON.stringify({ planId, autoRenew }) }),
  setAutoRenew: (id: string, autoRenew: boolean) =>
    apiFetch<{ subscription: ApiSubscription }>(`/api/subscriptions/${id}/auto-renew`, { method: "PATCH", body: JSON.stringify({ autoRenew }) }),
  renew: (id: string) => apiFetch<{ subscription: ApiSubscription }>(`/api/subscriptions/${id}/renew`, { method: "POST" }),
  end: (id: string) => apiFetch<{ subscription: ApiSubscription }>(`/api/subscriptions/${id}/end`, { method: "POST" }),
};

export interface ApiSubscription {
  id: string;
  userId: string;
  slotId: string;
  planId: string;
  startsAt: string;
  endsAt: string;
  status: "ACTIVE" | "EXPIRED" | "ENDED";
  endedAt: string | null;
  daysLeft: number;
  /** Owner 2026-12-01: renews itself from the wallet at endsAt (off = the locker ends then). */
  autoRenew?: boolean;
  plan: { id: string; planKey: string; name: string; durationDays: number; price: string };
  /** The listing in the locker now, if any (the API returns the ones still holding the locker). */
  items: { id: string; title: string; status: string; imageUrl: string | null; price: string; slotId: string | null }[];
}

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
};

// ─── Refunds ──────────────────────────────────────────────────────────────────
// ─── Report a problem (Phase 5E E11.16/E11.18): an order (either side), a listing or a person; up to 3 photos or videos ───
export type ProblemReason = "TOOK_MORE_THAN_PAID" | "WRONG_OR_DAMAGED_ITEM" | "LOCKER_LEFT_OPEN" | "DID_NOT_SHOW" | "PROHIBITED_LISTING" | "FAKE_LISTING" | "NEVER_DROPPED_OFF" | "ABUSE" | "OTHER";
export interface MyProblemReport {
  id: string;
  target: "ORDER" | "LISTING" | "USER";
  side: "BUYER" | "SELLER" | null;
  orderId: string | null;
  itemId: string | null;
  reason: ProblemReason;
  text: string;
  status: "OPEN" | "ACTIONED" | "DISMISSED";
  decision: string | null;
  decidedAt: string | null;
  createdAt: string;
}
export const problemReportsApi = {
  create: (body: { target: "ORDER" | "LISTING" | "USER"; orderId?: string; itemId?: string; userId?: string; reason: ProblemReason; text: string }) =>
    apiFetch<{ report: MyProblemReport }>("/api/problem-reports", { method: "POST", body: JSON.stringify(body) }),
  addMedia: (id: string, files: File[]) => {
    const form = new FormData();
    for (const f of files) form.append("files", f);
    return apiFetch<unknown>(`/api/problem-reports/${id}/media`, { method: "POST", body: form });
  },
  mine: (orderId?: string) => apiFetch<{ reports: MyProblemReport[] }>(`/api/problem-reports/mine${orderId ? `?orderId=${encodeURIComponent(orderId)}` : ""}`),
};

export const refundsApi = {
  request: (body: { orderId: string; reason: string; reasonKind?: RefundReasonKind }) =>
    apiFetch<{ refund: ApiRefund }>("/api/refunds", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Phase 5E E11.23: the seller agrees or contests (a note of 10+ characters to contest), then may add up to 3 photos or videos. */
  sellerRespond: (id: string, response: "ACCEPT" | "CONTEST", note?: string) =>
    apiFetch<{ refund: ApiRefund }>(`/api/refunds/${id}/seller-response`, { method: "POST", body: JSON.stringify({ response, note }) }),
  sellerEvidence: (id: string, files: File[]) => {
    const form = new FormData();
    for (const f of files) form.append("files", f);
    return apiFetch<unknown>(`/api/refunds/${id}/seller-evidence`, { method: "POST", body: form });
  },

  /** Phase 5E E11.1: the buyer's photos and videos (up to 3 per refund, while it is open). */
  addEvidence: (id: string, files: File[]) => {
    const form = new FormData();
    for (const f of files) form.append("files", f);
    return apiFetch<{ evidence: RefundEvidence[] }>(`/api/refunds/${id}/evidence`, { method: "POST", body: form });
  },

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

  updateMe: (body: {
    fullName?: string;
    newPassword?: string;
    avatarUrl?: string;
  }) =>
    apiFetch<{ user: ApiUser }>("/api/users/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  uploadAvatar: (form: FormData) =>
    apiFetch<{ user: ApiUser }>("/api/users/me/avatar", {
      method: "POST",
      body: form,
      timeoutMs: 45_000,
    }),

  upgradeToSeller: () =>
    apiFetch<{ user: ApiUser }>("/api/users/me/role", { method: "PATCH" }),
};

// ─── Wishlist ────────────────────────────────────────────────────────────────
export const wishlistApi = {
  toggle: (itemId: string) =>
    apiFetch<{ saved: boolean }>(`/api/wishlist/${itemId}`, { method: "POST" }),

  mine: () => apiFetch<{ items: ApiItem[] }>("/api/wishlist"),

  remove: (itemId: string) =>
    apiFetch<{ saved: boolean }>(`/api/wishlist/${itemId}`, {
      method: "DELETE",
    }),
};

// ─── Reviews ─────────────────────────────────────────────────────────────────
export const reviewsApi = {
  /** Phase 5E E11.25: the reviewed seller answers once. */
  reply: (id: string, reply: string) => apiFetch<{ review: ApiReview }>(`/api/reviews/${id}/reply`, { method: "POST", body: JSON.stringify({ reply }) }),

  create: (body: { orderId: string; rating: number; comment?: string }) =>
    apiFetch<{ review: ApiReview }>("/api/reviews", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  bySeller: (sellerId: string) =>
    apiFetch<{ reviews: ApiReview[]; avgRating: number; totalReviews: number }>(
      `/api/reviews?sellerId=${sellerId}`,
    ),
};

// ─── Notifications ───────────────────────────────────────────────────────────
export type ApiNotificationKind =
  | "ORDER_PLACED" | "ORDER_SOLD" | "ORDER_COMPLETED" | "REFUND_REQUESTED"
  | "REFUND_DECIDED" | "TOPUP_DECIDED" | "CASHOUT_DECIDED" | "REVIEW_RECEIVED"
  /** Phase 5E E11.4: an admin rejected (removed) the seller's listing; the body is the reason. */
  | "LISTING_REVIEWED"
  /** Sent by the API already (E6, E7, E11.5) but missing from this type until 2026-11-11. */
  | "PAYMENT_DECIDED" | "CHAT_MESSAGE" | "VERIFICATION_DECIDED"
  /** 2026-11-11: a buyer cancelled before pickup (E11.19); a penalty issued or decided, a stock report's outcome (E11.14). */
  | "ORDER_CANCELLED" | "PENALTY_ISSUED" | "PENALTY_DECIDED" | "STOCK_REPORT_DECIDED"
  /** Phase 5E E11.15 / E11.22: a purchase still waiting at its locker (24 h and 2 h before the deadline); a rental ending. */
  | "PICKUP_REMINDER" | "RENTAL_ENDING";

export interface ApiNotification {
  id: string;
  userId?: string;
  kind: ApiNotificationKind;
  title: string;
  body: string;
  href?: string | null;
  readAt: string | null;
  createdAt: string;
}

export const notificationsApi = {
  list: (params?: { unread?: boolean; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.unread) qs.set("unread", "1");
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return apiFetch<{ notifications: ApiNotification[]; unreadCount: number }>(`/api/notifications${q ? `?${q}` : ""}`);
  },
  markRead: (id: string) => apiFetch<{ notification: ApiNotification }>(`/api/notifications/${id}/read`, { method: "POST" }),
  markAllRead: () => apiFetch<{ updated: number }>("/api/notifications/read-all", { method: "POST" }),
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
  avatarUrl?: string;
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
  description: string;
  imageUrl?: string;
  /** Phase 5E E11.3: every photo in order (imageUrl is the first); null on listings from before it. */
  imageUrls?: string[] | null;
  /** Phase 5E E11.3: the listing's optional video. */
  videoUrl?: string | null;
  /** Phase 5E E11.4: why an admin removed (did not approve) the listing; the seller reads it on My listings. */
  removedReason?: string | null;
  displayPrice?: number;
  serviceFee?: number;
  savedCount?: number;
  isSaved?: boolean;
  sellerId: string;
  seller?: { id: string; fullName: string; avatarUrl?: string };
  status: string;
  slotId?: string;
  slot?: { slotId: string; status: string };
  /**
   * The 6-char code the kiosk's `POST /items/verify-seller-code` actually checks to unlock
   * the assigned slot — a distinct value from `slotId`, already returned by
   * `POST /items` but never declared on this type or shown to the seller. Own-listing
   * responses only (the create response, `/my/listings` and the seller's own detail; checked
   * 2026-11-01); never present on items other users can see.
   */
  sellerCode?: string;
  subscriptionPlan?: ApiLockerPlan;
  subscriptionEndsAt?: string;
  /** Phase 5E E11.22: the rental ended with the item still in its locker (off sale); the seller's code opens it to collect. */
  awaitingCollectionSince?: string | null;
  /** Owner 2026-12-01: an approved refund's item came back reported damaged: off sale (DRAFT) in its locker. */
  returnedDamagedAt?: string | null;
  /** Phase 5E E5: units of this item in its locker (null = one). */
  stock?: number | null;
  /** Phase 5E E2: the locker rental this listing lives in. */
  lockerSubscriptionId?: string | null;
  createdAt: string;
  updatedAt: string;
  /**
   * Detail endpoint only. True when a PLACEMENT camera capture exists for this item AND it
   * cleared the CV quality gate — i.e. the pipeline successfully recorded the item's
   * fingerprint when the seller dropped it off.
   *
   * Deliberately NOT a similarity score: at placement there is nothing to compare against
   * yet. Scoring happens later, on a return.
   */
  verifiedOnPlacement?: boolean;
  verifiedAt?: string | null;
}

export interface ApiReview {
  id: string;
  orderId: string;
  reviewerId: string;
  reviewer?: { id: string; fullName: string; avatarUrl?: string };
  sellerId: string;
  rating: number;
  comment?: string;
  /** Phase 5E E11.25: the seller's one reply (2 to 500 characters). */
  sellerReply?: string | null;
  sellerRepliedAt?: string | null;
  createdAt: string;
}

export interface ApiOrder {
  id: string;
  itemId: string;
  item?: ApiItem;
  buyerId: string;
  buyer?: { id: string; fullName: string; email: string; avatarUrl?: string };
  sellerId: string;
  seller?: { id: string; fullName: string; email: string; avatarUrl?: string };
  amount: string;
  status: string;
  slotId: string;
  /** The buyer's pickup code: in the buyer's (and admins') responses only, never the seller's (2026-11-01). */
  personalCode?: string;
  holdEndsAt: string;
  /** Phase 5E E11.15: the first delivered buyer opening; null until then. holdEndsAt is the pickup deadline before it, the end of
   *  the 24 h inspection window after it. */
  pickedUpAt?: string | null;
  createdAt: string;
  refund?: ApiRefund;
  review?: ApiReview;
  events?: ApiOrderEvent[];
}

export interface ApiOrderEvent {
  id: string;
  event: string;
  actor: string;
  /** ORDER_CREATED carries { basePrice, serviceFee, totalAmount } as charged (orderService.createOrder). */
  metadata?: Record<string, unknown> | null;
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

export interface ApiPaymentOptions {
  mode: "MANUAL";
  channel: string;
  accountName: string | null;
  accountNumber: string | null;
  /** Phase 5E E6: the shop's GCash QR (a /media path), when an admin uploaded one. */
  qrUrl?: string | null;
  confirmWindow: string;
  minAmount: number;
  maxAmount: number;
}

export interface ApiManualTopUpInstructions {
  amount: number;
  currency: "PHP";
  channel: string;
  accountName: string | null;
  accountNumber: string | null;
  confirmWindow: string;
  /** Goes in the GCash note, e.g. "UT-7KQ4MX". */
  reference: string;
}

export interface ApiTopUpResponse {
  paymentMode: "MANUAL";
  status: "AWAITING_CONFIRMATION";
  id: string;
  /** The reference code the user puts in the GCash note. */
  checkoutSessionId: string;
  checkoutUrl: null;
  amount: number;
  instructions: ApiManualTopUpInstructions;
}

export interface ApiTopUpPayment {
  id: string;
  /** The reference code for manual rows; a PayMongo session/intent id otherwise. */
  checkoutSessionId: string;
  amount: string;
  status: "pending" | "paid" | "rejected" | "failed" | string;
  /** Phase 5E E11.2 (additive): the admin's note on the decision. */
  adminNotes?: string | null;
  paymentMethod: "manual" | "checkout" | "qrph" | string;
  createdAt: string;
  completedAt?: string | null;
  /** Phase 5E E6: the latest GCash proof sent for this top-up, if any. */
  proof?: ApiPaymentProof | null;
}

/** Phase 5E E6: a GCash reference + screenshot sent for a top-up or a penalty (docs/decisions/gcash-qr-and-proofs.md). */
export interface ApiPaymentProof {
  id: string;
  status: "SUBMITTED" | "ACCEPTED" | "REJECTED";
  gcashReference: string;
  proofUrl: string;
  rejectReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

function proofForm(gcashReference: string, screenshot: File) {
  const form = new FormData();
  form.set("gcashReference", gcashReference);
  form.set("proof", screenshot);
  return form;
}

export const paymentsApi = {
  options: () => apiFetch<ApiPaymentOptions>("/api/payments/options"),
  topUpProof: (topUpId: string, gcashReference: string, screenshot: File) =>
    apiFetch<{ proof: ApiPaymentProof }>(`/api/payments/top-ups/${topUpId}/proof`, { method: "POST", body: proofForm(gcashReference, screenshot) }),
  penaltyProof: (penaltyId: string, gcashReference: string, screenshot: File) =>
    apiFetch<{ proof: ApiPaymentProof }>(`/api/payments/penalties/${penaltyId}/proof`, { method: "POST", body: proofForm(gcashReference, screenshot) }),
};

export interface ApiCashoutRequest {
  id: string;
  userId: string;
  user?: { id: string; fullName: string; email: string };
  amount: string;
  method: string;
  accountNumber: string;
  accountName: string;
  status: string;
  adminNotes?: string;
  requestedAt: string;
  processedAt?: string;
}

export interface ApiLockerSlot {
  slotId: string;
  status: string;
  /** Rented by a seller (an active rental), even while still empty: not free for a new listing. */
  rented?: boolean;
  lastEvent?: string;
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
  highlight: boolean;
}

export type RefundReasonKind = "NOT_AS_DESCRIBED" | "DAMAGED" | "WRONG_ITEM" | "MISSING_PARTS" | "CHANGED_MIND" | "OTHER";
export const REASON_KIND_WORD: Record<RefundReasonKind, string> = {
  NOT_AS_DESCRIBED: "Not as described",
  DAMAGED: "Damaged",
  WRONG_ITEM: "Wrong item",
  MISSING_PARTS: "Missing parts",
  CHANGED_MIND: "Changed my mind",
  OTHER: "Something else",
};
export interface RefundEvidence {
  id: string;
  kind: "PHOTO" | "VIDEO";
  url: string;
  mimeType: string | null;
  createdAt: string;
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
  /** Phase 5E E11.1 (additive): the buyer's reason, its kind and their photos/videos. */
  reason?: string | null;
  reasonKind?: RefundReasonKind | null;
  evidence?: RefundEvidence[];
  requestedAt: string;
  processedAt?: string;
  /** Phase 5E E1.4: on the order lists, when the item must be back in its locker (requestedAt + the return window). */
  returnDeadline?: string;
  /** Phase 5E E11.23: the seller's answer, once, within 48 h of the request (the admin still decides). */
  sellerResponse?: "ACCEPT" | "CONTEST" | null;
  sellerNote?: string | null;
  sellerRespondedAt?: string | null;
  /** GET /api/refunds/:id includes the order with its item and events (refundService.getRefundById). */
  order?: ApiOrder;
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

// ─── Listing chat (Phase 5E E7.2; docs/decisions/listing-chat.md) ─────────────
export interface ApiChatPerson {
  id: string;
  fullName: string;
  avatarUrl: string | null;
}
export interface ApiChatItem {
  id: string;
  title: string;
  price: string | number;
  imageUrl: string | null;
  status: string;
  sellerId: string;
}
export interface ApiChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  /** Empty when an admin removed it. */
  body: string;
  createdAt: string;
  reportedAt: string | null;
  reportedById: string | null;
  hiddenAt: string | null;
}
export interface ApiChatThread {
  id: string;
  itemId: string;
  buyerId: string;
  sellerId: string;
  lastMessageAt: string | null;
  createdAt: string;
  item: ApiChatItem;
  other: ApiChatPerson;
  role: "BUYER" | "SELLER";
  lastMessage?: ApiChatMessage | null;
  unread?: number;
  blockedByMe?: boolean;
  blockedMe?: boolean;
}
export interface ApiChatConversation {
  thread: ApiChatThread;
  messages: ApiChatMessage[];
  blockedByMe: boolean;
  blockedMe: boolean;
}

export const chatApi = {
  open: (itemId: string) => apiFetch<{ thread: ApiChatThread }>("/api/chat/threads", { method: "POST", body: JSON.stringify({ itemId }) }),
  threads: () => apiFetch<{ threads: ApiChatThread[] }>("/api/chat/threads"),
  unread: () => apiFetch<{ unread: number; threads: number }>("/api/chat/unread"),
  messages: (threadId: string) => apiFetch<ApiChatConversation>(`/api/chat/threads/${threadId}/messages`),
  send: (threadId: string, body: string, confirmCode?: boolean) =>
    apiFetch<{ message: ApiChatMessage }>(`/api/chat/threads/${threadId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body, ...(confirmCode ? { confirmCode: true } : {}) }),
    }),
  report: (messageId: string, reason: string) =>
    apiFetch<{ message: ApiChatMessage }>(`/api/chat/messages/${messageId}/report`, { method: "POST", body: JSON.stringify({ reason }) }),
  block: (userId: string) => apiFetch<unknown>("/api/chat/blocks", { method: "POST", body: JSON.stringify({ userId }) }),
  unblock: (userId: string) => apiFetch<unknown>(`/api/chat/blocks/${userId}`, { method: "DELETE" }),
};

// ─── Account verification (Phase 5E E11.5, docs/decisions/account-verification.md) ─────────────────────────────────────────────

/**
 * A private file (the student-ID photo): fetched with the access token, which an <img src> cannot send, and refreshed once on a
 * 401. The caller shows it through URL.createObjectURL and revokes it when done.
 */
export async function fetchPrivateBlob(path: string): Promise<Blob> {
  const go = () =>
    fetchWithTimeout(`${BASE}${path}`, { headers: _accessToken ? { Authorization: `Bearer ${_accessToken}` } : {}, credentials: "include" }, DEFAULT_TIMEOUT_MS);
  let res = await go();
  if (res.status === 401 && (await silentRefresh())) res = await go();
  if (!res.ok) throw Object.assign(new Error(res.status === 404 ? "The photo is no longer stored" : "The photo did not load"), { status: res.status });
  return res.blob();
}

export type VerificationStatus = "PENDING" | "APPROVED" | "REFUSED";

export interface VerificationRequestView {
  id: string;
  status: VerificationStatus;
  /** The admin's, when refused. */
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
  /** /api/verification/<id>/photo: private, fetch it with fetchPrivateBlob. */
  photoUrl: string;
}

export const verificationApi = {
  mine: () => apiFetch<{ isVerified: boolean; request: VerificationRequestView | null }>("/api/verification/mine"),
  /** multipart `photo` */
  submit: (form: FormData) => apiFetch<{ request: VerificationRequestView }>("/api/verification", { method: "POST", body: form }),
};

/** 2026-11-14: the seller's own dashboard, the admin's whole view scoped to their items, lockers and sales. */
export interface SellerDashboard {
  generatedAt: string;
  totals: {
    items: { draft: number; active: number; pending: number; sold: number; removed: number };
    sales: { count: number; waitingPickup: number; completed: number; refunded: number; openRefunds: number };
    earned: number;
    pendingPayout: number;
    openPenalties: number;
    openReports: number;
  };
  earningsByMonth: { month: string; amount: number }[];
  lockers: { id: string; slotId: string; status: string; plan: string; startsAt: string; endsAt: string; daysLeft: number; items: { id: string; title: string; status: string }[] }[];
  openings: { id: string; slotId: string; role: string; unlockedAt: string; delivered: boolean }[];
  sales: { id: string; title: string; itemId: string; buyer: string; amount: number; status: string; slotId: string; createdAt: string; pickedUpAt: string | null }[];
  refunds: { id: string; orderId: string; title: string; status: string; amount: number; fee: number; reason: string | null; sellerResponse: string | null; requestedAt: string }[];
  penalties: { id: string; kind: string; amount: number; status: string; reason: string; disputedAt: string | null; disputeDecision: string | null; createdAt: string }[];
  reportsOnMe: { id: string; target: string; reason: string; status: string; createdAt: string }[];
}
export const sellerApi = { dashboard: () => apiFetch<SellerDashboard>("/api/seller/dashboard") };
