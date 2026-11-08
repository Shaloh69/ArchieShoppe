"use client";

// Reference: design/references/pages/admin-chat-moderation/
//
// NEW /chat-moderation (Phase 5E E7.3), from the template (CLAUDE.md §1 rule 2a): the stock/openings pages' structure (head,
// SegmentedControl filter, raised rows with a plate at the left, actions under the text), the conversation around a report in the
// same quiet inset the stock page uses for openings, ConfirmDialog for hiding, FormDialog with a RadioGroup for a mute.
// docs/decisions/listing-chat.md: hide removes the body for everyone (live), dismiss closes the report, mute stops a user sending.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { RadioGroup } from "@/components/choice/choice";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { ConfirmDialog, FormDialog, modalErrorMessage } from "@/components/modal/modal";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { SegmentedControl } from "@/components/tabs/tabs";
import { chatAdminApi, type ChatAdminThread, type ChatReport } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "../stock-admin/stock-admin.css";
import "./chat-moderation.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: ChatReport[] };

const STATUS = [
  { value: "open", label: "To review" },
  { value: "done", label: "Done" },
];

const MUTE = [
  { value: "24", label: "1 day", meta: "Until this time tomorrow" },
  { value: "72", label: "3 days" },
  { value: "168", label: "1 week" },
  { value: "720", label: "30 days", meta: "The longest the API allows" },
];

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

export const mutedNow = (until: string | null | undefined, now = Date.now()) => !!until && new Date(until).getTime() > now;

function Conversation({ threadId, focus }: { threadId: string; focus: string }) {
  const [t, setT] = useState<ChatAdminThread | null | "failed">(null);
  useEffect(() => {
    chatAdminApi.thread(threadId).then(
      (r) => setT(r.thread),
      () => setT("failed"),
    );
  }, [threadId]);
  if (t === null) return <p className="subs-muted">Loading the conversation…</p>;
  if (t === "failed") return <p className="subs-muted">The conversation did not load.</p>;
  const who = (id: string) => (id === t.buyerId ? `${t.buyer.fullName} (buyer)` : `${t.seller.fullName} (seller)`);
  return (
    <ol className="chatmod-thread" data-chatmod-thread={t.messages.length}>
      {t.messages.map((m) => (
        <li key={m.id} data-focus={m.id === focus ? "yes" : "no"} data-hidden={m.hiddenAt ? "yes" : "no"}>
          <span className="chatmod-thread-who">
            {who(m.senderId)} · <span className="tnum">{formatWhen(m.createdAt)}</span>
            {m.hiddenAt ? " · removed" : ""}
          </span>
          <span className="chatmod-thread-body">{m.body}</span>
        </li>
      ))}
    </ol>
  );
}

function Row({ r, onHide, onDismiss, onMute, onUnmute }: { r: ChatReport; onHide: (r: ChatReport) => void; onDismiss: (r: ChatReport) => void; onMute: (r: ChatReport) => void; onUnmute: (r: ChatReport) => void }) {
  const [open, setOpen] = useState(false);
  const done = !!(r.hiddenAt || r.reportDismissedAt);
  const muted = mutedNow(r.sender.chatMutedUntil);
  return (
    <li className="subs-row chatmod-row" data-report={r.id} data-status={done ? "done" : "open"}>
      <div className="subs-plate chatmod-plate" aria-hidden>
        <span className="subs-plate-label">From</span>
        <span className="subs-plate-no">{initials(r.sender.fullName)}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            {r.sender.fullName}
            <span className="subs-muted"> {r.sender.email}</span>
          </p>
          <span className="stock-state" data-tone={done ? "neutral" : "caution"} data-chatmod-state="">
            {r.hiddenAt ? "Removed" : r.reportDismissedAt ? "Dismissed" : "To review"}
          </span>
        </div>
        <blockquote className="chatmod-quote" data-chatmod-body="">
          {r.body}
        </blockquote>
        <p className="subs-muted" data-chatmod-reason="">
          Reported {formatWhen(r.reportedAt)} by {r.reportedBy?.fullName ?? "a user who has left"}: “{r.reportReason ?? "no reason"}” · about “{r.thread.item.title}”
        </p>
        {muted && (
          <p className="subs-muted chatmod-muted" data-chatmod-muted="">
            {r.sender.fullName} cannot send messages until {formatWhen(r.sender.chatMutedUntil!)}.
          </p>
        )}
        <div className="subs-actions">
          {!done && (
            <>
              <Button size="sm" variant="danger" onClick={() => onHide(r)} data-chatmod-hide="">
                Remove message
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onDismiss(r)} data-chatmod-dismiss="">
                Dismiss report
              </Button>
            </>
          )}
          {muted ? (
            <Button size="sm" variant="ghost" onClick={() => onUnmute(r)} data-chatmod-unmute="">
              Unmute {r.sender.fullName.split(/\s+/)[0]}
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => onMute(r)} data-chatmod-mute="">
              Mute {r.sender.fullName.split(/\s+/)[0]}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-chatmod-show="">
            {open ? "Hide the conversation" : "Show the conversation"}
          </Button>
        </div>
        {open && (
          <div className="stock-openings chatmod-inset">
            <p className="stock-openings-title">The conversation (admins only; the reported message is marked)</p>
            <Conversation threadId={r.threadId} focus={r.id} />
          </div>
        )}
      </div>
    </li>
  );
}

export function ChatModeration() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") === "done" ? "done" : "open";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [hiding, setHiding] = useState<ChatReport | null>(null);
  const [dismissing, setDismissing] = useState<ChatReport | null>(null);
  const [muting, setMuting] = useState<ChatReport | null>(null);
  const [unmuting, setUnmuting] = useState<ChatReport | null>(null);

  const load = useCallback(async () => {
    try {
      setState({ kind: "ready", rows: (await chatAdminApi.reports(status)).reports });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const rows = state.kind === "ready" ? state.rows : [];
  const act = (fn: () => Promise<unknown>, close: () => void) => async () => {
    try {
      await fn();
    } catch (e) {
      throw new Error(modalErrorMessage(e));
    }
    close();
    await load();
  };

  return (
    <article className="subs" data-chatmod={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Chat reports</h1>
        <p className="subs-muted">
          Messages that buyers and sellers reported in a listing&apos;s chat. Read the conversation around each one, then remove the
          message or dismiss the report. Mute someone who keeps breaking the rules: they can still read, not send.
        </p>
      </header>

      <div className="subs-filters">
        <SegmentedControl
          legend="Status"
          legendHidden
          name="chatmod-status"
          value={status}
          onChange={(v) => router.replace(v === "open" ? "/chat-moderation" : `/chat-moderation?status=${v}`)}
          options={STATUS}
          data-chatmod-filter=""
        />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the reports" className="subs-list">
          {[0, 1].map((i) => (
            <Bone key={i} shape="block" w="100%" h="9rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The chat reports did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "open" ? "No reports to review" : "Nothing reviewed yet"}>
            A message shows up here when the person who received it reports it.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-chatmod-count={rows.length}>
            {rows.map((r) => (
              <Row key={r.id} r={r} onHide={setHiding} onDismiss={setDismissing} onMute={setMuting} onUnmute={setUnmuting} />
            ))}
          </ul>
        ))}

      <ConfirmDialog
        open={!!hiding}
        onClose={() => setHiding(null)}
        title="Remove this message?"
        confirmLabel="Remove"
        tone="danger"
        onConfirm={act(() => chatAdminApi.hide(hiding!.id), () => setHiding(null))}
        data-chatmod-hide-dialog=""
      >
        <p>Both people in the conversation will see “Removed by an admin” instead of it, straight away. This cannot be undone.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={!!dismissing}
        onClose={() => setDismissing(null)}
        title="Dismiss this report?"
        confirmLabel="Dismiss"
        onConfirm={act(() => chatAdminApi.dismiss(dismissing!.id), () => setDismissing(null))}
        data-chatmod-dismiss-dialog=""
      >
        <p>The message stays as it is and the report moves to Done.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={!!unmuting}
        onClose={() => setUnmuting(null)}
        title={`Unmute ${unmuting?.sender.fullName ?? ""}?`}
        confirmLabel="Unmute"
        onConfirm={act(() => chatAdminApi.unmute(unmuting!.sender.id), () => setUnmuting(null))}
        data-chatmod-unmute-dialog=""
      >
        <p>They can send messages again at once.</p>
      </ConfirmDialog>
      <FormDialog
        open={!!muting}
        onClose={() => setMuting(null)}
        title={`Mute ${muting?.sender.fullName ?? ""}`}
        description="They keep reading their conversations but cannot send anything until the mute ends."
        submitLabel="Mute"
        data-chatmod-mute-dialog=""
        onSubmit={async (form) => {
          if (!muting) return;
          const hours = Number(new FormData(form).get("hours") ?? 24);
          await act(() => chatAdminApi.mute(muting.sender.id, hours), () => setMuting(null))();
        }}
      >
        {() => <RadioGroup legend="For how long?" name="hours" defaultValue="24" options={MUTE} data-chatmod-hours="" />}
      </FormDialog>
    </article>
  );
}
