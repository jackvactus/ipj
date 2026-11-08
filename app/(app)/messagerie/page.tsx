import { MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { UserAvatar } from "@/components/app/user-avatar";
import { Broadcast, NewConversation, type Contact } from "@/components/messaging/composer";
import { requireUser } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { formatRelative, ROLE_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messagerie" };

type Thread = { other_id: string; name: string; role: Role; last_body: string; last_at: string; mine: boolean; unread: number };

export default async function MessagingPage() {
  const profile = await requireUser();
  const supabase = await createClient();
  const threads = unwrap(await supabase.rpc("message_threads")) as Thread[];
  const contacts = unwrap(await supabase.rpc("message_contacts")) as Contact[];

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Messagerie"
        description={profile.role === "student" ? "Échangez avec votre enseignant et l'administration." : "Échangez avec les étudiants et l'équipe."}
        actions={
          <div className="flex flex-wrap gap-2">
            {profile.role === "admin" && <Broadcast />}
            <NewConversation contacts={contacts} />
          </div>
        }
      />
      {threads.length === 0 ? (
        <EmptyState icon={MessagesSquare} title="Aucune conversation">Lancez la première en choisissant un destinataire.</EmptyState>
      ) : (
        <ul className="surface divide-y">
          {threads.map((thread) => (
            <li key={thread.other_id}>
              <Link prefetch={false} href={`/messagerie/${thread.other_id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-accent/40">
                <UserAvatar name={thread.name} url={null} className="h-11 w-11" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={cn("truncate", thread.unread > 0 ? "font-extrabold" : "font-bold")}>{thread.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(thread.last_at)}</span>
                  </span>
                  <span className="block text-xs text-muted-foreground">{ROLE_LABELS[thread.role]}</span>
                  <span className={cn("block truncate text-sm", thread.unread > 0 ? "font-bold" : "text-muted-foreground")}>{thread.mine ? "Vous : " : ""}{thread.last_body}</span>
                </span>
                {thread.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-highlight px-1.5 text-xs font-bold text-highlight-foreground">{thread.unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
