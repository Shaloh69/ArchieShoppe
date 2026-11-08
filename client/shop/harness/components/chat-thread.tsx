"use client";

// Reference: design/references/components/chat-thread/
//
// Harness for listing chat: a conversation (the listing at the top, a day divider, runs from each side, a message an admin
// removed, one I reported, one sending), an empty conversation, the composer (empty, typed, too long, refused, the code
// warning, closed for a block or a mute) and the conversation list rows (read, unread, selected, my own listing, a removed
// last message, no messages). Dates sit around the visual suite's frozen clock (2026-11-06 12:00 Manila).

import { useEffect, type ReactNode } from "react";

import { ChatComposer, ChatListing, ChatMessages, ChatRow } from "@/components/chat-thread/chat-thread";
import type { ApiChatItem, ApiChatMessage, ApiChatThread } from "@/lib/api-client";

const ME = "u-me";
const IVY = "u-ivy";
const NOW = new Date("2026-11-06T04:00:00.000Z");

const LAMP: ApiChatItem = { id: "frame-lamp", title: "Desk Lamp with Clamp", price: "750", imageUrl: null, status: "ACTIVE", sellerId: IVY };
const CALC: ApiChatItem = { id: "frame-calc", title: "Casio fx-991ES Plus Scientific Calculator", price: "480", imageUrl: null, status: "PENDING", sellerId: ME };

let n = 0;
const msg = (senderId: string, body: string, at: string, extra: Partial<ApiChatMessage> = {}): ApiChatMessage => ({
  id: `m${++n}`,
  threadId: "t1",
  senderId,
  body,
  createdAt: at,
  reportedAt: null,
  reportedById: null,
  hiddenAt: null,
  ...extra,
});

const CONVERSATION: ApiChatMessage[] = [
  msg(ME, "Hi! Is the desk lamp still available?", "2026-11-05T09:12:00.000Z"),
  msg(ME, "Does the clamp fit a 3 cm desk edge?", "2026-11-05T09:13:00.000Z"),
  msg(IVY, "Hello! Yes, still available. The clamp opens to about 5 cm, so it fits.", "2026-11-05T10:40:00.000Z"),
  msg(IVY, "", "2026-11-05T10:41:00.000Z", { hiddenAt: "2026-11-05T12:00:00.000Z" }),
  msg(IVY, "It is in the locker now, you can buy it and pick it up any time.", "2026-11-06T02:05:00.000Z"),
  msg(IVY, "Message me on another app, it is cheaper there.", "2026-11-06T02:06:00.000Z", { reportedAt: "2026-11-06T02:30:00.000Z", reportedById: ME }),
  msg(ME, "Great, thank you. Buying it tonight.", "2026-11-06T03:20:00.000Z"),
];

const person = (id: string, fullName: string) => ({ id, fullName, avatarUrl: null });
const thread = (over: Partial<ApiChatThread>): ApiChatThread => ({
  id: "t1",
  itemId: LAMP.id,
  buyerId: ME,
  sellerId: IVY,
  lastMessageAt: "2026-11-06T03:20:00.000Z",
  createdAt: "2026-11-05T09:12:00.000Z",
  item: LAMP,
  other: person(IVY, "Ivy Tan"),
  role: "BUYER",
  lastMessage: CONVERSATION[6],
  unread: 0,
  ...over,
});

const ROWS: { id: string; label: string; t: ApiChatThread; selected?: boolean }[] = [
  { id: "row-read", label: "Read, my last message", t: thread({ id: "t-read" }), selected: true },
  {
    id: "row-unread",
    label: "Unread (3), as the seller",
    t: thread({ id: "t-unread", item: CALC, role: "SELLER", other: person("u-ben", "Benedict Uy"), lastMessage: msg("u-ben", "Is the solar panel still working? I need it for Monday's exam.", "2026-11-06T03:50:00.000Z"), unread: 3 }),
  },
  { id: "row-yesterday", label: "Yesterday, a removed last message", t: thread({ id: "t-removed", other: person("u-joy", "Joy Dela Cruz"), lastMessage: msg("u-joy", "", "2026-11-05T08:00:00.000Z", { hiddenAt: "2026-11-05T09:00:00.000Z" }) }) },
  { id: "row-new", label: "No messages yet", t: thread({ id: "t-new", other: person("u-al", "Al Santos"), lastMessage: null }) },
];

const never = () => new Promise<void>(() => {});
const refuse = (status: number, message: string, code?: string) => () => Promise.reject(Object.assign(new Error(message), { status, ...(code ? { code } : {}) }));
const CODE_WARNING = "This looks like a pickup or seller code. Anyone with the code can open the locker. Send it only if you are sure.";

function Frame({ id, label, children, wide }: { id: string; label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`flex flex-col gap-sp-3 ${wide ? "md:col-span-2" : ""}`} data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

/** A composer that types its text and presses Send once, so its state is drawn without a click from the capture. */
function Typed({ id, label, text, press, onSend }: { id: string; label: string; text: string; press?: boolean; onSend: (b: string, c: boolean) => Promise<void> }) {
  useEffect(() => {
    const area = document.querySelector<HTMLTextAreaElement>(`[data-frame="${id}"] textarea`);
    if (area) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(area, text);
      area.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (press) setTimeout(() => document.querySelector<HTMLButtonElement>(`[data-frame="${id}"] [data-chat-send]`)?.click(), 50);
  }, [id, text, press]);
  return (
    <Frame id={id} label={label}>
      <div className="surface-raised overflow-hidden rounded-card">
        <ChatComposer toName="Ivy" onSend={onSend} dialogPlacement="inline" />
      </div>
    </Frame>
  );
}

const box = "surface-raised flex flex-col gap-sp-4 rounded-card p-sp-4";

export default function ChatThreadHarness() {
  return (
    <div data-harness-ready="" className="grid gap-sp-6 md:grid-cols-2">
      <Frame id="conversation" label="A conversation: the listing, a day divider, runs from each side, removed, reported" wide>
        <div className={box}>
          <ChatListing item={LAMP} role="BUYER" />
          <ChatMessages messages={CONVERSATION} meId={ME} otherName="Ivy" onReport={() => {}} now={NOW} />
        </div>
      </Frame>
      <Frame id="sending" label="Sending">
        <div className={box}>
          <ChatMessages messages={CONVERSATION.slice(6)} meId={ME} otherName="Ivy" pending={[{ key: "p1", body: "See you at the lockers at 5." }]} now={NOW} />
        </div>
      </Frame>
      <Frame id="empty" label="No messages yet (as the seller)">
        <div className={box}>
          <ChatListing item={CALC} role="SELLER" />
          <ChatMessages messages={[]} meId={ME} otherName="Benedict" now={NOW} />
        </div>
      </Frame>

      <Typed id="composer-empty" label="Composer, empty (Send off)" text="" onSend={never} />
      <Typed id="composer-typed" label="Composer, typed" text={"Can I pick it up after 5 pm?\nI have class until then."} onSend={never} />
      <Typed id="composer-long" label="Composer, too long" text={"I have a few questions about the lamp. ".repeat(27)} onSend={never} />
      <Typed id="composer-sending" label="Composer, sending" text="On my way to the lockers." press onSend={never} />
      <Typed id="composer-refused" label="Composer, refused by the API (429)" text="Hello?" press onSend={refuse(429, "You are sending messages too fast. Wait a minute and try again.")} />
      <Typed id="composer-code" label="Composer, the code warning" text="My code is K7Q4MX" press onSend={refuse(409, CODE_WARNING, "LOOKS_LIKE_CODE")} />
      <Frame id="closed-blocked" label="Closed: I blocked them">
        <div className="surface-raised overflow-hidden rounded-card">
          <ChatComposer toName="Ivy" onSend={never} closed={<p data-chat-blocked="me">You blocked Ivy Tan. Neither of you can send messages here.</p>} />
        </div>
      </Frame>
      <Frame id="closed-muted" label="Closed: muted by an admin">
        <div className="surface-raised overflow-hidden rounded-card">
          <ChatComposer toName="Ivy" onSend={never} closed={<p data-chat-muted="">An admin paused your messages until Nov 7, 2026, 12:00 PM.</p>} />
        </div>
      </Frame>

      <Frame id="rows" label="Conversation rows: read (selected), unread as the seller, removed, no messages" wide>
        <ul className="surface-raised grid max-w-[24rem] gap-[2px] rounded-card p-sp-2">
          {ROWS.map((r) => (
            <li key={r.id} data-frame-row={r.id}>
              <ChatRow thread={r.t} meId={ME} selected={r.selected} href="#" now={NOW} />
            </li>
          ))}
        </ul>
      </Frame>
    </div>
  );
}
