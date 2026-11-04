"use client";

// Reference: design/references/components/notification-item/
//
// Harness for the shop's notifications. Rows: unread, read, long body, no link, every kind. List: grouped
// (Unread / Today / Earlier), all caught up, empty, loading, failed. Live: ?live=feed reads the signed-in
// person's real notifications (GET /api/notifications) and writes the read state.

import { useEffect, useState, type ReactNode } from "react";

import {
  LiveNotifications,
  NotificationItem,
  NotificationList,
  NotificationListSkeleton,
} from "@/components/notification-item/notification-item";
import { StateBlock } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import type { ApiNotification, ApiNotificationKind } from "@/lib/api-client";

const NOW = new Date("2026-11-05T10:00:00.000Z");

const make = (id: string, kind: ApiNotificationKind, title: string, body: string, createdAt: string, read: boolean, href: string | null = "/orders/frame"): ApiNotification => ({
  id,
  kind,
  title,
  body,
  href,
  createdAt,
  readAt: read ? createdAt : null,
});

const PLACED = make("n1", "ORDER_PLACED", "Your order is ready to pick up", "Calculator is held in its locker. Open the order for your pickup code.", "2026-11-05T09:40:00.000Z", false);
const SOLD = make("n2", "ORDER_SOLD", "Your item sold", "Denim jacket was bought and is waiting in its locker for pickup.", "2026-11-05T07:00:00.000Z", false);
const REFUND = make("n3", "REFUND_DECIDED", "Your refund was approved", "₱150.00 was returned to your wallet.", "2026-11-05T03:10:00.000Z", true);
const TOPUP = make("n4", "TOPUP_DECIDED", "Top-up approved", "₱200.00 was added to your wallet.", "2026-11-03T04:00:00.000Z", true, "/wallet");
const CASHOUT = make("n5", "CASHOUT_DECIDED", "Your cashout was sent", "₱500.00 was sent to your account.", "2026-10-20T04:00:00.000Z", true, "/wallet");
const REVIEW = make("n6", "REVIEW_RECEIVED", "You have a new review", "5 out of 5: Smooth pickup, item exactly as described.", "2026-10-18T04:00:00.000Z", true, "/profile");
const DONE = make("n7", "ORDER_COMPLETED", "Your order is complete", "Calculator was handed over. You can now review the seller.", "2026-10-16T04:00:00.000Z", true);
const REQ = make("n8", "REFUND_REQUESTED", "A buyer asked for a refund", "An admin will review it. Nothing changes in your wallet until it is decided.", "2026-10-15T04:00:00.000Z", true);
const LONG = make(
  "n9",
  "REVIEW_RECEIVED",
  "You have a new review with a rather long title that has to wrap on a phone",
  "5 out of 5: Bought this for my statistics class and it has worked perfectly all semester, the seller left it in the locker exactly on time and the keys are crisp.",
  "2026-11-05T09:55:00.000Z",
  false,
  null,
);

const ALL = [PLACED, SOLD, REFUND, TOPUP, CASHOUT, REVIEW];

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveCell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-notification-cell="out">Nobody is signed in.</p>;
  return <div data-live-notification-cell="in">{children}</div>;
}

export default function NotificationItemHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  const noop = () => {};

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Notifications</h1>
        <p className="type-body text-paper-11">What happened to an order, a refund, a top-up or a cashout, and whether you have seen it.</p>
      </header>

      {live === undefined ? null : live === "feed" ? (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="sr-only">Live: the real API</h2>
          <LiveCell>
            <div data-live-feed="">
              <LiveNotifications />
            </div>
          </LiveCell>
        </section>
      ) : (
        <div className="grid gap-sp-8">
          <section aria-labelledby="rows">
            <h2 id="rows" className="type-title-2 mb-sp-4">Rows</h2>
            <div className="grid gap-sp-6 md:grid-cols-2">
              <Frame id="unread" label="unread, with Mark as read"><NotificationItem notification={PLACED} now={NOW} onMarkRead={noop} /></Frame>
              <Frame id="read" label="read"><NotificationItem notification={REFUND} now={NOW} /></Frame>
              <Frame id="long" label="a long title and body, no link"><NotificationItem notification={LONG} now={NOW} onMarkRead={noop} /></Frame>
              <Frame id="busy" label="marking in progress"><NotificationItem notification={SOLD} now={NOW} onMarkRead={noop} busy /></Frame>
              {[TOPUP, CASHOUT, REVIEW, DONE, REQ].map((n) => (
                <Frame key={n.id} id={`kind-${n.kind.toLowerCase()}`} label={`read, ${n.kind}`}>
                  <NotificationItem notification={n} now={NOW} />
                </Frame>
              ))}
            </div>
          </section>
          <section aria-labelledby="lists">
            <h2 id="lists" className="type-title-2 mb-sp-4">Lists</h2>
            <div className="grid gap-sp-8">
              <Frame id="list" label="two unread, today and earlier">
                <NotificationList notifications={ALL} unreadCount={2} now={NOW} onMarkRead={noop} onMarkAllRead={noop} />
              </Frame>
              <Frame id="list-caught-up" label="all read">
                <NotificationList notifications={[REFUND, TOPUP]} unreadCount={0} now={NOW} onMarkAllRead={noop} />
              </Frame>
              <Frame id="list-empty" label="none yet"><NotificationList notifications={[]} unreadCount={0} /></Frame>
              <Frame id="list-loading" label="loading"><NotificationListSkeleton /></Frame>
              <Frame id="list-failed" label="failed">
                <StateBlock variant="error" title="Your notifications did not load" reason="Server error" action={{ label: "Try again", onClick: noop }} data-notifications="failed" />
              </Frame>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
