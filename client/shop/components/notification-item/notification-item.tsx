"use client";

// Reference: design/references/components/notification-item/
//
// One notification is a round icon for what happened, a bold title, one line of what it means, how long
// ago, and an unread mark (Notification cells, ref-01: unread is never colour alone: a dot, a bold title,
// a tint and, for a screen reader, the word "Unread"). The list has an "Unread (n)" head with "Mark all as
// read" and groups under "Today" / "Earlier" (Day 55 Notification List, ref-02). Opening a row marks it
// read and goes to what it is about. Bodies come from the API and never carry a pickup code.
// Styles in notification-item.css.

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowCounterClockwise,
  CheckCircle,
  ClipboardText,
  Coins,
  Hourglass,
  Package,
  Prohibit,
  Star,
  Tag,
  Wallet,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { notificationsApi, type ApiNotification, type ApiNotificationKind } from "@/lib/api-client";

import "./notification-item.css";

const GLYPH: Record<ApiNotificationKind, PhosphorIcon> = {
  ORDER_PLACED: Package,
  ORDER_SOLD: Tag,
  ORDER_COMPLETED: CheckCircle,
  REFUND_REQUESTED: ArrowCounterClockwise,
  REFUND_DECIDED: ArrowCounterClockwise,
  TOPUP_DECIDED: Coins,
  CASHOUT_DECIDED: Wallet,
  REVIEW_RECEIVED: Star,
  // Phase 5E E11.4: an admin's decision on the seller's listing (the reason is the body).
  LISTING_REVIEWED: ClipboardText,
  // 2026-11-11: every kind the API sends has a glyph from this set (E11.14 may give them their own, through theming/iconography).
  PAYMENT_DECIDED: Coins,
  CHAT_MESSAGE: Package,
  VERIFICATION_DECIDED: ClipboardText,
  // Session 19 (E11.15 / E11.19 / E11.22): the shop's own status glyphs, so a notification reads like the status pill beside it:
  // cancelled is the status-pill's Prohibit, a deadline is the hold Hourglass (components/icon/map.ts).
  ORDER_CANCELLED: Prohibit,
  PICKUP_REMINDER: Hourglass,
  RENTAL_ENDING: Hourglass,
  PENALTY_ISSUED: Coins,
  PENALTY_DECIDED: Coins,
  STOCK_REPORT_DECIDED: ClipboardText,
};

/** "just now", "5 min ago", "3 h ago", "2 d ago", then a date. */
export function ago(iso: string, now: Date = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" });
}

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

// ── One row ───────────────────────────────────────────────────────────────────

export interface NotificationItemProps {
  notification: ApiNotification;
  /** Called when the row is opened (the page marks it read, then the link goes). */
  onOpen?: (n: ApiNotification) => void;
  /** The small "Mark as read" button on an unread row. */
  onMarkRead?: (n: ApiNotification) => void;
  busy?: boolean;
  now?: Date;
  className?: string;
}

export function NotificationItem({ notification: n, onOpen, onMarkRead, busy, now, className = "" }: NotificationItemProps) {
  const unread = n.readAt === null;
  const inner = (
    <>
      <span className="notification-icon" aria-hidden>
        <Icon glyph={GLYPH[n.kind] ?? Package} size="md" weight={unread ? "fill" : "regular"} />
      </span>
      <span className="notification-text">
        <span className="notification-head">
          <strong className="type-body notification-title" data-notification-title="">
            {unread && <span className="sr-only">Unread: </span>}
            {n.title}
          </strong>
          <time className="type-body-sm text-paper-11 notification-ago" dateTime={n.createdAt} data-notification-ago="">
            {ago(n.createdAt, now)}
          </time>
        </span>
        <span className="type-body-sm text-paper-11 notification-body" data-notification-body="">
          {n.body}
        </span>
      </span>
      {unread && <span className="notification-dot" aria-hidden data-notification-dot="" />}
    </>
  );

  return (
    <article className={`notification-item ${className}`} data-notification={n.id} data-kind={n.kind} data-unread={unread ? "" : undefined}>
      {n.href ? (
        <Link href={n.href} className="notification-main" onClick={() => onOpen?.(n)} data-notification-open="">
          {inner}
        </Link>
      ) : (
        <button type="button" className="notification-main" onClick={() => onOpen?.(n)} data-notification-open="">
          {inner}
        </button>
      )}
      {unread && onMarkRead && (
        <button
          type="button"
          className="notification-mark type-body-sm"
          disabled={busy}
          onClick={() => onMarkRead(n)}
          data-notification-mark=""
          aria-label={`Mark as read: ${n.title}`}
        >
          Mark as read
        </button>
      )}
    </article>
  );
}

// ── The list ──────────────────────────────────────────────────────────────────

export interface NotificationListProps {
  notifications: ApiNotification[];
  unreadCount: number;
  onOpen?: (n: ApiNotification) => void;
  onMarkRead?: (n: ApiNotification) => void;
  onMarkAllRead?: () => void;
  markingAll?: boolean;
  now?: Date;
  className?: string;
}

export function NotificationList({
  notifications,
  unreadCount,
  onOpen,
  onMarkRead,
  onMarkAllRead,
  markingAll,
  now = new Date(),
  className = "",
}: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <div className={`notification-list ${className}`} data-notifications="empty">
        <StateBlock variant="empty" title="No notifications yet" reason="When an order is ready, a refund is decided or a top-up is approved, it shows up here." />
      </div>
    );
  }
  const today = dayKey(now);
  const unreadRows = notifications.filter((n) => n.readAt === null);
  const readToday = notifications.filter((n) => n.readAt !== null && dayKey(new Date(n.createdAt)) === today);
  const earlier = notifications.filter((n) => n.readAt !== null && dayKey(new Date(n.createdAt)) !== today);

  const group = (id: string, heading: ReactNode, rows: ApiNotification[], action?: ReactNode) =>
    rows.length > 0 && (
      <section className="notification-group" aria-labelledby={`ng-${id}`} data-notification-group={id}>
        <header className="notification-group-head">
          <h2 id={`ng-${id}`} className="type-title-3">
            {heading}
          </h2>
          {action}
        </header>
        <ul className="notification-rows">
          {rows.map((n) => (
            <li key={n.id}>
              <NotificationItem notification={n} onOpen={onOpen} onMarkRead={onMarkRead} now={now} />
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className={`notification-list ${className}`} data-notifications={unreadCount > 0 ? "unread" : "all-read"} data-unread-count={unreadCount}>
      {group(
        "unread",
        <>
          Unread{" "}
          <span className="tabular-nums" data-unread-count-label="">
            ({unreadCount})
          </span>
        </>,
        unreadRows,
        onMarkAllRead && (
          <Button type="button" variant="ghost" size="sm" loading={markingAll} onClick={onMarkAllRead} data-notification-mark-all="">
            Mark all as read
          </Button>
        ),
      )}
      {unreadCount === 0 && (
        <p className="type-body-sm text-paper-11" data-notifications-caught-up="">
          You are all caught up.
        </p>
      )}
      {group("today", "Today", readToday)}
      {group("earlier", "Earlier", earlier)}
    </div>
  );
}

export function NotificationListSkeleton() {
  return (
    <div className="notification-list" aria-busy="true" aria-label="Loading notifications" data-notifications="loading">
      <ul className="notification-rows">
        {[0, 1, 2].map((i) => (
          <li key={i} aria-hidden>
            <div className="notification-item notification-skeleton">
              <span className="notification-icon notification-shimmer" />
              <span className="notification-text">
                <span className="notification-shimmer" style={{ width: "55%", height: 16 }} />
                <span className="notification-shimmer" style={{ width: "85%", height: 14 }} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The signed-in person's notifications from GET /api/notifications; opening or marking writes the read state. */
export function LiveNotifications() {
  const [data, setData] = useState<{ notifications: ApiNotification[]; unreadCount: number }>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await notificationsApi.list({ limit: 50 }));
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const markOne = async (n: ApiNotification) => {
    try {
      await notificationsApi.markRead(n.id);
      setActionError("");
      await load();
    } catch (e) {
      setActionError(reasonOf(e) ?? "The request failed");
    }
  };
  const markAll = async () => {
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      setActionError("");
      await load();
    } catch (e) {
      setActionError(reasonOf(e) ?? "The request failed");
    } finally {
      setMarkingAll(false);
    }
  };

  if (error) {
    return (
      <StateBlock
        variant={variantOf(error)}
        title="Your notifications did not load"
        reason={reasonOf(error)}
        action={{
          label: "Try again",
          busy: retrying,
          onClick: () => {
            setRetrying(true);
            void load().finally(() => setRetrying(false));
          },
        }}
        data-notifications="failed"
      />
    );
  }
  if (!data) return <NotificationListSkeleton />;
  return (
    <>
      {actionError && (
        <p role="alert" className="type-body-sm notification-error" data-notification-error="">
          {actionError}. Nothing was changed.
        </p>
      )}
      <NotificationList
        notifications={data.notifications}
        unreadCount={data.unreadCount}
        onOpen={(n) => {
          if (n.readAt === null) void notificationsApi.markRead(n.id).catch(() => {});
        }}
        onMarkRead={markOne}
        onMarkAllRead={markAll}
        markingAll={markingAll}
      />
    </>
  );
}
