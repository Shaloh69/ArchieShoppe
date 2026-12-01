"use client";

// Reference: design/references/pages/admin-users/
//
// /users REBUILT by the owner's request (2026-11-10, Phase 5E E8.3; docs/decisions/admin-lockers-revamp.md), from the template
// (CLAUDE.md §1 rule 2a) and beside the rebuilt /lockers: the head, SearchField + SegmentedControl filters, raised rows, an inline
// panel (?user=) in sections, elements/status-pill (account kind), components/modal's FormDialog with a reason for deactivating
// and for reactivating, elements/button (Deactivate is the one danger action). Owner's policy at deactivation: listings hidden,
// open orders finish, wallet frozen and kept.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { RadioGroup } from "@/components/choice/choice";
import { Icon } from "@/components/icon/icon";
import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl } from "@/components/tabs/tabs";
import { SearchField, TextArea, TextField } from "@/components/text-field/text-field";
import { usersApi, type ApiUser, type ApiUserDetail } from "@/lib/api-client";
import { peso } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

import "../subscriptions-admin/subscriptions-admin.css";
import "../lockers-admin/lockers-admin.css";
import "./users-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; users: ApiUser[]; total: number };
type Detail = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; user: ApiUserDetail };

const STATUS = [
  { value: "all", label: "All" },
  { value: "unverified", label: "Not verified" },
  { value: "deactivated", label: "Deactivated" },
  { value: "deleted", label: "Deleted" },
];
const ROLES = [
  { value: "all", label: "All roles" },
  { value: "BUYER", label: "Buyers" },
  { value: "SELLER", label: "Sellers" },
  { value: "ADMIN", label: "Admins" },
];
const ROLE_WORD: Record<string, string> = { BUYER: "Buyer", SELLER: "Seller", ADMIN: "Admin" };
const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

function accountStatus(u: Pick<ApiUser, "isVerified" | "deactivatedAt" | "deletedAt">) {
  return u.deletedAt ? "DELETED" : u.deactivatedAt ? "DEACTIVATED" : u.isVerified ? "VERIFIED" : "UNVERIFIED";
}

function UserRow({ u, selected, onPick }: { u: ApiUser; selected: boolean; onPick: () => void }) {
  return (
    <li>
      <button type="button" className="ua-row" aria-pressed={selected} onClick={onPick} data-user-row={u.id} data-user-status={accountStatus(u)}>
        <span className="ua-initials" aria-hidden>
          {initials(u.fullName)}
        </span>
        <span className="ua-row-text">
          <span className="ua-row-top">
            <span className="ua-name">{u.fullName}</span>
            <StatusPill kind="account" status={accountStatus(u)} size="sm" />
          </span>
          <span className="subs-muted ua-email">{u.email}</span>
          <span className="subs-muted tnum">
            {ROLE_WORD[u.role] ?? u.role} · {peso(Number(u.walletBalance))} in wallet · joined {formatWhen(u.createdAt).split(",")[0]}
          </span>
        </span>
      </button>
    </li>
  );
}

function Panel({
  id,
  detail,
  onVerify,
  onRole,
  onDeactivate,
  onReactivate,
  onDelete,
}: {
  id: string;
  detail: Detail;
  onVerify: (u: ApiUserDetail) => Promise<void>;
  onRole: (u: ApiUserDetail, role: "BUYER" | "SELLER") => Promise<void>;
  onDeactivate: (u: ApiUserDetail) => void;
  onReactivate: (u: ApiUserDetail) => void;
  onDelete: (u: ApiUserDetail) => void;
}) {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  if (detail.kind === "loading")
    return (
      <section className="lk-panel" data-user-panel={id} data-user-detail="loading">
        <SkeletonGroup label="Loading the account">
          <Bone w="60%" h="1.75rem" />
          <Bone w="80%" />
          <Bone shape="block" w="100%" h="8rem" />
        </SkeletonGroup>
      </section>
    );
  if (detail.kind === "failed")
    return (
      <section className="lk-panel" data-user-panel={id} data-user-detail="failed">
        <StateBlock variant={variantOf(detail.error)} title="This account did not load" reason={reasonOf(detail.error)} />
      </section>
    );
  const u = detail.user;
  const off = !!u.deactivatedAt;
  const gone = !!u.deletedAt;
  const lastDeactivation = u.statusChanges.find((c) => c.action === "DEACTIVATE");
  return (
    <section className="lk-panel" aria-labelledby="ua-panel-title" data-user-panel={u.id} data-user-detail="ready">
      <header className="lk-panel-head">
        <span className="ua-initials ua-initials-lg" aria-hidden>
          {initials(u.fullName)}
        </span>
        <div>
          <h2 id="ua-panel-title" className="lk-h2">
            {u.fullName}
          </h2>
          <StatusPill kind="account" status={accountStatus(u)} size="sm" />
        </div>
      </header>

      <section className="lk-section" aria-labelledby="ua-identity">
        <h3 id="ua-identity" className="lk-h3">
          Identity
        </h3>
        <dl className="lk-facts">
          <dt>Email</dt>
          <dd className="ua-break">{u.email}</dd>
          <dt>Account id</dt>
          <dd className="ua-break tnum">{u.id}</dd>
          <dt>Joined</dt>
          <dd>{formatWhen(u.createdAt)}</dd>
          <dt>Wallet</dt>
          <dd className="tnum">{peso(Number(u.walletBalance))}</dd>
        </dl>
      </section>

      <section className="lk-section" aria-labelledby="ua-verify" data-user-verification={u.isVerified ? "yes" : "no"}>
        <h3 id="ua-verify" className="lk-h3">
          Verification
        </h3>
        <p className="subs-muted">
          {u.isVerified
            ? "Verified: the user sees it on their profile."
            : "Not verified yet. Check the name and the UCLM email, then verify; the user sees it on their profile."}
        </p>
        {!u.isVerified && (
          <div className="subs-actions">
            <Button size="sm" variant="secondary" icon="success" loading={busy} disabled={off} onClick={() => run(() => onVerify(u))} data-user-verify="">
              Verify account
            </Button>
          </div>
        )}
      </section>

      <section className="lk-section" aria-labelledby="ua-role">
        <h3 id="ua-role" className="lk-h3">
          Role
        </h3>
        <p className="subs-muted" data-user-role={u.role}>
          {u.role === "ADMIN"
            ? "Admin. Admin roles are not changed here."
            : u.role === "SELLER"
              ? "Seller: can list items and rent lockers, and buy."
              : "Buyer: can buy. A seller can also list items and rent lockers."}
        </p>
        {u.role !== "ADMIN" && (
          <div className="subs-actions">
            {u.role === "SELLER" ? (
              <Button size="sm" variant="outline" disabled={busy || off} onClick={() => run(() => onRole(u, "BUYER"))} data-user-make-buyer="">
                Make buyer
              </Button>
            ) : (
              <Button size="sm" variant="outline" icon="sell" disabled={busy || off} onClick={() => run(() => onRole(u, "SELLER"))} data-user-make-seller="">
                Make seller
              </Button>
            )}
          </div>
        )}
      </section>

      <section className="lk-section" aria-labelledby="ua-status" data-user-account={off ? "deactivated" : "active"}>
        <h3 id="ua-status" className="lk-h3">
          Account status
        </h3>
        {off ? (
          <div className="ua-off" data-user-deactivated="">
            <p>
              <strong>Deactivated {formatWhen(u.deactivatedAt!)}</strong>
              {lastDeactivation?.admin ? ` by ${lastDeactivation.admin.fullName}` : ""}
            </p>
            <p className="subs-muted">Reason: “{u.deactivationReason}”</p>
            {/* Owner 2026-12-01: a temporary deactivation says when it ends by itself. */}
            <p className="subs-muted" data-user-deactivated-until={u.deactivatedUntil ?? "never"}>
              {u.deactivatedUntil
                ? `Temporary: reactivated automatically ${formatWhen(u.deactivatedUntil)}.`
                : "Until an admin reactivates it."}
            </p>
            <p className="subs-muted">
              Cannot sign in. Listings hidden ({u.open.listingsOnSale}); open orders finishing ({u.open.openOrders}); wallet kept (
              {peso(u.open.walletBalance)}).
            </p>
          </div>
        ) : (
          <p className="subs-muted">Active: can sign in, buy and sell.</p>
        )}
        {gone ? (
          <p className="subs-muted" data-user-deleted="">
            Deleted {formatWhen(u.deletedAt!)}: the person was erased; orders and wallet records stay as &ldquo;Deleted user&rdquo; for the
            books.
          </p>
        ) : (
          <div className="subs-actions">
            {off ? (
              <>
                <Button size="sm" variant="secondary" icon="success" onClick={() => onReactivate(u)} data-user-reactivate="">
                  Reactivate
                </Button>
                <Button size="sm" variant="danger" icon="error" onClick={() => onDelete(u)} data-user-delete="">
                  Delete account
                </Button>
              </>
            ) : (
              <Button size="sm" variant="danger" icon="cancelled" onClick={() => onDeactivate(u)} data-user-deactivate="">
                Deactivate account
              </Button>
            )}
          </div>
        )}
      </section>

      <section className="lk-section" aria-labelledby="ua-history" data-user-history={u.statusChanges.length}>
        <h3 id="ua-history" className="lk-h3">
          Status history
        </h3>
        {u.statusChanges.length === 0 ? (
          <p className="subs-muted">Never deactivated.</p>
        ) : (
          <ol className="lk-events">
            {u.statusChanges.map((c) => (
              <li key={c.id} data-user-change={c.action}>
                <span>
                  {c.action === "DEACTIVATE" ? "Deactivated" : c.action === "DELETE" ? "Deleted" : "Reactivated"}: “{c.reason}”
                </span>
                <span className="subs-muted">
                  {c.admin?.fullName ?? "An admin"} · {formatWhen(c.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="lk-section" aria-labelledby="ua-activity">
        <h3 id="ua-activity" className="lk-h3">
          Activity
        </h3>
        <dl className="lk-facts">
          <dt>Listings</dt>
          <dd>{u.items.length ? u.items.slice(0, 3).map((i) => `${i.title} (${sentence(i.status)})`).join(" · ") : "None"}</dd>
          <dt>Purchases</dt>
          <dd className="tnum">{u.buyerOrders.length ? `${u.buyerOrders.length} recent, ${u.open.openOrders} open` : "None"}</dd>
        </dl>
      </section>
    </section>
  );
}

export function UsersAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const selectedId = params.get("user");
  const status = params.get("status") ?? "all";
  const role = params.get("role") ?? "all";
  const [query, setQuery] = useState("");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [detail, setDetail] = useState<Detail>({ kind: "loading" });
  const [dialog, setDialog] = useState<{ kind: "deactivate" | "reactivate" | "delete"; user: ApiUserDetail } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await usersApi.adminAll({ limit: "200" });
      setState({ kind: "ready", users: res.users, total: res.total });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, []);
  const loadDetail = useCallback(async (id: string) => {
    try {
      const res = await usersApi.detail(id);
      setDetail({ kind: "ready", user: res.user });
    } catch (error) {
      setDetail({ kind: "failed", error });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!selectedId) return;
    setDetail({ kind: "loading" });
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const setParam = (key: string, value: string | null, fallback = "all") => {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === fallback) next.delete(key);
    else next.set(key, value);
    router.replace(`/users${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const q = query.trim().toLowerCase();
  const rows = useMemo(() => {
    if (state.kind !== "ready") return [];
    return state.users
      .filter((u) => (role === "all" ? true : u.role === role))
      .filter((u) =>
        status === "deleted"
          ? !!u.deletedAt
          : u.deletedAt
            ? false
            : status === "deactivated"
              ? !!u.deactivatedAt
              : status === "unverified"
                ? !u.isVerified && !u.deactivatedAt
                : true,
      )
      .filter((u) => !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.id.toLowerCase().includes(q));
  }, [state, role, status, q]);
  const counts = useMemo(() => {
    const all = state.kind === "ready" ? state.users : [];
    const live = all.filter((u) => !u.deletedAt);
    return { unverified: live.filter((u) => !u.isVerified && !u.deactivatedAt).length, deactivated: live.filter((u) => u.deactivatedAt).length };
  }, [state]);

  const refresh = async (id: string) => {
    await Promise.all([load(), loadDetail(id)]);
  };

  const verify = async (u: ApiUserDetail) => {
    try {
      await usersApi.update(u.id, { isVerified: true });
      notifySuccess({ title: "Verified", description: `${u.fullName} is verified; they see it on their profile.` });
      await refresh(u.id);
    } catch (e) {
      notifyError({ title: "Not verified", description: (e as Error).message });
    }
  };
  const changeRole = async (u: ApiUserDetail, next: "BUYER" | "SELLER") => {
    try {
      await usersApi.update(u.id, { role: next });
      notifySuccess({ title: `${u.fullName} is now a ${ROLE_WORD[next]!.toLowerCase()}` });
      await refresh(u.id);
    } catch (e) {
      notifyError({ title: "Role not changed", description: (e as Error).message });
    }
  };

  return (
    <article className="subs lk ua" data-users={state.kind}>
      <header className="lk-head">
        <div className="subs-head">
          <h1 className="subs-h1">Users</h1>
          <p className="subs-muted">
            Every account: verify students, set buyer or seller, and deactivate, reactivate or delete an account with a reason. Pick an
            account to open its panel.
          </p>
        </div>
      </header>

      <div className="ua-filters">
        <SearchField label="Search accounts" placeholder="Name, email or id" value={query} onChange={(e) => setQuery(e.target.value)} data-users-search="" />
        <SegmentedControl
          legend="Status"
          legendHidden
          name="ua-status"
          value={status}
          onChange={(v) => setParam("status", v)}
          options={STATUS}
          data-users-status=""
        />
        <SegmentedControl legend="Role" legendHidden name="ua-role" value={role} onChange={(v) => setParam("role", v)} options={ROLES} data-users-role="" />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the accounts" className="ua-list">
          {[0, 1, 2, 3, 4].map((i) => (
            <Bone key={i} shape="block" w="100%" h="4.5rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The accounts did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" && (
        <div className="lk-main ua-main" data-has-panel={selectedId ? "true" : "false"}>
          <div className="ua-list-wrap">
            <p className="subs-muted tnum" data-users-count={rows.length}>
              {rows.length} of {state.total} account{state.total === 1 ? "" : "s"}
              {state.total > state.users.length ? ` (newest ${state.users.length} loaded)` : ""} · {counts.unverified} not verified ·{" "}
              {counts.deactivated} deactivated
            </p>
            {rows.length === 0 ? (
              <StateBlock variant={q || status !== "all" || role !== "all" ? "filtered" : "empty"} title="No accounts here">
                Try another filter or search.
              </StateBlock>
            ) : (
              <ul className="ua-list" aria-label="Accounts">
                {rows.map((u) => (
                  <UserRow key={u.id} u={u} selected={u.id === selectedId} onPick={() => setParam("user", u.id, "")} />
                ))}
              </ul>
            )}
          </div>
          {selectedId ? (
            <Panel
              key={selectedId}
              id={selectedId}
              detail={detail}
              onVerify={verify}
              onRole={changeRole}
              onDeactivate={(user) => setDialog({ kind: "deactivate", user })}
              onReactivate={(user) => setDialog({ kind: "reactivate", user })}
              onDelete={(user) => setDialog({ kind: "delete", user })}
            />
          ) : (
            <div className="lk-panel lk-panel-hint" data-user-panel="none">
              <Icon name="account" size="xl" weight="duotone" />
              <p className="subs-title">Pick an account</p>
              <p className="subs-muted">Its panel shows who it is, verification, role, its status with every reason, and its activity.</p>
            </div>
          )}
        </div>
      )}

      <FormDialog
        open={!!dialog}
        onClose={() => setDialog(null)}
        title={
          dialog?.kind === "deactivate"
            ? `Deactivate ${dialog.user.fullName}?`
            : dialog?.kind === "delete"
              ? `Delete ${dialog.user.fullName} for good?`
              : `Reactivate ${dialog?.user.fullName ?? ""}?`
        }
        description={
          dialog?.kind === "deactivate"
            ? `They are signed out and cannot sign in. ${dialog.user.open.listingsOnSale} listing(s) on sale are hidden until reactivation; ${dialog.user.open.openOrders} open order(s) finish as usual; the wallet (${peso(dialog.user.open.walletBalance)}) is kept.`
            : dialog?.kind === "delete"
              ? `This cannot be undone. Their name, email, password, photo, chats, wishlist and notifications are erased and the email can register again; orders and wallet records stay as "Deleted user" so the books balance (an account with no history is removed entirely). Needs: wallet at ${peso(0)} (now ${peso(dialog.user.open.walletBalance)}), no open orders (now ${dialog.user.open.openOrders}), no listings on sale (now ${dialog.user.open.listingsOnSale}).`
              : "They can sign in again and their hidden listings are back on sale."
        }
        submitLabel={dialog?.kind === "deactivate" ? "Deactivate" : dialog?.kind === "delete" ? "Delete for good" : "Reactivate"}
        data-user-status-dialog={dialog?.kind ?? ""}
        onSubmit={async (form) => {
          if (!dialog) return;
          const data = new FormData(form);
          const reason = String(data.get("reason") ?? "").trim();
          const confirmEmail = String(data.get("confirmEmail") ?? "").trim();
          const problems: Record<string, string> = {};
          if (reason.length < 5) problems.reason = "Give the reason (at least 5 characters); it is kept in the account's history.";
          if (dialog.kind === "delete" && confirmEmail.toLowerCase() !== dialog.user.email.toLowerCase())
            problems.confirmEmail = "Type the account's email exactly to confirm.";
          if (Object.keys(problems).length) throw new FormError(problems);
          try {
            if (dialog.kind === "deactivate") await usersApi.deactivate(dialog.user.id, reason, Number(data.get("duration")) || undefined);
            else if (dialog.kind === "delete") await usersApi.remove(dialog.user.id, reason, confirmEmail);
            else await usersApi.reactivate(dialog.user.id, reason);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          const id = dialog.user.id;
          const kind = dialog.kind;
          notifySuccess({ title: kind === "deactivate" ? "Account deactivated" : kind === "delete" ? "Account deleted" : "Account reactivated" });
          setDialog(null);
          if (kind === "delete") {
            setParam("user", null, "");
            await load();
          } else await refresh(id);
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            {dialog?.kind === "deactivate" && (
              <RadioGroup
                legend="For how long?"
                hint="A temporary deactivation ends by itself; the account is reactivated automatically, no admin needed."
                name="duration"
                defaultValue=""
                options={[
                  { value: "", label: "Until I reactivate it" },
                  { value: "24", label: "24 hours" },
                  { value: "168", label: "7 days" },
                  { value: "720", label: "30 days" },
                  { value: "8760", label: "1 year" },
                ]}
                data-user-duration=""
              />
            )}
            <TextArea
              label={dialog?.kind === "deactivate" ? "Reason for deactivating" : dialog?.kind === "delete" ? "Reason for deleting" : "Reason for reactivating"}
              name="reason"
              rows={3}
              maxChars={500}
              disabled={busy}
              error={fieldErrors.reason}
              data-user-reason=""
            />
            {dialog?.kind === "delete" && (
              <TextField
                label={`Type ${dialog.user.email} to confirm`}
                name="confirmEmail"
                autoComplete="off"
                disabled={busy}
                error={fieldErrors.confirmEmail}
                data-user-confirm-email=""
              />
            )}
          </>
        )}
      </FormDialog>
    </article>
  );
}
