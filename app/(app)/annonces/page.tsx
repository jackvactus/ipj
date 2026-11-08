import { Megaphone, Pin } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Annonces" };

type Row = { id: string; title: string; body: string; pinned: boolean; starts_at: string | null; ends_at: string | null; created_at: string };

export default async function AnnouncementsPage() {
  await requireUser();
  const data = rows<Row>(
    await (await createClient())
      .from("announcements")
      .select("id, title, body, pinned, starts_at, ends_at, created_at")
      .eq("is_published", true)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
  );
  const now = Date.now();
  const announcements = data.filter((a) => (!a.starts_at || new Date(a.starts_at).getTime() <= now) && (!a.ends_at || new Date(a.ends_at).getTime() > now));

  return (
    <div className="max-w-3xl">
      <PageHeader title="Annonces" description="Les informations de l'équipe de la formation." />
      {announcements.length === 0 ? (
        <EmptyState icon={Megaphone} title="Aucune annonce pour le moment" />
      ) : (
        <ul className="space-y-3">
          {announcements.map((a, index) => (
            <li key={a.id} className="stagger surface p-5" style={{ "--i": index } as React.CSSProperties}>
              <p className="flex items-center gap-2 text-lg font-bold">{a.pinned && <Pin aria-label="Épinglée" className="h-4 w-4 text-highlight" />} {a.title}</p>
              <p className="mt-2 whitespace-pre-wrap">{a.body}</p>
              <p className="mt-2 text-sm text-muted-foreground">{formatDate(a.starts_at ?? a.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
