import { ChatClient } from "@/components/features/chat-client";
import { SiteShell } from "@/components/layout/site-shell";

export default function ChatPage() {
  return (
    <SiteShell>
      <ChatClient />
    </SiteShell>
  );
}