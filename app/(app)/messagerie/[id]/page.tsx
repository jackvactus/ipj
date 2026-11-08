import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserAvatar } from "@/components/app/user-avatar";
import { Conversation, type ThreadMessage } from "@/components/messaging/conversation";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/errors";
import { ROLE_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export const metadata: Metadata = { title: "Conversation" };

type Thread = { other: { id: string; name: string; role: Role }; can_reply: boolean; messages: ThreadMessage[] };

export default async function ConversationPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  if (!isUuid(id)) notFound();
  await requireUser();
  const { data, error } = await (await createClient()).rpc("message_thread", { p_other: id });
  if (error || !data) notFound();
  const thread = data as Thread;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/messagerie" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Toutes les conversations
      </Link>
      <div className="mb-4 flex items-center gap-3">
        <UserAvatar name={thread.other.name} url={null} className="h-12 w-12" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold">{thread.other.name}</h1>
          <p className="text-sm text-muted-foreground">{ROLE_LABELS[thread.other.role]}</p>
        </div>
      </div>
      <Conversation recipientId={thread.other.id} messages={thread.messages} canReply={thread.can_reply} />
    </div>
  );
}
