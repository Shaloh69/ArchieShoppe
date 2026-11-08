"use client";

// Reference: design/references/pages/admin-stock/
//
// NEW /stock (Phase 5E E5.4), from the template (CLAUDE.md §1 rule 2a): the openings/penalties pages' structure (head,
// SegmentedControl filter, raised rows with a plate at the left: here the shortfall), the locker openings listed under each report
// (who, when, recorded or not, a link to its clip in /openings), and the resolve FormDialog with a template RadioGroup to choose
// whom to charge (the STOCK_SHORTFALL penalty: the missing units at the buyer's price + the shortfall fee) or nobody.
// docs/decisions/locker-stock.md.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { RadioGroup } from "@/components/choice/choice";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea } from "@/components/text-field/text-field";
import { stockApi, type StockReport } from "@/lib/api-client";
import { ROLE_WORD } from "@/components/openings-admin/openings-admin";

import "../subscriptions-admin/subscriptions-admin.css";
import "./stock-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: StockReport[] };

const STATUS = [
  { value: "OPEN", label: "To resolve" },
  { value: "RESOLVED", label: "Resolved" },
];

function Row({ r, onResolve }: { r: StockReport; onResolve: (r: StockReport) => void }) {
  return (
    <li className="subs-row stock-row" data-report={r.id} data-status={r.status}>
      <div className="subs-plate stock-plate" aria-hidden>
        <span className="subs-plate-label">Missing</span>
        <span className="subs-plate-no tnum">{r.shortfall}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            {r.item?.title ?? "A listing"} · locker {r.item?.slotId ?? "—"}
            {r.item && <span className="subs-muted"> by {r.item.seller.fullName}</span>}
          </p>
          <span className="stock-state" data-tone={r.status === "OPEN" ? "caution" : "neutral"}>
            {r.status === "OPEN" ? "To resolve" : "Resolved"}
          </span>
        </div>
        <p className="subs-muted" data-report-count="">
          The seller counted {r.counted} where {r.expected} were expected ({formatWhen(r.createdAt)}){r.note ? `: “${r.note}”` : ""}
        </p>
        <div className="stock-openings" data-report-openings={r.openings.length}>
          <p className="stock-openings-title">Locker openings before that count</p>
          {r.openings.length === 0 ? (
            <p className="subs-muted">Nobody opened the locker since the previous count.</p>
          ) : (
            <ul>
              {r.openings.map((o) => (
                <li key={o.id} data-report-opening={o.role}>
                  <span className="tnum">{formatWhen(o.unlockedAt)}</span> · {ROLE_WORD[o.role] ?? o.role}
                  {o.user ? ` · ${o.user.fullName}` : ""}
                  {o.recordingStatus === "DONE" ? (
                    <a className="subs-user stock-clip" href={`/openings?review=all&slotId=${r.item?.slotId ?? ""}`}>
                      watch the clip
                    </a>
                  ) : (
                    <span className="subs-muted"> · not recorded</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        {r.status === "OPEN" ? (
          <div className="subs-actions">
            <Button size="sm" onClick={() => onResolve(r)} data-report-resolve="">
              Resolve
            </Button>
          </div>
        ) : (
          <p className="subs-muted" data-report-resolved="">
            Resolved {r.resolvedAt ? formatWhen(r.resolvedAt) : ""}
            {r.resolveNote ? `: “${r.resolveNote}”` : ""}
            {r.penaltyId ? " · a shortfall penalty was issued" : ""}
          </p>
        )}
      </div>
    </li>
  );
}

export function StockAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") ?? "OPEN";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [resolving, setResolving] = useState<StockReport | null>(null);

  const load = useCallback(async () => {
    try {
      setState({ kind: "ready", rows: (await stockApi.reports(status)).reports });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const rows = state.kind === "ready" ? state.rows : [];
  const chargeable = resolving?.openings.filter((o) => o.userId && o.user) ?? [];

  return (
    <article className="subs" data-stock={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Stock reports</h1>
        <p className="subs-muted">
          When a seller counts fewer units than the shop expected, the locker openings since their last count are listed here with their
          recordings. Resolve each one, and charge whoever took more than they paid for.
        </p>
      </header>

      <div className="subs-filters">
        <SegmentedControl legend="Status" legendHidden name="stock-status" value={status} onChange={(v) => router.replace(v === "OPEN" ? "/stock" : `/stock?status=${v}`)} options={STATUS} data-stock-filter="" />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the reports" className="subs-list">
          {[0, 1].map((i) => (
            <Bone key={i} shape="block" w="100%" h="10rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The stock reports did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "OPEN" ? "No shortfall to resolve" : "Nothing resolved yet"}>
            Reports appear when a seller counts fewer units in a locker than the shop expected.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-stock-count={rows.length}>
            {rows.map((r) => (
              <Row key={r.id} r={r} onResolve={setResolving} />
            ))}
          </ul>
        ))}

      <FormDialog
        open={!!resolving}
        onClose={() => setResolving(null)}
        title={`Resolve: ${resolving?.shortfall ?? ""} missing`}
        description={resolving?.item ? `${resolving.item.title}, ${formatPeso(Number(resolving.item.price))} each.` : undefined}
        submitLabel="Resolve"
        data-report-resolve-dialog=""
        onSubmit={async (form) => {
          if (!resolving) return;
          const data = new FormData(form);
          const note = String(data.get("note") ?? "").trim();
          const charge = String(data.get("charge") ?? "none");
          if (note.length < 3) throw new FormError({ note: "Say what the recordings showed." });
          try {
            await stockApi.resolve(resolving.id, note, charge === "none" ? undefined : charge);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setResolving(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            <TextArea label="What the recordings showed" name="note" rows={3} maxChars={500} disabled={busy} error={fieldErrors.note} data-report-note="" />
            <RadioGroup
              legend="Charge someone?"
              name="charge"
              defaultValue="none"
              options={[
                { value: "none", label: "Nobody", meta: "Resolve without a penalty" },
                ...chargeable.map((o) => ({
                  value: o.id,
                  label: o.user!.fullName,
                  meta: `${ROLE_WORD[o.role] ?? o.role}, ${formatWhen(o.unlockedAt)}: the missing units + the shortfall fee`,
                })),
              ]}
              data-report-charge=""
            />
          </>
        )}
      </FormDialog>
    </article>
  );
}
