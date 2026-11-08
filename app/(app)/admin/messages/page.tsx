import { Download, Mail, Search } from "lucide-react";
import type { Metadata } from "next";
import { ContactCard, type ContactMessage } from "@/components/admin/contact-card";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Messages de contact" };

export default async function MessagesPage(props: { searchParams: Promise<{ q?: string; statut?: string }> }) {
  const searchParams = await props.searchParams;
  const profile = await requirePermission("messages.manage");
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const status = searchParams.statut === "traites" || searchParams.statut === "a-traiter" ? searchParams.statut : undefined;

  let query = (await createClient()).from("contact_messages").select("*").order("handled").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("handled", status === "traites");
  if (q) {
    const term = q.replace(/[%,()*\\]/g, " ");
    query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,subject.ilike.%${term}%,message.ilike.%${term}%`);
  }
  const { data } = await query;
  const messages = (data ?? []) as ContactMessage[];

  return (
    <>
      <PageHeader
        title="Messages de contact"
        description="Les messages reçus par le formulaire du site."
        actions={profile.role === "admin" ? (
          <Button asChild variant="outline"><a href="/api/admin/export?type=messages"><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter</a></Button>
        ) : undefined}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Rechercher un nom, un sujet ou un mot" aria-label="Rechercher" className="pl-9" />
        </div>
        <select name="statut" defaultValue={status ?? ""} aria-label="Filtrer par statut" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Tous les messages</option>
          <option value="a-traiter">À traiter</option>
          <option value="traites">Traités</option>
        </select>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>
      {messages.length === 0 ? (
        <EmptyState icon={Mail} title={q || status ? "Aucun message ne correspond" : "Aucun message reçu"} />
      ) : (
        <ul className="space-y-3">{messages.map((m) => <ContactCard key={m.id} message={m} />)}</ul>
      )}
    </>
  );
}
