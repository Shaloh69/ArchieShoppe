"use client";

// Reference: design/references/pages/admin-chat-moderation/
//
// NEW /chat-moderation (Phase 5E E7.3): admin's shell around the template-built chat reports page.

import { Suspense } from "react";

import { ChatModeration } from "@/components/chat-moderation/chat-moderation";

export default function AdminChatModerationRoute() {
  return (
    <Suspense>
      <ChatModeration />
    </Suspense>
  );
}
