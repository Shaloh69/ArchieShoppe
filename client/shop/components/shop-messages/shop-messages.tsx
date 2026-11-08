"use client";

// Reference: design/references/pages/shop-messages/ (NEW, Phase 5E E7.2), built from the gated template (CLAUDE.md §1 rule 2a)
// and components/chat-thread (ref-02's two panes: the conversations beside the open one on a wide screen, one at a time on a
// phone). The page head, state blocks and skeleton are the My lockers / My listings page's own.
//
// Messages: every conversation about a listing, as the buyer who asked or the seller who answers. Opening one reads it (the API
// marks it read); new messages arrive live over /ws/chat and the list re-reads on each one.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { ChatComposer, ChatListing, ChatMessages, ChatRow, ReportDialog } from "@/components/chat-thread/chat-thread";
import { formatDeadline } from "@/components/code-display/code-display";
import { Icon } from "@/components/icon/icon";
import { ConfirmDialog } from "@/components/modal/modal";
import { CHAT_UNREAD_CHANGED, SiteNav } from "@/components/nav/nav";
import { ListSkeleton, TextSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { showToast } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { useChatWs, type ChatEvent } from "@/hooks/use-chat-ws";
import { chatApi, type ApiChatConversation, type ApiChatMessage, type ApiChatThread } from "@/lib/api-client";

import "./shop-messages.css";

type ListState = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; threads: ApiChatThread[] };
type ConvState = { kind: "none" } | { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; conv: ApiChatConversation };


const firstName = (full: string) => full.trim().split(/\s+/)[0] || full;

export function ShopMessages({ now }: { now?: Date } = {}) {
  const { user, loading: authLoading } = useAuth();
  const params = useSearchParams();
  const openId = params.get("thread");

  const [list, setList] = useState<ListState>({ kind: "loading" });
  const [conv, setConv] = useState<ConvState>({ kind: "none" });
  const [pending, setPending] = useState<{ key: string; body: string }[]>([]);
  const [reporting, setReporting] = useState<ApiChatMessage | null>(null);
  const [blocking, setBlocking] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  const loadList = useCallback(async () => {
    try {
      const { threads } = await chatApi.threads();
      setList({ kind: "ready", threads });
    } catch (error) {
      setList({ kind: "failed", error });
    }
  }, []);

  const loadConv = useCallback(async (id: string, quiet = false) => {
    if (!quiet) setConv({ kind: "loading" });
    try {
      const data = await chatApi.messages(id);
      setConv({ kind: "ready", conv: data });
      // Reading marks it read: the row's count and the nav's follow.
      setList((l) => (l.kind === "ready" ? { ...l, threads: l.threads.map((t) => (t.id === id ? { ...t, unread: 0 } : t)) } : l));
      window.dispatchEvent(new Event(CHAT_UNREAD_CHANGED));
    } catch (error) {
      if (!quiet) setConv({ kind: "failed", error });
    }
  }, []);

  useEffect(() => {
    if (user) void loadList();
  }, [user, loadList]);

  useEffect(() => {
    if (!user) return;
    if (openId) void loadConv(openId);
    else setConv({ kind: "none" });
    setPending([]);
  }, [user, openId, loadConv]);

  // Keep the newest message in view: on a new message, and whenever the conversation's height changes while the reader is at the
  // bottom (fonts arriving, a wrapped line), so it stays pinned there. Scrolling up unpins it.
  const pinned = useRef(true);
  const count = conv.kind === "ready" ? conv.conv.messages.length + pending.length : 0;
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    pinned.current = true;
    el.scrollTop = el.scrollHeight;
  }, [count]);
  const ready_ = conv.kind === "ready";
  useEffect(() => {
    const el = scroller.current;
    if (!el || !ready_) return;
    const onScroll = () => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
    };
    const ro = new ResizeObserver(() => {
      if (pinned.current) el.scrollTop = el.scrollHeight;
    });
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, [ready_]);

  const live = useChatWs(!!user, (e: ChatEvent) => {
    if (e.type === "CHAT_MESSAGE" && e.threadId === openId) {
      setConv((c) => {
        if (c.kind !== "ready" || c.conv.messages.some((m) => m.id === e.message.id)) return c;
        return { kind: "ready", conv: { ...c.conv, messages: [...c.conv.messages, e.message] } };
      });
      // Mark it read on the server too (the open thread is being looked at).
      if (e.message.senderId !== user?.id) void loadConv(e.threadId, true);
    }
    if (e.type === "CHAT_HIDDEN" && e.threadId === openId) void loadConv(e.threadId, true);
    if (e.type === "CHAT_MESSAGE" || e.type === "CHAT_HIDDEN") {
      void loadList();
      window.dispatchEvent(new Event(CHAT_UNREAD_CHANGED));
    }
  });

  const send = async (body: string, confirmCode: boolean) => {
    if (conv.kind !== "ready") return;
    const key = `${Date.now()}`;
    setPending((p) => [...p, { key, body }]);
    try {
      const { message } = await chatApi.send(conv.conv.thread.id, body, confirmCode);
      setConv((c) =>
        c.kind === "ready" && !c.conv.messages.some((m) => m.id === message.id)
          ? { kind: "ready", conv: { ...c.conv, messages: [...c.conv.messages, message] } }
          : c,
      );
      void loadList();
    } finally {
      setPending((p) => p.filter((x) => x.key !== key));
    }
  };

  const gate = authLoading ? "loading" : !user ? "signed-out" : list.kind;
  const threads = list.kind === "ready" ? list.threads : [];
  const unreadTotal = threads.reduce((n, t) => n + (t.unread ?? 0), 0);
  const ready = conv.kind === "ready" ? conv.conv : null;
  const other = ready?.thread.other;
  const mutedUntil = (user as { chatMutedUntil?: string | null } | null)?.chatMutedUntil;

  const closed = !ready
    ? undefined
    : ready.blockedByMe
      ? (
          <>
            <p data-chat-blocked="me">You blocked {other!.fullName}. Neither of you can send messages here.</p>
            <Button
              size="sm"
              variant="secondary"
              data-chat-unblock=""
              onClick={async () => {
                await chatApi.unblock(other!.id);
                showToast({ tone: "success", title: `${other!.fullName} is unblocked` });
                void loadConv(ready.thread.id, true);
              }}
            >
              Unblock
            </Button>
          </>
        )
      : ready.blockedMe
        ? <p data-chat-blocked="them">You cannot message this person.</p>
        : mutedUntil && new Date(mutedUntil) > new Date()
          ? <p data-chat-muted="">An admin paused your messages until {formatDeadline(mutedUntil)}.</p>
          : ready.thread.item.status === "REMOVED"
            ? <p>This listing was taken down; the conversation is kept for your records.</p>
            : undefined;

  return (
    <div className="messages" data-messages-ready={gate} data-chat-live={live ? "yes" : "no"} data-open={openId ? "thread" : "list"}>
      <SiteNav />
      <main className="messages-main" id="main">
        <header className="messages-head">
          <div>
            <h1 className="type-title-1">Messages</h1>
            <p className="type-body text-paper-11">Ask a seller about an item, or answer the buyers asking about yours.</p>
          </div>
          {user && list.kind === "ready" && threads.length > 0 && (
            <p className="type-body-sm text-paper-11 tnum" data-messages-summary="">
              {threads.length} {threads.length === 1 ? "conversation" : "conversations"}
              {unreadTotal > 0 ? ` · ${unreadTotal} unread` : ""}
            </p>
          )}
        </header>

        {gate === "loading" && (
          <div className="messages-panes surface-raised">
            <div className="messages-list">
              <ListSkeleton rows={4} thumb="circle" />
            </div>
            <div className="messages-thread messages-thread-blank" />
          </div>
        )}

        {gate === "signed-out" && (
          <StateBlock
            variant="empty"
            title="Log in to see your messages"
            action={{ label: "Log in", href: "/auth/login?next=/messages" }}
            data-messages-state="signed-out"
          >
            Your conversations with buyers and sellers are kept with your account.
          </StateBlock>
        )}

        {gate === "failed" && list.kind === "failed" && (
          <StateBlock
            variant={variantOf(list.error)}
            title="Your messages could not be loaded"
            reason={reasonOf(list.error)}
            action={{ label: "Try again", onClick: () => void loadList() }}
            data-messages-state="failed"
          >
            Nothing was lost; try again.
          </StateBlock>
        )}

        {gate === "ready" && threads.length === 0 && !openId && (
          <StateBlock
            variant="empty"
            title="No conversations yet"
            action={{ label: "Browse the shop", href: "/browse" }}
            data-messages-state="empty"
          >
            Open an item and press Message seller to ask about it. Buyers asking about your listings show up here too.
          </StateBlock>
        )}

        {gate === "ready" && (threads.length > 0 || openId) && (
          <div className="messages-panes surface-raised">
            <nav className="messages-list" aria-label="Conversations" data-messages-list={threads.length}>
              <ul>
                {threads.map((t) => (
                  <li key={t.id}>
                    <ChatRow thread={t} meId={user!.id} selected={t.id === openId} href={`/messages?thread=${t.id}`} now={now} />
                  </li>
                ))}
              </ul>
            </nav>

            <section className="messages-thread" aria-label={other ? `Conversation with ${other.fullName}` : "Conversation"} data-messages-thread={conv.kind}>
              {conv.kind === "none" && (
                <div className="messages-thread-blank" data-messages-pick="">
                  <Icon name="chat" size="lg" className="text-paper-11" />
                  <p className="type-body text-paper-11">Choose a conversation to read it.</p>
                </div>
              )}
              {conv.kind === "loading" && (
                <div className="messages-thread-pad">
                  <TextSkeleton lines={4} />
                </div>
              )}
              {conv.kind === "failed" && (
                <div className="messages-thread-pad">
                  <StateBlock
                    variant={variantOf(conv.error)}
                    title="This conversation could not be opened"
                    reason={reasonOf(conv.error)}
                    action={{ label: "Back to messages", href: "/messages" }}
                    data-messages-state="thread-failed"
                  >
                    It may not be yours, or it no longer exists.
                  </StateBlock>
                </div>
              )}
              {ready && other && (
                <>
                  <header className="messages-thread-head">
                    <Link href="/messages" className="messages-back" aria-label="Back to all conversations" data-messages-back="" scroll={false}>
                      <Icon name="back" size="md" />
                    </Link>
                    <Avatar name={other.fullName} src={other.avatarUrl} size="md" />
                    <div className="messages-thread-who">
                      <h2 className="type-body font-semibold" data-messages-with={other.fullName}>
                        {other.fullName}
                      </h2>
                      <p className="type-caption text-paper-11">{ready.thread.role === "BUYER" ? "Seller" : "Asking about your listing"}</p>
                    </div>
                    {!ready.blockedByMe && (
                      <Button size="sm" variant="ghost" onClick={() => setBlocking(true)} data-chat-block="">
                        Block
                      </Button>
                    )}
                  </header>
                  <div className="messages-thread-listing">
                    <ChatListing item={ready.thread.item} role={ready.thread.role} />
                  </div>
                  <div className="messages-scroll" ref={scroller}>
                    <ChatMessages
                      messages={ready.messages}
                      meId={user!.id}
                      otherName={firstName(other.fullName)}
                      pending={pending}
                      onReport={setReporting}
                      now={now}
                    />
                  </div>
                  <ChatComposer ref={composer} toName={firstName(other.fullName)} onSend={send} closed={closed} />
                </>
              )}
            </section>
          </div>
        )}
      </main>

      <ReportDialog
        message={reporting}
        onClose={() => setReporting(null)}
        onReport={async (reason) => {
          if (!reporting || !ready) return;
          await chatApi.report(reporting.id, reason);
          setReporting(null);
          showToast({ tone: "success", title: "Reported. An admin will look at it." });
          void loadConv(ready.thread.id, true);
        }}
      />
      <ConfirmDialog
        open={blocking}
        onClose={() => setBlocking(false)}
        title={other ? `Block ${other.fullName}?` : "Block?"}
        confirmLabel="Block"
        tone="danger"
        onConfirm={async () => {
          if (!ready || !other) return;
          await chatApi.block(other.id);
          setBlocking(false);
          showToast({ tone: "success", title: `${other.fullName} is blocked` });
          void loadConv(ready.thread.id, true);
          void loadList();
        }}
        data-chat-block-dialog=""
      >
        <p>Neither of you will be able to send messages, here or about any other listing. You can unblock them later.</p>
      </ConfirmDialog>
    </div>
  );
}
