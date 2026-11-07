"use client";

// Reference: design/references/pages/admin-subscriptions/
//
// NEW /subscriptions (Phase 5E E2.4): every locker rental, built from the template (CLAUDE.md §1 rule 2a): the shop's My lockers
// rows (door-plate number, status pill, time left, what is in it) in admin's shell, a status filter (components/tabs-segmented's
// SegmentedControl), Extend (components/modal FormDialog, free days) and End (ConfirmDialog). Filtered by user or locker from the
// URL (?userId=, ?slotId=) so other admin pages can link here. The data is the API's: GET /api/subscriptions/admin/all.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextField } from "@/components/text-field/text-field";
import { subscriptionsApi, type AdminSubscription } from "@/lib/api-client";

import "./subscriptions-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; total: number; rows: AdminSubscription[] };

const STATUS = [
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "ENDED", label: "Ended" },
  { value: "ALL", label: "All" },
];
const ITEM_WORD: Record<string, string> = { DRAFT: "waiting for drop-off", ACTIVE: "for sale", PENDING: "sold, awaiting pickup", SOLD: "sold", REMOVED: "removed" };

function Row({ sub, onExtend, onEnd }: { sub: AdminSubscription; onExtend: (s: AdminSubscription) => void; onEnd: (s: AdminSubscription) => void }) {
  const item = sub.items.find((i) => i.slotId);
  const live = !!item && ["DRAFT", "ACTIVE", "PENDING"].includes(item.status);
  return (
    <li className="subs-row" data-subscription={sub.id} data-status={sub.status}>
      <div className="subs-plate" aria-hidden>
        <span className="subs-plate-label">Locker</span>
        <span className="subs-plate-no tnum">{sub.slotId.replace(/^S-0?/, "")}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            Locker {sub.slotId} · <Link href={`/subscriptions?userId=${sub.user.id}`} className="subs-user" data-subs-user="">{sub.user.fullName}</Link>
            <span className="subs-muted"> {sub.user.email}</span>
          </p>
          <StatusPill kind="locker" status={sub.status} size="sm" />
        </div>
        <p className="subs-muted" data-subs-time="">
          {sub.status === "ACTIVE"
            ? `${sub.daysLeft} ${sub.daysLeft === 1 ? "day" : "days"} left · until ${formatWhen(sub.endsAt)}`
            : `${sub.status === "ENDED" ? "Ended" : "Ran out"} ${formatWhen(sub.endedAt ?? sub.endsAt)}`}
          {" · "}
          {sub.plan.name} ({formatPeso(Number(sub.plan.price))}, {sub.plan.durationDays} days) · since {formatWhen(sub.startsAt)}
        </p>
        <p className="subs-contents" data-subs-contents="">
          {item ? (
            <>
              <strong>{item.title}</strong> <span className="subs-muted">{ITEM_WORD[item.status] ?? item.status.toLowerCase()}</span>
            </>
          ) : (
            <span className="subs-muted">{sub.status === "ACTIVE" ? "Empty" : "Nothing left in it"}</span>
          )}
        </p>
        {sub.status !== "ENDED" && (
          <div className="subs-actions">
            <Button size="sm" variant="secondary" onClick={() => onExtend(sub)} data-subs-extend="">
              Extend
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onEnd(sub)} disabled={live} data-subs-end="">
              End
            </Button>
            {live && <span className="subs-muted subs-why">A listing is live in it: it can be ended once that is sold or taken off sale.</span>}
          </div>
        )}
      </div>
    </li>
  );
}

export function SubscriptionsAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const userId = params.get("userId") ?? "";
  const slotId = params.get("slotId") ?? "";
  const status = params.get("status") ?? "ACTIVE";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [extending, setExtending] = useState<AdminSubscription | null>(null);
  const [ending, setEnding] = useState<AdminSubscription | null>(null);

  const load = useCallback(async () => {
    try {
      const q: Record<string, string> = { limit: "100" };
      if (status !== "ALL") q.status = status;
      if (userId) q.userId = userId;
      if (slotId) q.slotId = slotId;
      const res = await subscriptionsApi.adminAll(q);
      setState({ kind: "ready", total: res.total, rows: res.subscriptions });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status, userId, slotId]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/subscriptions${next.toString() ? `?${next}` : ""}`);
  };

  const rows = state.kind === "ready" ? state.rows : [];
  const who = rows.find((r) => r.user.id === userId)?.user;

  return (
    <article className="subs" data-subscriptions={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Locker rentals</h1>
        <p className="subs-muted">Every locker a user rents, what is in it and how long it is theirs. Extending is free; ending refunds nothing.</p>
      </header>

      <div className="subs-filters">
        <SegmentedControl legend="Status" legendHidden name="subs-status" value={status} onChange={(v) => setParam("status", v === "ACTIVE" ? "" : v)} options={STATUS} data-subs-filter="" />
        {(userId || slotId) && (
          <p className="subs-scope" data-subs-scope="">
            {userId ? `Rentals of ${who?.fullName ?? "one user"}` : `Rentals of locker ${slotId}`} ·{" "}
            <button type="button" className="subs-clear" onClick={() => router.replace("/subscriptions")}>
              Show everyone
            </button>
          </p>
        )}
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the rentals" className="subs-list" data-subscriptions-loading="">
          {[0, 1, 2].map((i) => (
            <Bone key={i} shape="block" w="100%" h="7.5rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The rentals did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "ACTIVE" ? "No locker is rented right now" : "No rentals here"}>
            Rentals appear here when a seller rents a locker, with a listing or on its own from My lockers.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-subs-count={rows.length}>
            {rows.map((s) => (
              <Row key={s.id} sub={s} onExtend={setExtending} onEnd={setEnding} />
            ))}
          </ul>
        ))}

      <FormDialog
        open={!!extending}
        onClose={() => setExtending(null)}
        title={`Extend locker ${extending?.slotId ?? ""}`}
        description={extending ? `${extending.user.fullName}'s rental, now until ${formatWhen(extending.endsAt)}. Free: nothing is charged.` : undefined}
        submitLabel="Extend"
        data-subs-extend-dialog=""
        onSubmit={async (form) => {
          if (!extending) return;
          const days = Number(new FormData(form).get("days"));
          if (!Number.isInteger(days) || days < 1 || days > 365) throw new FormError({ days: "A whole number of days, 1 to 365." });
          try {
            await subscriptionsApi.extend(extending.id, days);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setExtending(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => <TextField label="Extra days" name="days" type="number" inputMode="numeric" min={1} max={365} disabled={busy} error={fieldErrors.days} data-subs-days="" />}
      </FormDialog>

      <ConfirmDialog
        open={!!ending}
        onClose={() => setEnding(null)}
        title={`End locker ${ending?.slotId ?? ""} now?`}
        confirmLabel="End rental"
        tone="danger"
        data-subs-end-dialog=""
        onConfirm={async () => {
          if (!ending) return;
          await subscriptionsApi.end(ending.id);
          setEnding(null);
          await load();
        }}
      >
        {ending ? `${ending.user.fullName} loses locker ${ending.slotId} now. The days left are not refunded.` : ""}
      </ConfirmDialog>
    </article>
  );
}
