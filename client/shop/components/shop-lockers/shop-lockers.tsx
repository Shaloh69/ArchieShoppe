"use client";

// Reference: design/references/pages/shop-lockers/ (NEW, Phase 5E E2.3), built from the gated template (CLAUDE.md §1 rule 2a):
// the My listings page's own structure (head with the main action, a stat strip, raised rows) and components/modal,
// elements/status-pill (the locker kind), elements/button, elements/price, elements/checkbox-radio-switch (the plan cards),
// components/state-block, loading/skeletons, components/toast.
//
// My lockers: every locker the user rents, what is in it and for how long; renew, end, list an item in it; rent a new one.
// The money is the API's: a rental and a renewal charge the plan's price from the wallet, ending refunds nothing.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { Checkbox, RadioGroup } from "@/components/choice/choice";
import { formatDeadline } from "@/components/code-display/code-display";
import { ConfirmDialog, FormDialog, FormError } from "@/components/modal/modal";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { ListSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { showToast } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { lockersApi, subscriptionsApi, type ApiLockerPlan, type ApiSubscription } from "@/lib/api-client";

import "./shop-lockers.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; subs: ApiSubscription[]; plans: ApiLockerPlan[] };

const LIVE = ["DRAFT", "ACTIVE", "PENDING"];
const ITEM_WORD: Record<string, string> = { DRAFT: "waiting for drop-off", ACTIVE: "for sale", PENDING: "sold, awaiting pickup", SOLD: "sold", REMOVED: "removed" };

/** What is in the locker now, in words. */
export function contentsLine(sub: ApiSubscription): string {
  const item = sub.items.find((i) => i.slotId);
  if (!item) return "Empty: you can list an item in it.";
  return `${item.title}, ${ITEM_WORD[item.status] ?? item.status.toLowerCase()}.`;
}

/**
 * Owner 2026-12-01: automatic renewal. On: the next period is charged from the wallet at the end; a wallet short of the price is
 * warned here (and notified a day ahead). Off: the locker is the seller's until the end of the period already paid.
 */
function AutoRenew({ sub, balance, onToggle }: { sub: ApiSubscription; balance: number | null; onToggle: (s: ApiSubscription, on: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const on = !!sub.autoRenew;
  const price = Number(sub.plan.price);
  const short = on && balance !== null && balance < price;
  return (
    <div className="locker-renew" data-locker-autorenew={on ? "on" : "off"}>
      <Checkbox
        label="Renew automatically"
        hint={
          on
            ? `${formatPeso(price)} comes out of your wallet ${formatDeadline(sub.endsAt)} for another ${sub.plan.durationDays} ${sub.plan.durationDays === 1 ? "day" : "days"}.`
            : `Off: the locker is yours until ${formatDeadline(sub.endsAt)}, then the rental ends. Nothing more is charged.`
        }
        checked={on}
        disabled={busy}
        onChange={async (e) => {
          const next = e.currentTarget.checked;
          setBusy(true);
          await onToggle(sub, next).finally(() => setBusy(false));
        }}
        data-locker-autorenew-toggle=""
      />
      {short && (
        <p className="type-body-sm locker-short" data-locker-short="">
          Your wallet has {formatPeso(balance!)}: <Link href="/wallet">top up</Link> before {formatDeadline(sub.endsAt)} to keep this locker.
        </p>
      )}
    </div>
  );
}

function Row({
  sub,
  balance,
  onRenew,
  onEnd,
  onToggle,
}: {
  sub: ApiSubscription;
  balance: number | null;
  onRenew: (s: ApiSubscription) => void;
  onEnd: (s: ApiSubscription) => void;
  onToggle: (s: ApiSubscription, on: boolean) => Promise<void>;
}) {
  const item = sub.items.find((i) => i.slotId);
  const active = sub.status === "ACTIVE";
  const busy = !!item && LIVE.includes(item.status);
  return (
    <li className="locker-row surface-raised" data-locker={sub.id} data-status={sub.status}>
      <div className="locker-badge" aria-hidden>
        <span className="type-caption text-paper-11">Locker</span>
        <span className="type-title-3 tnum">{sub.slotId.replace(/^S-0?/, "")}</span>
      </div>
      <div className="locker-text">
        <div className="locker-top">
          <h3 className="type-body font-semibold">Locker {sub.slotId}</h3>
          <StatusPill kind="locker" status={sub.status} size="sm" data-locker-status={sub.status} />
        </div>
        <p className="type-body-sm text-paper-11" data-locker-time="">
          {active
            ? `${sub.daysLeft} ${sub.daysLeft === 1 ? "day" : "days"} left · until ${formatDeadline(sub.endsAt)} · ${sub.plan.name}`
            : `${sub.status === "ENDED" ? "Ended" : "Ran out"} ${formatDeadline(sub.endedAt ?? sub.endsAt)} · ${sub.plan.name}`}
        </p>
        {active && (
          <p className="type-body-sm" data-locker-contents="">
            {item ? (
              <>
                <Link href={`/item/${item.id}`} className="locker-link">
                  {item.title}
                </Link>
                <span className="text-paper-11">, {ITEM_WORD[item.status] ?? item.status.toLowerCase()}</span>
              </>
            ) : (
              <span className="text-paper-11">Empty: you can list an item in it.</span>
            )}
          </p>
        )}
        {active && <AutoRenew sub={sub} balance={balance} onToggle={onToggle} />}
        {active && (
          <div className="locker-actions">
            {!busy && (
              <ButtonLink href={`/sell?locker=${sub.id}`} size="sm" data-locker-list="">
                {item ? "Replace with a new listing" : "List an item here"}
              </ButtonLink>
            )}
            <Button size="sm" variant="secondary" onClick={() => onRenew(sub)} data-locker-renew="">
              Renew for {formatPeso(Number(sub.plan.price))}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onEnd(sub)} disabled={busy} data-locker-end="">
              End rental
            </Button>
          </div>
        )}
        {active && busy && (
          <p className="type-caption text-paper-11" data-locker-busy="">
            It can be ended once its listing is sold and collected, or taken off sale.
          </p>
        )}
      </div>
    </li>
  );
}

export function ShopLockers() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [state, setState] = useState<State>({ kind: "loading" });
  // Owner 2026-12-01: the wallet against the next automatic renewal (a short wallet is warned on the row).
  const balance = user ? Number(user.walletBalance) : null;
  const toggle = async (sub: ApiSubscription, on: boolean) => {
    try {
      const { subscription } = await subscriptionsApi.setAutoRenew(sub.id, on);
      showToast({
        tone: "success",
        title: on ? `Locker ${subscription.slotId} renews automatically` : `Automatic renewal off for locker ${subscription.slotId}`,
        detail: on ? `Next charge ${formatDeadline(subscription.endsAt)}` : `Yours until ${formatDeadline(subscription.endsAt)}`,
      });
      await load();
    } catch (e) {
      showToast({ tone: "error", title: "That did not change", detail: reasonOf(e) });
    }
  };
  const [renewing, setRenewing] = useState<ApiSubscription | null>(null);
  const [ending, setEnding] = useState<ApiSubscription | null>(null);
  const [renting, setRenting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [mine, plans] = await Promise.all([subscriptionsApi.mine(), lockersApi.plans()]);
      setState({ kind: "ready", subs: mine.subscriptions, plans: plans.plans });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const subs = state.kind === "ready" ? state.subs : [];
  const active = useMemo(() => subs.filter((s) => s.status === "ACTIVE"), [subs]);
  const past = useMemo(() => subs.filter((s) => s.status !== "ACTIVE"), [subs]);
  const empty = active.filter((s) => !s.items.some((i) => i.slotId)).length;
  const soonest = active.reduce<number | null>((m, s) => (m === null ? s.daysLeft : Math.min(m, s.daysLeft)), null);

  const gate = authLoading ? "loading" : !user ? "signed-out" : state.kind;

  return (
    <div className="lockers" data-lockers-ready={gate}>
      <SiteNav />
      <main className="lockers-main" id="main">
        <header className="lockers-head">
          <div>
            <h1 className="type-title-1">My lockers</h1>
            <p className="type-body text-paper-11">The lockers you rent, what is in them and how long they are yours.</p>
          </div>
          {user && state.kind === "ready" && (
            <Button onClick={() => setRenting(true)} data-lockers-rent="">
              Rent a locker
            </Button>
          )}
        </header>

        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to see your lockers" action={{ label: "Log in", href: "/auth/login?next=/lockers" }} data-lockers-state="signed-out">
            The lockers you rent, and the time left on each, are here once you are signed in.
          </StateBlock>
        )}
        {(gate === "loading" || (state.kind === "loading" && user)) && <ListSkeleton thumb="none" />}
        {state.kind === "failed" && user && (
          <StateBlock variant={variantOf(state.error)} title="Your lockers did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} data-lockers-state="failed" />
        )}

        {state.kind === "ready" && user && (
          <>
            <section className="lockers-stats" aria-label="Your lockers in numbers">
              <div className="lockers-stat surface-raised" data-stat="rented">
                <span className="type-title-2 tnum">{active.length}</span>
                <span className="type-body-sm text-paper-11">{active.length === 1 ? "locker" : "lockers"} rented now</span>
              </div>
              <div className="lockers-stat surface-raised" data-stat="empty">
                <span className="type-title-2 tnum">{empty}</span>
                <span className="type-body-sm text-paper-11">empty, ready for a listing</span>
              </div>
              <div className="lockers-stat surface-raised" data-stat="soonest">
                <span className="type-title-2 tnum">{soonest === null ? "–" : soonest}</span>
                <span className="type-body-sm text-paper-11">{soonest === null ? "no rental running" : `${soonest === 1 ? "day" : "days"} until the first one ends`}</span>
              </div>
            </section>

            {active.length === 0 ? (
              <StateBlock variant="empty" title="No locker rented" action={{ label: "Rent a locker", onClick: () => setRenting(true) }} data-lockers-state="empty">
                Rent a locker once and keep using it: list one item after another in it without paying again until it runs out.
              </StateBlock>
            ) : (
              <ul className="lockers-list" data-lockers-count={active.length}>
                {active.map((s) => (
                  <Row key={s.id} sub={s} balance={balance} onRenew={setRenewing} onEnd={setEnding} onToggle={toggle} />
                ))}
              </ul>
            )}

            {past.length > 0 && (
              <section className="lockers-past" aria-labelledby="lockers-past-title">
                <h2 id="lockers-past-title" className="type-title-4">
                  Past rentals
                </h2>
                <ul className="lockers-list" data-lockers-past={past.length}>
                  {past.map((s) => (
                    <Row key={s.id} sub={s} balance={balance} onRenew={setRenewing} onEnd={setEnding} onToggle={toggle} />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <ConfirmDialog
          open={!!renewing}
          onClose={() => setRenewing(null)}
          title={`Renew locker ${renewing?.slotId ?? ""}?`}
          confirmLabel={`Pay ${formatPeso(Number(renewing?.plan.price ?? 0))}`}
          data-lockers-renew-dialog=""
          onConfirm={async () => {
            if (!renewing) return;
            const { subscription } = await subscriptionsApi.renew(renewing.id);
            showToast({ tone: "success", title: `Locker ${subscription.slotId} renewed`, detail: `Yours until ${formatDeadline(subscription.endsAt)}` });
            setRenewing(null);
            await load();
          }}
        >
          {renewing && (
            <>
              {formatPeso(Number(renewing.plan.price))} comes out of your wallet for {renewing.plan.durationDays} more days ({renewing.plan.name}). The listing in it
              keeps its place.
            </>
          )}
        </ConfirmDialog>

        <ConfirmDialog
          open={!!ending}
          onClose={() => setEnding(null)}
          title={`End locker ${ending?.slotId ?? ""} now?`}
          confirmLabel="End rental"
          tone="danger"
          data-lockers-end-dialog=""
          onConfirm={async () => {
            if (!ending) return;
            await subscriptionsApi.end(ending.id);
            showToast({ tone: "info", title: `Locker ${ending.slotId} ended` });
            setEnding(null);
            await load();
          }}
        >
          The locker goes back to UniThrift for someone else. The days left are not refunded.
        </ConfirmDialog>

        {state.kind === "ready" && (
          <FormDialog
            open={renting}
            onClose={() => setRenting(false)}
            title="Rent a locker"
            description="Pick how long. The price comes out of your wallet now; list items in it whenever you like."
            submitLabel="Rent it"
            data-lockers-rent-dialog=""
            onSubmit={async (form) => {
              const data = new FormData(form);
              const planId = String(data.get("plan") ?? "");
              if (!planId) throw new FormError({ plan: "Choose how long you want the locker." });
              const { subscription } = await subscriptionsApi.rent(planId, data.get("autoRenew") === "on");
              await refreshUser();
              showToast({ tone: "success", title: `Locker ${subscription.slotId} is yours`, detail: `Until ${formatDeadline(subscription.endsAt)}` });
              setRenting(false);
              await load();
            }}
          >
            {({ fieldErrors }) => (
              <>
              <RadioGroup
                legend="How long?"
                name="plan"
                variant="cards"
                required
                error={fieldErrors.plan}
                options={state.plans.map((p) => ({
                  value: p.id,
                  label: p.name,
                  meta: `${p.durationDays} days · ${formatPeso(Number(p.price))}`,
                  tag: p.highlight ? "Best value" : undefined,
                  hint: `${formatPeso(Number(p.price) / p.durationDays)} a day`,
                }))}
                data-lockers-plans=""
              />
              {/* Owner 2026-12-01: renews itself from the wallet each period unless unticked; off any time in My lockers. */}
              <Checkbox
                name="autoRenew"
                defaultChecked
                label="Renew automatically"
                hint="The same price comes out of your wallet at the end of each period while your balance covers it. Turn it off any time here."
                data-lockers-rent-autorenew=""
              />
              </>
            )}
          </FormDialog>
        )}
      </main>
    </div>
  );
}
