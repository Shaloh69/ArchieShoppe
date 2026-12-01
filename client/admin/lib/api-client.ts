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
    throw Object.assign(new Error(err.message ?? "Request failed"), {
      status: res.status,
      errors: err.errors,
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
    }),

  activate: (id: string) =>
    apiFetch<{ item: ApiItem }>(`/api/items/${id}/activate`, {
      method: "PATCH",
    }),

  remove: (id: string) =>
    apiFetch<{ item: ApiItem }>(`/api/items/${id}`, { method: "DELETE" }),

  /** Phase 5E E11.4: everything to approve or reject a listing (GET /api/items/admin/:id/review, admin). */
  review: (id: string) => apiFetch<ListingReview>(`/api/items/admin/${id}/review`),

  /** Phase 5E E11.4: reject (remove) with a reason the seller reads; DRAFT or ACTIVE only. */
  reject: (id: string, reason: string) =>
    apiFetch<{ item: { id: string; status: string; removedReason: string | null; removedAt: string | null } }>(`/api/items/admin/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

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

  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<AdminOrderList>(
      `/api/orders/admin/all${qs}`,
    );
  },

  complete: (id: string) =>
    apiFetch<{ order: ApiOrder }>(`/api/orders/${id}/complete`, {
      method: "POST",
    }),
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

  getCameraAssignments: () =>
    apiFetch<{ assignments: Record<string, number | null> }>(
      "/api/lockers/camera-assignments",
    ),

  updateCameraAssignment: (slotId: string, cameraIndex: number | null) =>
    apiFetch<{ slot: { slotId: string; cameraIndex: number | null } }>(
      `/api/lockers/camera-assignments/${slotId}`,
      { method: "PATCH", body: JSON.stringify({ cameraIndex }) },
    ),

  // Phase 5E E8.2: the rebuilt /lockers (docs/decisions/admin-lockers-revamp.md).
  events: (slotId: string, limit = 8) =>
    apiFetch<{ events: ApiLockerEvent[] }>(`/api/lockers/${slotId}/events?limit=${limit}`),

  cameraStatus: () => apiFetch<ApiCameraStatus>("/api/lockers/camera-status"),

  cameraTest: (slotId: string, cameraIndex?: number) =>
    apiFetch<ApiCameraTest>(`/api/lockers/${slotId}/camera-test`, {
      method: "POST",
      body: JSON.stringify(cameraIndex === undefined ? {} : { cameraIndex }),
    }),
};

export interface ApiCameraLastTest {
  at: string;
  ok: boolean;
  cameraIndex: number | null;
  ms: number | null;
  reason: string | null;
  message: string | null;
  by: string;
}

/** 2026-11-11: cameras are known by USB port on the kiosk PC; see server/src/services/cameraTestService.ts slotCameraState. */
export type ApiCameraState = "ok" | "moved" | "missing" | "absent" | "unknown";

export interface ApiCameraStatus {
  online: boolean;
  lastSeen: string | null;
  cameras: { index: number; name: string; key?: string; movedAt?: string | null }[];
  /** Additive 2026-11-11; absent from an API before it. */
  missing?: { index: number; name: string; key: string; since: string | null }[];
  slots: { slotId: string; cameraIndex: number; assigned: boolean; lastTest: ApiCameraLastTest | null; cameraState?: ApiCameraState }[];
}

export interface ApiCameraTest {
  slotId: string;
  cameraIndex: number;
  assigned: boolean;
  image: string;
  bytes: number;
  ms: number;
  takenAt: string;
}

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

  /** Phase 5E E1.2: photos, comparison, return event and deadline for the admin Return review page. */
  review: (id: string) => apiFetch<RefundReview>(`/api/refunds/${id}/review`),
};

/**
 * A served media path as the page should request it. /media/... stays relative: next.config.js rewrites it to the API, so the
 * image is same-origin (the API sends Cross-Origin-Resource-Policy: same-origin, which blocks it if fetched from the API's own
 * origin inside an admin page; measured 2026-11-08).
 */
export function mediaSrc(url: string | null | undefined): string | undefined {
  return url || undefined;
}

/** The vision service's verdict on a return photo against the drop-off photo (python_server VerificationResponse). */
export interface PhotoComparison {
  decision?: "APPROVED" | "PENDING" | "RETRY" | "REJECTED" | string;
  confidence?: number;
  message?: string;
}

export interface ReviewPhoto {
  id: string;
  url: string | null;
  createdAt: string;
}

/** GET /api/refunds/:id/review (docs/decisions/return-review.md). */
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
  /** Phase 5E E11.23: who uploaded it (the buyer, or the seller answering). */
  uploadedById?: string | null;
}

export interface RefundReview {
  refund: {
    id: string;
    status: string;
    policy: string;
    amount: string;
    buyerRefundAmount: string;
    sellerFeeAmount: string;
    adminNotes: string | null;
    requestedAt: string;
    processedAt: string | null;
    returnDeadline: string;
    windowHours: number;
    /** Phase 5E E11.1: why the buyer asked (null on refunds made before the reason was kept, with no audit row). */
    reason?: string | null;
    reasonKind?: RefundReasonKind | null;
    /** Phase 5E E11.23: the seller's answer (ACCEPT or CONTEST), once, within 48 h. */
    sellerResponse?: "ACCEPT" | "CONTEST" | null;
    sellerNote?: string | null;
    sellerRespondedAt?: string | null;
  };
  /** Phase 5E E11.1: the buyer's photos and videos (E11.23: and the seller's, told apart by uploadedById). */
  evidence?: RefundEvidence[];
  order: { id: string; status: string; slotId: string; amount: string; createdAt: string };
  item: { id: string; title: string; imageUrl: string | null; price: string; condition: string };
  buyer: { id: string; fullName: string; email: string };
  seller: { id: string; fullName: string; email: string };
  dropOffPhoto: ReviewPhoto | null;
  returnPhotos: (ReviewPhoto & { comparison: PhotoComparison | null })[];
  comparison: PhotoComparison | null;
  returned: { at: string; actor: string; photo: boolean; captureId: string | null } | null;
  events: { event: string; actor: string; at: string }[];
  opening: null;
}

// ─── Locker subscriptions (Phase 5E E2.4, admin) ──────────────────────────────
export const subscriptionsApi = {
  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; page: number; limit: number; subscriptions: AdminSubscription[] }>(`/api/subscriptions/admin/all${qs}`);
  },
  extend: (id: string, days: number) =>
    apiFetch<{ subscription: AdminSubscription }>(`/api/subscriptions/admin/${id}/extend`, { method: "POST", body: JSON.stringify({ days }) }),
  end: (id: string) => apiFetch<{ subscription: AdminSubscription }>(`/api/subscriptions/admin/${id}/end`, { method: "POST" }),
  /** Phase 5E E11.22: listings whose rental ended with the item inside, oldest first. */
  awaitingCollection: () => apiFetch<{ items: AwaitingCollection[]; collectDays: number }>("/api/subscriptions/admin/awaiting-collection"),
  /** Phase 5E E11.22: after the seller's days are up, open the locker and take the item to the counter (409 before). */
  clearToCounter: (itemId: string, reason: string) =>
    apiFetch<{ itemId: string; slotId: string; unlocked: boolean }>(`/api/subscriptions/admin/collection/${itemId}/clear`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};

export interface AwaitingCollection {
  id: string;
  title: string;
  slotId: string;
  awaitingCollectionSince: string;
  clearableAt: string;
  clearable: boolean;
  seller: { id: string; fullName: string };
}

export interface AdminSubscription {
  id: string;
  userId: string;
  slotId: string;
  planId: string;
  startsAt: string;
  endsAt: string;
  status: "ACTIVE" | "EXPIRED" | "ENDED";
  endedAt: string | null;
  daysLeft: number;
  plan: { id: string; planKey: string; name: string; durationDays: number; price: string };
  user: { id: string; fullName: string; email: string };
  items: { id: string; title: string; status: string; imageUrl: string | null; price: string; slotId: string | null }[];
}

// ─── Penalties (Phase 5E E3.4, admin) ─────────────────────────────────────────
export const penaltiesApi = {
  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; penalties: AdminPenalty[]; onHold: HeldUser[] }>(`/api/penalties/admin/all${qs}`);
  },
  issue: (body: { userId: string; kind: string; amount?: number; reason: string; orderId?: string; itemId?: string }) =>
    apiFetch<{ penalty: AdminPenalty }>("/api/penalties/admin", { method: "POST", body: JSON.stringify(body) }),
  waive: (id: string, note: string) =>
    apiFetch<{ penalty: AdminPenalty }>(`/api/penalties/admin/${id}/waive`, { method: "POST", body: JSON.stringify({ note }) }),
  lift: (userId: string) => apiFetch<{ ok: boolean }>(`/api/penalties/admin/users/${userId}/lift`, { method: "POST" }),
  /** Phase 5E E11.17: keep a penalty the person disputed, with a reason they read (waive() is the other answer). */
  uphold: (id: string, note: string) =>
    apiFetch<{ penalty: AdminPenalty }>(`/api/penalties/admin/${id}/uphold`, { method: "POST", body: JSON.stringify({ note }) }),
};

export interface HeldUser {
  id: string;
  fullName: string;
  email: string;
  restrictedUntilReviewAt: string | null;
  reviewRequestedAt: string | null;
}

export interface AdminPenalty {
  id: string;
  userId: string;
  kind: string;
  amount: string;
  status: "OPEN" | "PAID" | "WAIVED";
  reason: string;
  /** Phase 5E E11.6 (additive): what the penalty is about, with the locker opening's recording. */
  evidence?: {
    item: { id: string; title: string; imageUrl: string | null; slotId: string | null } | null;
    order: { id: string; status: string; slotId: string; createdAt: string } | null;
    opening: { id: string; slotId: string; role: string; unlockedAt: string; recordingStatus: string; recordingUrl: string | null; recordingSeconds: number | null } | null;
  };
  orderId: string | null;
  itemId: string | null;
  issuedById: string | null;
  paidAt: string | null;
  paidVia: string | null;
  waivedAt: string | null;
  waiveNote: string | null;
  /** Phase 5E E11.17: the person's dispute and the answer. */
  disputeText?: string | null;
  disputedAt?: string | null;
  disputeDecision?: "UPHELD" | "WAIVED" | null;
  disputeNote?: string | null;
  createdAt: string;
  user: HeldUser;
}

// ─── Locker openings (Phase 5E E4.4, admin) ───────────────────────────────────
export const openingsApi = {
  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; openings: AdminOpening[] }>(`/api/openings/admin${qs}`);
  },
  review: (id: string, closed: boolean, note?: string) =>
    apiFetch<{ opening: AdminOpening }>(`/api/openings/admin/${id}/review`, { method: "POST", body: JSON.stringify({ closed, note }) }),
  stop: (id: string) => apiFetch<{ sent: boolean }>(`/api/openings/admin/${id}/stop`, { method: "POST" }),
};

export interface AdminOpening {
  id: string;
  slotId: string;
  role: "SELLER" | "BUYER" | "RETURN" | "ADMIN" | "KEYPAD" | "TEST";
  userId: string | null;
  orderId: string | null;
  itemId: string | null;
  delivered: boolean;
  unlockedAt: string;
  recordingStatus: "NONE" | "REQUESTED" | "RECORDING" | "DONE" | "FAILED" | "UNAVAILABLE" | "DELETED";
  recordingStartedAt: string | null;
  recordingEndedAt: string | null;
  recordingUrl: string | null;
  recordingSeconds: number | null;
  recordingError: string | null;
  closedConfirmed: boolean | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  penaltyId: string | null;
  user: { id: string; fullName: string; email: string } | null;
  item: { id: string; title: string } | null;
  order: { id: string; status: string } | null;
}

// ─── Stock shortfall reports (Phase 5E E5.4, admin) ───────────────────────────
export const stockApi = {
  reports: (status?: string) => apiFetch<{ reports: StockReport[] }>(`/api/stock/reports${status ? `?status=${status}` : ""}`),
  resolve: (id: string, note: string, penaliseOpeningId?: string) =>
    apiFetch<{ report: StockReport }>(`/api/stock/reports/${id}/resolve`, { method: "POST", body: JSON.stringify({ note, penaliseOpeningId }) }),
};

export interface StockReport {
  id: string;
  itemId: string;
  expected: number;
  counted: number;
  shortfall: number;
  status: "OPEN" | "RESOLVED";
  note: string | null;
  resolvedAt: string | null;
  resolveNote: string | null;
  penaltyId: string | null;
  createdAt: string;
  item: { id: string; title: string; slotId: string | null; price: string; seller: { id: string; fullName: string; email: string } } | null;
  openings: { id: string; role: string; userId: string | null; unlockedAt: string; recordingStatus: string; recordingUrl: string | null; user: { id: string; fullName: string; email: string } | null }[];
}

// ─── One order, for an admin (Phase 5E E11.7b): never carries a pickup or seller code ─────
export interface AdminOrderDetail {
  order: {
    id: string;
    status: string;
    amount: string;
    quantity: number | null;
    slotId: string;
    holdEndsAt: string;
    pickedUpAt: string | null;
    createdAt: string;
    buyer: { id: string; fullName: string; email: string };
    seller: { id: string; fullName: string; email: string };
    item: { id: string; title: string; price: string; imageUrl: string | null; status: string };
    events: { id: string; event: string; actor: string; metadata: Record<string, unknown> | null; createdAt: string }[];
    refund: { id: string; status: string; policy: string; buyerRefundAmount: string; sellerFeeAmount: string; reason: string | null; requestedAt: string; processedAt: string | null } | null;
    review: { id: string; rating: number } | null;
  };
  problemReports: { id: string; side: "BUYER" | "SELLER" | null; reason: string; status: string; createdAt: string }[];
  openings: number;
}
export const orderDetailApi = {
  get: (id: string) => apiFetch<AdminOrderDetail>(`/api/orders/admin/${encodeURIComponent(id)}/detail`),
};

// ─── Problem reports (Phase 5E E11.16/E11.18, admin queue) ─────
export type ProblemTarget = "ORDER" | "LISTING" | "USER";
export type ProblemStatus = "OPEN" | "ACTIONED" | "DISMISSED";
export interface ProblemReportRow {
  id: string;
  target: ProblemTarget;
  side: "BUYER" | "SELLER" | null;
  reason: string;
  text: string;
  status: ProblemStatus;
  orderId: string | null;
  itemId: string | null;
  targetUserId: string | null;
  reporter: { id: string; fullName: string; email: string };
  mediaCount: number;
  decision: string | null;
  decidedAt: string | null;
  createdAt: string;
}
type ProblemParty = { id: string; fullName: string; email: string };
export interface ProblemReportDetail {
  report: Omit<ProblemReportRow, "orderId" | "itemId" | "targetUserId" | "mediaCount"> & {
    actions: { type: string; ok: boolean; error?: string }[] | null;
    media: { id: string; kind: "PHOTO" | "VIDEO"; url: string; mimeType: string | null }[];
  };
  order: { id: string; status: string; amount: string; quantity: number; slotId: string | null; pickedUpAt: string | null; holdEndsAt: string | null; buyer: ProblemParty; seller: ProblemParty; item: { id: string; title: string; status: string; imageUrl: string | null } } | null;
  item: { id: string; title: string; status: string; imageUrl: string | null; price: string; slotId: string | null; seller: ProblemParty } | null;
  target: (ProblemParty & { deactivatedAt: string | null }) | null;
  openings: { id: string; slotId: string; role: string; userId: string | null; unlockedAt: string; recordingStatus: string; recordingUrl: string | null }[];
  otherReports: number;
  penaltiesOnTarget: number;
}
export type ProblemAction =
  | { type: "PENALTY"; userId: string; kind: "ADMIN_ISSUED"; amount: number; reason: string }
  | { type: "REFUND_BUYER" }
  | { type: "HIDE_LISTING" }
  | { type: "DEACTIVATE_USER"; userId: string };
export const problemReportsApi = {
  list: (status: "open" | "done", target?: ProblemTarget) =>
    apiFetch<{ total: number; open: number; reports: ProblemReportRow[] }>(`/api/problem-reports?status=${status}${target ? `&target=${target}` : ""}`),
  detail: (id: string) => apiFetch<ProblemReportDetail>(`/api/problem-reports/${id}`),
  decide: (id: string, body: { outcome: "DISMISS" | "ACTION"; note: string; actions?: ProblemAction[] }) =>
    apiFetch<unknown>(`/api/problem-reports/${id}/decide`, { method: "POST", body: JSON.stringify(body) }),
};

// ─── Payment proofs (Phase 5E E6, docs/decisions/gcash-qr-and-proofs.md) ─────
export const paymentsApi = {
  options: () => apiFetch<PaymentOptions>("/api/payments/options"),
  setOptions: (form: FormData) => apiFetch<PaymentOptions>("/api/payments/options", { method: "PUT", body: form }),
  proofs: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; counts: Record<"SUBMITTED" | "ACCEPTED" | "REJECTED", number>; proofs: PaymentProof[] }>(`/api/payments/proofs${qs}`);
  },
  accept: (id: string) => apiFetch<{ proof: PaymentProof }>(`/api/payments/proofs/${id}/accept`, { method: "POST" }),
  reject: (id: string, reason: string) =>
    apiFetch<{ proof: PaymentProof }>(`/api/payments/proofs/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),
};

export interface PaymentOptions {
  mode: "MANUAL";
  channel: string;
  accountName: string | null;
  accountNumber: string | null;
  qrUrl: string | null;
  confirmWindow: string;
  minAmount: number;
  maxAmount: number;
}

export interface PaymentProof {
  id: string;
  userId: string;
  kind: "TOPUP" | "PENALTY";
  topUpId: string | null;
  penaltyId: string | null;
  amount: string;
  gcashReference: string;
  proofUrl: string;
  status: "SUBMITTED" | "ACCEPTED" | "REJECTED";
  rejectReason: string | null;
  duplicateOfId: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user: { id: string; fullName: string; email: string };
  topUp?: { id: string; reference: string; status: string; amount: string } | null;
  penalty?: { id: string; kind: string; reason: string; status: string; amount: string } | null;
}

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

  // Phase 5E E8.3 (docs/decisions/admin-lockers-revamp.md).
  detail: (id: string) => apiFetch<{ user: ApiUserDetail }>(`/api/users/admin/${id}`),

  // durationHours (owner 2026-12-01): 24 | 168 | 720 | 8760 = a temporary deactivation that ends by itself; omitted = until reactivated.
  deactivate: (id: string, reason: string, durationHours?: number) =>
    apiFetch<{ change: ApiStatusChange & { until?: string | null } }>(`/api/users/admin/${id}/deactivate`, {
      method: "POST",
      body: JSON.stringify(durationHours ? { reason, durationHours } : { reason }),
    }),

  reactivate: (id: string, reason: string) =>
    apiFetch<{ change: ApiStatusChange }>(`/api/users/admin/${id}/reactivate`, { method: "POST", body: JSON.stringify({ reason }) }),

  /** Owner 2026-11-10: complete deletion (a deactivated account, wallet 0, nothing open; the email typed). */
  remove: (id: string, reason: string, confirmEmail: string) =>
    apiFetch<{ mode: "removed" | "erased" }>(`/api/users/admin/${id}/delete`, { method: "POST", body: JSON.stringify({ reason, confirmEmail }) }),
};

export interface ApiStatusChange {
  id: string;
  action: "DEACTIVATE" | "REACTIVATE" | "DELETE";
  reason: string;
  createdAt: string;
  admin?: { id: string; fullName: string; email: string };
}

export interface ApiUserDetail extends ApiUser {
  deactivatedAt: string | null;
  deactivationReason: string | null;
  /** Owner 2026-12-01: a temporary deactivation ends by itself at this time; null = until an admin reactivates it. */
  deactivatedUntil?: string | null;
  deactivatedBy: string | null;
  deletedAt: string | null;
  items: { id: string; title: string; status: string }[];
  buyerOrders: { id: string; status: string; amount: string }[];
  statusChanges: ApiStatusChange[];
  open: { openOrders: number; listingsOnSale: number; walletBalance: number };
}

// ─── Config (admin) ───────────────────────────────────────────────────────────
export const configApi = {
  getPlatformFee: () =>
    apiFetch<{ feePct: number }>("/api/config/platform-fee"),

  setPlatformFee: (feePct: number) =>
    apiFetch<{ feePct: number }>("/api/config/platform-fee", {
      method: "PATCH",
      body: JSON.stringify({ feePct }),
    }),

  updateSubscriptionPlan: (
    id: string,
    data: { price?: number; name?: string },
  ) =>
    apiFetch<{ plan: ApiLockerPlan }>(`/api/lockers/plans/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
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

export interface KioskAdSlideInput {
  kind?: ApiKioskAdSlide["kind"];
  order?: number;
  active?: boolean;
  durationMs?: number;
  heading?: string;
  content?: Record<string, unknown> | null;
}

export const kioskAdSlidesApi = {
  all: () => apiFetch<{ slides: ApiKioskAdSlide[] }>("/api/kiosk-ad-slides/all"),

  create: (data: KioskAdSlideInput) =>
    apiFetch<{ slide: ApiKioskAdSlide }>("/api/kiosk-ad-slides", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: KioskAdSlideInput) =>
    apiFetch<{ slide: ApiKioskAdSlide }>(`/api/kiosk-ad-slides/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    apiFetch<void>(`/api/kiosk-ad-slides/${id}`, { method: "DELETE" }),
};

// ─── Cashouts (admin) ─────────────────────────────────────────────────────────
export const cashoutsApi = {
  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{ total: number; requests: ApiCashoutRequest[] }>(
      `/api/cashouts/admin/all${qs}`,
    );
  },

  approve: (id: string, adminNotes?: string) =>
    apiFetch<{ request: ApiCashoutRequest }>(`/api/cashouts/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ adminNotes }),
    }),

  deny: (id: string, adminNotes?: string) =>
    apiFetch<{ request: ApiCashoutRequest }>(`/api/cashouts/${id}/deny`, {
      method: "POST",
      body: JSON.stringify({ adminNotes }),
    }),
};

// ─── Manual top-ups (admin) ───────────────────────────────────────────────────
// PAYMENT_MODE=MANUAL (docs/decisions/manual-payments.md). Approving is what credits the
// user's wallet — the server makes it exactly-once, so a double-click gets a 409, not a
// second credit.
export const topUpsApi = {
  adminAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<{
      total: number;
      counts: { pending: number; paid: number; rejected: number };
      requests: ApiManualTopUp[];
    }>(`/api/wallet/admin/top-ups${qs}`);
  },

  approve: (id: string, adminNotes?: string) =>
    apiFetch<{ request: ApiManualTopUp }>(`/api/wallet/admin/top-ups/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ adminNotes }),
    }),

  reject: (id: string, adminNotes?: string) =>
    apiFetch<{ request: ApiManualTopUp }>(`/api/wallet/admin/top-ups/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ adminNotes }),
    }),
};

// ─── Reports (admin) ──────────────────────────────────────────────────────────
/* ── Phase 2 §2.1b analytics report shapes ──────────────────────────────────
   These mirror server/src/routes/reportsAnalytics.ts. Response shapes are pinned by
   qa/tests/api-audit/reports.spec.ts — if one changes, that suite fails first.

   Note the null-vs-zero convention: every *Percent field is `number | null`, and null
   means "nothing to divide by", NOT zero. A page must render "no data" for null rather
   than a confident 0%.
   ─────────────────────────────────────────────────────────────────────────── */

export interface ApiLockerSlotReport {
  slotId: string;
  status: string;
  cameraIndex: number | null;
  utilizationPercent: number;
  downtimePercent: number;
  turnovers: number;
  averageDwellHours: number | null;
  medianDwellHours: number | null;
  errorCount: number;
  lastErrorAt: string | null;
  eventCount: number;
}

export interface ApiLockerReport {
  days: number;
  fleet: {
    totalSlots: number;
    occupiedNow: number;
    emptyNow: number;
    outOfServiceNow: number;
    occupancyPercent: number;
    totalErrors: number;
  };
  /** LOCKER_ERROR was unimplemented before Phase 2 — the UI must say so rather than
   *  letting a zero read as "healthy hardware". */
  errorTrackingSince: string;
  slots: ApiLockerSlotReport[];
}


export interface ApiVerificationReport {
  days: number;
  qualityGate: {
    placementCaptures: number;
    failed: number;
    rejectionRatePercent: number | null;
    reasons: { reason: string; count: number }[];
  };
  classification: {
    scoredRefunds: number;
    thresholds: { autoApprove: number; manualReview: number };
    bands: { autoApprove: number; manualReview: number; autoDeny: number };
    automationRatePercent: number | null;
    histogram: { from: number; to: number; count: number; band: string }[];
  };
  adminOverride: {
    pendingBandTotal: number;
    approved: number;
    denied: number;
    unresolved: number;
    approvalRatePercent: number | null;
  };
}

export interface ApiFinancialHealthReport {
  days: number;
  liabilities: {
    platformFloat: number;
    walletHolders: number;
    pendingCashouts: { count: number; total: number };
  };
  topUps: { count: number; total: number; rows: { date: string; count: number; total: number }[] };
  payments: {
    attempted: number;
    succeeded: number;
    successRatePercent: number | null;
    byStatus: { status: string; count: number }[];
    byMethod: { method: string; total: number; paid: number; successRatePercent: number | null }[];
  };
}

export interface ApiUserGrowthReport {
  days: number;
  totals: {
    users: number;
    byRole: { role: string; count: number }[];
    verified: number;
    unverified: number;
    verifiedPercent: number | null;
  };
  signups: Record<string, number | string>[];
  engagement: {
    activeBuyers: number;
    repeatBuyers: number;
    repeatBuyerRatePercent: number | null;
    activeSellers: number;
    repeatSellers: number;
    repeatSellerRatePercent: number | null;
  };
  topSellers: { userId: string; name: string; sales: number; earned: number }[];
  topBuyers: { userId: string; name: string; purchases: number; spend: number }[];
}

export interface ApiInventoryReport {
  totals: { items: number; active: number; byStatus: { status: string; count: number }[] };
  byCategory: { category: string; count: number; totalValue: number; averagePrice: number }[];
  byCondition: { condition: string; count: number }[];
  planMix: { planKey: string; name: string; count: number; revenue: number }[];
  aging: {
    thresholdDays: number;
    count: number;
    items: { id: string; title: string; category: string; price: number; slotId: string | null; seller: string | null; ageDays: number }[];
  };
  expiringSoon: {
    withinDays: number;
    count: number;
    items: { id: string; title: string; slotId: string | null; seller: string | null; daysLeft: number }[];
  };
}

export interface ApiOrdersFunnelReport {
  days: number;
  totals: {
    orders: number;
    completed: number;
    cancelled: number;
    refunded: number;
    held: number;
    cancellationRate: number | null;
    refundRate: number | null;
    completionRate: number | null;
  };
  byStatus: { status: string; count: number }[];
  holdTiming: {
    policyHours: number;
    measuredFrom: string;
    sampleSize: number;
    medianObservedHours: number | null;
    overPolicyCount: number;
  };
  timeToSaleByCategory: { category: string; sales: number; medianHours: number | null }[];
  /** 7 rows (day of week, UTC) x 24 columns (hour). */
  heatmap: number[][];
}

export const reportsApi = {
  overview: () => apiFetch<{ overview: ApiOverview }>("/api/reports/overview"),

  /** Phase 5E E8.1: what waits on an admin across the marketplace pages (GET /api/reports/queue). */
  queue: () =>
    apiFetch<{ queue: { returns: number; penaltiesOwed: number; penaltiesOwedAmount: number; proofs: number; stockReports: number; chatReports: number; verifications: number } }>(
      "/api/reports/queue",
    ),

  /** Money on hand, owed, held, refunded, earned, and the books check. All-time balances. */
  money: () => apiFetch<ApiMoney>("/api/reports/money"),

  lockers: (days = 30) => apiFetch<ApiLockerReport>(`/api/reports/lockers?days=${days}`),

  ordersFunnel: (days = 30) =>
    apiFetch<ApiOrdersFunnelReport>(`/api/reports/orders-funnel?days=${days}`),

  verification: (days = 30) =>
    apiFetch<ApiVerificationReport>(`/api/reports/verification?days=${days}`),

  inventory: () => apiFetch<ApiInventoryReport>("/api/reports/inventory"),

  financialHealth: (days = 30) =>
    apiFetch<ApiFinancialHealthReport>(`/api/reports/financial-health?days=${days}`),

  userGrowth: (days = 30) =>
    apiFetch<ApiUserGrowthReport>(`/api/reports/users?days=${days}`),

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

  daily: (days: number) =>
    apiFetch<{ rows: ApiDailyRow[]; days: number; bucket?: "hour" | "day" }>(
      `/api/reports/daily?days=${days}`,
    ),
  /** Owner 2026-12-01: an exact period (ISO date-times); rows are hourly for two days or less. */
  dailyRange: (from: string, to: string) =>
    apiFetch<{ rows: ApiDailyRow[]; days: number; from: string; to: string; bucket: "hour" | "day" }>(
      `/api/reports/daily?${new URLSearchParams({ from, to })}`,
    ),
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
  /** Phase 5E E8.3 (additive): set when an admin deactivated the account. */
  deactivatedAt?: string | null;
  /** Owner 2026-12-01 (additive): when a temporary deactivation ends by itself. */
  deactivatedUntil?: string | null;
  deletedAt?: string | null;
  _count?: { items: number; buyerOrders: number; sellerOrders: number };
}

export interface ApiItem {
  id: string;
  title: string;
  category: string;
  condition: string;
  price: string;
  description: string;
  imageUrl?: string;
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

/** Phase 5E E11.4: GET /api/items/admin/:id/review (docs/decisions/listing-review.md). Never carries a locker code. */
export interface ListingReview {
  item: ApiItem & {
    imageUrls: string[];
    videoUrl: string | null;
    stock: number | null;
    savedCount: number;
    removedReason: string | null;
    removedAt: string | null;
    orders: { id: string; status: string; quantity: number | null; createdAt: string }[];
  };
  seller: {
    id: string;
    fullName: string;
    email: string;
    createdAt: string;
    isVerified: boolean;
    deactivatedAt: string | null;
    rating: number | null;
    reviewCount: number;
    listings: Record<string, number>;
    openPenalties: number;
  };
  dropOff: { id: string; url: string | null; createdAt: string; classification: unknown } | null;
  history: { action: string; at: string; actorId: string; metadata: unknown }[];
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
  quantity?: number | null;
  refund?: ApiRefund;
  events?: ApiOrderEvent[];
}

/** GET /api/orders/admin/all. `page`, `limit`, `counts` added to the type in Phase 5E E11.7a (the API always sent page/limit). */
export interface AdminOrderList {
  total: number;
  page: number;
  limit: number;
  orders: ApiOrder[];
  counts: Record<"HELD" | "COMPLETED" | "REFUND_REQUESTED" | "REFUNDED" | "PARTIAL_REFUND" | "CANCELLED", number>;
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
  lastEvent?: string;
  cameraIndex?: number | null;
  currentItem?: ApiItem;
  events?: ApiLockerEvent[];
}

// ─── IoT / Monitor types ──────────────────────────────────────────────────────
export interface WsEspHealth {
  type: "ESP_HEALTH";
  connected: boolean;
  deviceId: string;
  lastSeen: number;
  heartbeatCount: number;
  rssi: number | null;
  uptime: number | null;
  freeHeap: number | null;
  slots: { slotId: string; doorOpen: boolean }[];
}

export interface WsCameraStatus {
  type: "CAMERA_SERVER_STATUS";
  online: boolean;
  lastSeen: number;
  cameras: { index: number; name: string }[];
}

export interface WsCaptureResult {
  type: "CAPTURE_RESULT";
  requestId: string;
  slotId: string;
  imageUrl: string;
  ts: number;
}

export interface WsCaptureError {
  type: "CAPTURE_ERROR";
  requestId: string;
  slotId: string;
  error: string;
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
  /** Phase 5E E11.1 (additive): the buyer's reason, its kind, and how many photos/videos they sent (admin list). */
  reason?: string | null;
  reasonKind?: RefundReasonKind | null;
  evidenceCount?: number;
  evidence?: RefundEvidence[];
  /*
   * Additive, read-only — `classificationResult` already exists on the Prisma `Refund`
   * model and the admin/all + detail routes already return it (no `select` narrows it
   * out), it was just never typed or shown. The live create/process code path never
   * populates it (only `POST /refunds/:id/process` writes it, and nothing calls that
   * with a value) — but seeded refunds carry a real, rich payload (confidence,
   * method_scores, quality_issues, ocr), confirmed by querying the live API directly
   * rather than assumed from reading the service code alone. Render what's there.
   */
  classificationResult?: {
    decision?: string;
    confidence?: number;
    quality_issues?: { passed?: boolean; issue?: string }[];
  } | null;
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
  /** Slots taken offline by an admin — capacity that is NOT available and NOT occupied. */
  outOfServiceSlots: number;
  /** Slots that can be rented right now. */
  availableSlots: number;
  platformRevenue: string | number;
  /** ADMIN-METRICS.md §3 — money owed back to users, sitting in wallets. */
  platformFloat: string | number;
}

export interface ApiDailyRow {
  date: string;
  sales_count: number;
  sales_total: number;
  commission_count: number;
  commission_total: number;
  refund_count: number;
  refund_total: number;
  payout_count: number;
  payout_total: number;
  topup_count: number;
  topup_total: number;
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

export interface ApiManualTopUp {
  id: string;
  userId: string;
  user?: { id: string; fullName: string; email: string };
  /** The code the user puts in the GCash note, e.g. "UT-7KQ4MX". */
  reference: string;
  amount: string;
  status: "pending" | "paid" | "rejected";
  createdAt: string;
  completedAt?: string | null;
}

export interface ApiCashoutRequest {
  id: string;
  userId: string;
  user?: { id: string; fullName: string; email: string };
  amount: string;
  method: "GCASH" | "MAYA" | "BANK";
  accountNumber: string;
  accountName: string;
  status: "PENDING" | "PROCESSING" | "PAID" | "DENIED";
  adminNotes?: string;
  requestedAt: string;
  processedAt?: string;
}

/**
 * GET /api/reports/money (owner request 2026-10-26, docs/decisions/manual-money-only.md).
 * Cash crosses the boundary only on an approved top-up (in) or a cashout marked paid (out).
 */
export interface ApiMoney {
  cash: { onHand: number; receivedTotal: number; receivedCount: number; sentTotal: number; sentCount: number };
  owedToUsers: { walletBalances: number; walletHolders: number; cashoutsToSend: number; cashoutsToSendCount: number; total: number };
  escrow: { held: number; orders: number };
  refunds: { returnedToBuyers: number; returnedCount: number; pending: number; pendingCount: number };
  expectedIn: { topUpsAwaiting: number; count: number };
  earned: { total: number; commission: number; slotFees: number };
  /** difference should be 0: cash on hand minus everything it should be covering. */
  books: { accountedFor: number; difference: number };
  recentMovements: Array<{ kind: "in" | "out"; id: string; amount: number; at: string | null; who: string; detail: string }>;
}

// ─── Listing chat moderation (Phase 5E E7.3, admin; docs/decisions/listing-chat.md) ─────────
export interface ChatReport {
  id: string;
  threadId: string;
  senderId: string;
  /** Admins see the body even when hidden. */
  body: string;
  createdAt: string;
  reportedAt: string;
  reportReason: string | null;
  reportDismissedAt: string | null;
  hiddenAt: string | null;
  sender: { id: string; fullName: string; email: string; chatMutedUntil: string | null };
  reportedBy: { id: string; fullName: string; email: string } | null;
  thread: { id: string; buyerId: string; sellerId: string; item: { id: string; title: string } };
}
export interface ChatAdminThread {
  id: string;
  buyerId: string;
  sellerId: string;
  item: { id: string; title: string; price: string; status: string };
  buyer: { id: string; fullName: string };
  seller: { id: string; fullName: string };
  messages: { id: string; senderId: string; body: string; createdAt: string; hiddenAt: string | null; reportedAt: string | null }[];
}

export const chatAdminApi = {
  reports: (status: "open" | "done") => apiFetch<{ reports: ChatReport[] }>(`/api/chat/admin/reports?status=${status}`),
  thread: (id: string) => apiFetch<{ thread: ChatAdminThread }>(`/api/chat/admin/threads/${id}`),
  hide: (messageId: string) => apiFetch<unknown>(`/api/chat/admin/messages/${messageId}/hide`, { method: "POST" }),
  dismiss: (messageId: string) => apiFetch<unknown>(`/api/chat/admin/messages/${messageId}/dismiss`, { method: "POST" }),
  mute: (userId: string, hours: number) =>
    apiFetch<{ chatMutedUntil: string }>(`/api/chat/admin/users/${userId}/mute`, { method: "POST", body: JSON.stringify({ hours }) }),
  unmute: (userId: string) => apiFetch<unknown>(`/api/chat/admin/users/${userId}/unmute`, { method: "POST" }),
};

// ─── Student-ID verification (Phase 5E E11.5, docs/decisions/account-verification.md) ──────────────────────────────────────────

/**
 * A private file (a student-ID photo): fetched with the access token, which an <img src> cannot send, refreshed once on a 401.
 * The caller shows it through URL.createObjectURL and revokes it when done.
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

export interface VerificationRequestRow {
  id: string;
  status: VerificationStatus;
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  /** /api/verification/<id>/photo: private, fetch it with fetchPrivateBlob. */
  photoUrl: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    isVerified: boolean;
    createdAt: string;
    deactivated: boolean;
    listings: number;
    orders: number;
  };
}

export const verificationApi = {
  queue: (params: { status: VerificationStatus; limit?: number }) =>
    apiFetch<{ total: number; page: number; requests: VerificationRequestRow[] }>(
      `/api/verification/admin?${new URLSearchParams({ status: params.status, limit: String(params.limit ?? 50) })}`,
    ),
  decide: (id: string, body: { approved: true } | { approved: false; reason: string }) =>
    apiFetch<{ request: Omit<VerificationRequestRow, "user" | "decidedBy"> }>(`/api/verification/admin/${id}/decide`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
