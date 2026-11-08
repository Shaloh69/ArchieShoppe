"use client";

// Reference: design/references/components/chat-thread/
//
// Listing chat (Phase 5E E7.2, docs/decisions/listing-chat.md), drawn with the template (CLAUDE.md §1 rule 2a):
// - ref-01 (Jetchat): one column of soft rounded bubbles, the other person's on the raised paper surface and mine filled like
//   the primary button (ink), consecutive messages from one sender stacked tight, a centred day divider, the composer pinned
//   at the bottom with its placeholder naming who it goes to and Send at the right, quiet until there is text.
// - ref-02 (Chatwoot): the list row (avatar, name, time at the right, a one-line preview, an unread count), mine right and
//   theirs left with the time small under the group.
// Text only; no avatars per bubble (two people, the header names the other); no read ticks.

import Link from "next/link";
import { forwardRef, useEffect, useMemo, useState } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { CountBadge } from "@/components/chip/chip";
import { Icon } from "@/components/icon/icon";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { ConfirmDialog, FormDialog, FormError } from "@/components/modal/modal";
import { formatPeso } from "@/components/price/price";
import { isOffline } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TextArea } from "@/components/text-field/text-field";
import type { ApiChatItem, ApiChatMessage, ApiChatThread } from "@/lib/api-client";

import "./chat-thread.css";

export const MAX_CHARS = 1000;

// ── time words ────────────────────────────────────────────────────────────────

const TZ = "Asia/Manila";
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });

/** "Today", "Yesterday", or "Mon 3 Nov" (Manila time, the campus's). */
export function dayWord(iso: string, now = new Date()): string {
  const k = dayKey(iso);
  if (k === dayKey(now.toISOString())) return "Today";
  if (k === dayKey(new Date(now.getTime() - 86_400_000).toISOString())) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-PH", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
}

/** "3:05 PM". */
export function timeWord(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-PH", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}

/** For a list row: the time today, else the day. */
export function whenWord(iso: string, now = new Date()): string {
  const d = dayWord(iso, now);
  return d === "Today" ? timeWord(iso) : d;
}

// ── the listing the conversation is about ─────────────────────────────────────

export function ChatListing({ item, role, className = "" }: { item: ApiChatItem; role: "BUYER" | "SELLER"; className?: string }) {
  return (
    <Link href={`/item/${item.id}`} className={`chat-listing ${className}`} data-chat-listing={item.id}>
      <span className="chat-listing-photo">
        <ItemPhoto src={item.imageUrl} title={item.title} ratio="thumb" loading="eager" />
      </span>
      <span className="chat-listing-text">
        <span className="type-caption text-paper-11">{role === "SELLER" ? "Your listing" : "About this listing"}</span>
        <span className="type-body font-semibold chat-ellipsis">{item.title}</span>
        <span className="chat-listing-meta">
          <span className="type-body-sm tnum">{formatPeso(Number(item.price))}</span>
          <StatusPill kind="item" status={item.status} size="sm" viewer={role === "SELLER" ? "seller" : "buyer"} />
        </span>
      </span>
      <Icon name="next" size="sm" className="text-paper-11" />
    </Link>
  );
}

// ── messages ──────────────────────────────────────────────────────────────────

type Group = { day?: string; mine: boolean; messages: ApiChatMessage[] };

/** Days, then runs of one sender within five minutes of each other. */
export function groupMessages(messages: ApiChatMessage[], meId: string, now = new Date()): Group[] {
  const out: Group[] = [];
  let lastDay = "";
  for (const m of messages) {
    const day = dayKey(m.createdAt);
    const prev = out[out.length - 1];
    const prevMsg = prev?.messages[prev.messages.length - 1];
    const mine = m.senderId === meId;
    const newDay = day !== lastDay;
    if (!newDay && prev && prev.mine === mine && prevMsg && new Date(m.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() < 5 * 60_000) {
      prev.messages.push(m);
    } else {
      out.push({ ...(newDay ? { day: dayWord(m.createdAt, now) } : {}), mine, messages: [m] });
    }
    lastDay = day;
  }
  return out;
}

export interface ChatMessagesProps {
  messages: ApiChatMessage[];
  meId: string;
  /** The other person's first name, for the empty line. */
  otherName: string;
  onReport?: (m: ApiChatMessage) => void;
  /** Messages being sent (shown faded, mine). */
  pending?: { key: string; body: string }[];
  now?: Date;
}

export function ChatMessages({ messages, meId, otherName, onReport, pending = [], now }: ChatMessagesProps) {
  const groups = useMemo(() => groupMessages(messages, meId, now), [messages, meId, now]);
  if (!messages.length && !pending.length) {
    return (
      <div className="chat-empty" data-chat-empty="">
        <Icon name="chat" size="lg" className="text-paper-11" />
        <p className="type-body font-semibold">Say hello</p>
        <p className="type-body-sm text-paper-11">Ask {otherName} about the item: its condition, its size, when it will be in the locker.</p>
      </div>
    );
  }
  return (
    <ol className="chat-messages" aria-label="Messages" data-chat-messages={messages.length}>
      {groups.map((g, gi) => (
        <li key={g.messages[0].id} className="chat-group-wrap">
          {g.day && (
            <p className="chat-day type-caption" data-chat-day={g.day}>
              <span>{g.day}</span>
            </p>
          )}
          <div className="chat-group" data-mine={g.mine ? "yes" : "no"}>
            {g.messages.map((m) => {
              const hidden = !!m.hiddenAt;
              const reported = !!m.reportedAt && m.reportedById === meId;
              return (
                <div key={m.id} className="chat-bubble-row" data-chat-message={m.id}>
                  <p className="chat-bubble type-body" data-hidden={hidden ? "yes" : "no"} data-mine={g.mine ? "yes" : "no"}>
                    {hidden ? "Removed by an admin" : m.body}
                  </p>
                  {!g.mine && !hidden && onReport && (
                    reported ? (
                      <span className="chat-reported type-caption" data-chat-reported="">
                        Reported
                      </span>
                    ) : (
                      <button type="button" className="chat-report" onClick={() => onReport(m)} aria-label="Report this message" data-chat-report={m.id}>
                        <Icon name="report" size="sm" />
                      </button>
                    )
                  )}
                </div>
              );
            })}
            <p className="chat-time type-caption tnum">
              {g.mine ? "You" : otherName} · {timeWord(g.messages[g.messages.length - 1].createdAt)}
            </p>
          </div>
          {gi === groups.length - 1 && pending.length > 0 && (
            <div className="chat-group" data-mine="yes">
              {pending.map((p) => (
                <div key={p.key} className="chat-bubble-row">
                  <p className="chat-bubble type-body" data-mine="yes" data-sending="yes">
                    {p.body}
                  </p>
                </div>
              ))}
              <p className="chat-time type-caption">Sending…</p>
            </div>
          )}
        </li>
      ))}
      {groups.length === 0 && pending.length > 0 && (
        <li className="chat-group-wrap">
          <div className="chat-group" data-mine="yes">
            {pending.map((p) => (
              <div key={p.key} className="chat-bubble-row">
                <p className="chat-bubble type-body" data-mine="yes" data-sending="yes">
                  {p.body}
                </p>
              </div>
            ))}
            <p className="chat-time type-caption">Sending…</p>
          </div>
        </li>
      )}
    </ol>
  );
}

// ── composer ──────────────────────────────────────────────────────────────────

export interface ChatComposerProps {
  /** Who it goes to, for the placeholder. */
  toName: string;
  /** Throws the API's refusal: 409 `code: LOOKS_LIKE_CODE` opens the warning; anything else is shown under the field. */
  onSend: (body: string, confirmCode: boolean) => Promise<void>;
  /** When set the composer is replaced by this line (blocked, muted). */
  closed?: React.ReactNode;
  /** The code warning's placement: a modal on the page, inline in the harness. */
  dialogPlacement?: "modal" | "inline";
}

export const ChatComposer = forwardRef<HTMLTextAreaElement, ChatComposerProps>(function ChatComposer({ toName, onSend, closed, dialogPlacement = "modal" }, ref) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  if (closed) {
    return (
      <div className="chat-composer chat-composer-closed type-body-sm" data-chat-composer="closed">
        {closed}
      </div>
    );
  }

  const body = text.trim();
  const over = text.length > MAX_CHARS;

  const send = async (confirmCode: boolean) => {
    if (!body || over || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSend(body, confirmCode);
      setText("");
      setWarning(null);
    } catch (e) {
      const x = e as { status?: number; code?: string; message?: string };
      if (x.code === "LOOKS_LIKE_CODE") setWarning(x.message ?? "This looks like a pickup or seller code.");
      else setError(isOffline(e) ? "You are offline. Nothing was sent." : (x.message ?? "The message was not sent"));
      if (confirmCode || x.code !== "LOOKS_LIKE_CODE") throw e;
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="chat-composer"
      data-chat-composer="open"
      onSubmit={(e) => {
        e.preventDefault();
        void send(false).catch(() => {});
      }}
    >
      <TextArea
        ref={ref}
        id="chat-text"
        label={`Message ${toName}`}
        labelHidden
        placeholder={`Message ${toName}`}
        rows={1}
        maxRows={5}
        value={text}
        error={over ? `Keep it under ${MAX_CHARS} characters (${text.length} now)` : error || undefined}
        disabled={busy}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void send(false).catch(() => {});
          }
        }}
        className="chat-composer-field"
        data-chat-input=""
      />
      <Button type="submit" disabled={!body || over} loading={busy} data-chat-send="">
        Send
      </Button>
      {(dialogPlacement === "modal" || warning !== null) && (
      <div className="chat-composer-dialog">
      <ConfirmDialog
        open={warning !== null}
        onClose={() => setWarning(null)}
        title="Send what looks like a code?"
        confirmLabel="Send anyway"
        cancelLabel="Don't send"
        tone="danger"
        onConfirm={() => send(true)}
        placement={dialogPlacement}
        data-chat-code-warning=""
      >
        <p>{warning}</p>
        <p className="text-paper-11">Pickup and seller codes are only ever shown in your orders and listings; nobody needs one in chat.</p>
      </ConfirmDialog>
      </div>
      )}
    </form>
  );
});

// ── report ────────────────────────────────────────────────────────────────────

export function ReportDialog({ message, onClose, onReport }: { message: ApiChatMessage | null; onClose: () => void; onReport: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (message) setReason("");
  }, [message]);
  return (
    <FormDialog
      open={!!message}
      onClose={onClose}
      title="Report this message"
      description="An admin reads it with the conversation around it and can remove it or mute the sender."
      submitLabel="Report"
      onSubmit={async () => {
        if (reason.trim().length < 3) throw new FormError({ reason: "Say what is wrong" });
        await onReport(reason.trim());
      }}
      data-chat-report-dialog=""
    >
      {({ fieldErrors, busy }) => (
        <>
          {message && <blockquote className="chat-quote type-body-sm">{message.body}</blockquote>}
          <TextArea
            id="chat-report-reason"
            name="reason"
            label="What is wrong?"
            rows={3}
            maxChars={300}
            value={reason}
            disabled={busy}
            error={fieldErrors.reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </>
      )}
    </FormDialog>
  );
}

// ── conversation list row ─────────────────────────────────────────────────────

export function ChatRow({ thread, selected, href, meId, now }: { thread: ApiChatThread; selected?: boolean; href: string; meId: string; now?: Date }) {
  const last = thread.lastMessage;
  const unread = thread.unread ?? 0;
  const preview = !last ? "No messages yet" : last.hiddenAt ? "Removed by an admin" : `${last.senderId === meId ? "You: " : ""}${last.body}`;
  return (
    <Link
      href={href}
      className="chat-row"
      data-chat-row={thread.id}
      data-unread={unread > 0 ? "yes" : "no"}
      aria-current={selected ? "page" : undefined}
      scroll={false}
    >
      <Avatar name={thread.other.fullName} src={thread.other.avatarUrl} size="md" />
      <span className="chat-row-text">
        <span className="chat-row-top">
          <span className="type-body font-semibold chat-ellipsis">{thread.other.fullName}</span>
          {last && <span className="type-caption text-paper-11 tnum chat-row-when">{whenWord(last.createdAt, now)}</span>}
        </span>
        <span className="type-caption text-paper-11 chat-ellipsis">
          {thread.role === "SELLER" ? "Your listing: " : ""}
          {thread.item.title}
        </span>
        <span className="chat-row-bottom">
          <span className={`type-body-sm chat-ellipsis ${unread ? "font-semibold" : "text-paper-11"}`} data-chat-preview="">
            {preview}
          </span>
          {unread > 0 && <CountBadge count={unread} tone="tag" srLabel={`${unread} unread`} data-chat-unread={String(unread)} />}
        </span>
      </span>
    </Link>
  );
}
