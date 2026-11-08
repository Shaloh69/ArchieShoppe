"use client";

// Phase 5E E7.2: live delivery for listing chat (docs/decisions/listing-chat.md). /ws/chat?token= pushes CHAT_MESSAGE,
// CHAT_READ and CHAT_HIDDEN to both parties of a thread; it accepts no commands. The socket is only for speed: every screen
// still reads the REST endpoints on load, so a missed event is never a lost message.

import { useEffect, useRef, useState } from "react";

import { getAccessToken, type ApiChatMessage } from "@/lib/api-client";

export type ChatEvent =
  | { type: "CHAT_MESSAGE"; threadId: string; message: ApiChatMessage }
  | { type: "CHAT_READ"; threadId: string; readerId: string; at: string }
  | { type: "CHAT_HIDDEN"; threadId: string; messageId: string };

function wsBase(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}`;
}

/** Connects while `enabled` (signed in), reconnects after a drop, and hands every chat event to `onEvent`. */
export function useChatWs(enabled: boolean, onEvent: (e: ChatEvent) => void) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let ws: WebSocket | null = null;
    let retry: number | undefined;
    let stopped = false;

    const connect = () => {
      const token = getAccessToken();
      if (stopped) return;
      if (!token) {
        retry = window.setTimeout(connect, 2000);
        return;
      }
      ws = new WebSocket(`${wsBase()}/ws/chat?token=${encodeURIComponent(token)}`);
      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        if (!stopped) retry = window.setTimeout(connect, 5000);
      };
      ws.onerror = () => ws?.close();
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data as string) as ChatEvent;
          if (typeof msg?.type === "string" && msg.type.startsWith("CHAT_")) handler.current(msg);
        } catch {
          // not JSON: ignore
        }
      };
    };
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      ws?.close();
    };
  }, [enabled]);

  return connected;
}
