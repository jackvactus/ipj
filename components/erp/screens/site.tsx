import Link from "next/link";
import { ExternalLink, Globe } from "lucide-react";
import type { AdminOnlineCourse } from "@/components/erp/online-courses-manager";
import type { AdminSitePhoto } from "@/components/erp/site-photos-manager";
import { SiteManager, type ContactMessage, type SiteChange } from "@/components/erp/site-manager";
import { Empty, ErpHeader } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { requireErp } from "@/lib/erp/context";
import { contentOf, getSiteSettings } from "@/lib/settings";
import { canEditSite } from "@/lib/site-access";
import { createClient } from "@/lib/supabase/server";

/**
 * Gestion du site public depuis le tableau de bord : identité, page d'accueil,
 * bandeau, médiathèque et messages. Réservé à l'administrateur de la plateforme,
 * seul autorisé par la base à modifier les réglages du site (RLS can_edit_site).
 */
export async function SiteScreen({ tab }: { tab?: string }) {
  await requireErp();
  if (!(await canEditSite())) {
    return (
      <>
        <ErpHeader eyebrow="Administration · Site public" title="Site public" />
        <Empty title="Réservé à l’administrateur de la plateforme">Le site vitrine de l’IPJ est administré depuis la plateforme par son administrateur : demandez-lui l’accès.</Empty>
      </>
    );
  }
  const supabase = await createClient();
  const now = new Date().toISOString();
  const [settings, { data: messages }, { count: announcements }, { data: changes }, { data: media }, { data: photos }, { data: courses }] = await Promise.all([
    getSiteSettings(),
    supabase.from("contact_messages").select("id, name, email, subject, message, handled, created_at").order("created_at", { ascending: false }).limit(60),
    supabase.from("announcements").select("id", { count: "exact", head: true }).eq("is_published", true).or(`ends_at.is.null,ends_at.gt.${now}`),
    supabase.from("audit_logs").select("id, action, created_at, details, actor:actor_id(full_name)").in("entity", ["site_settings", "site_photos", "online_courses"]).order("created_at", { ascending: false }).limit(10),
    supabase.storage.from("site-branding").list("site", { limit: 500, sortBy: { column: "created_at", order: "desc" } }),
    // Migration 026 : en son absence, les onglets Photos et Cours restent simplement vides.
    supabase.from("site_photos").select("id, slot, path, alt, caption, sort, active").order("slot").order("sort"),
    supabase.from("online_courses").select("id, slug, code, title, url, summary, level, audience, lessons, modules, topics, published, sort").order("sort").order("title"),
  ]);
  const files = (media ?? []).filter((f) => f.id && f.name !== ".emptyFolderPlaceholder");

  return (
    <>
      <ErpHeader eyebrow="Administration · Site vitrine de l’IPJ" title="Site public"
        description="Logo, page d’accueil, photos de l’Institut, cours en ligne, bandeau, médias et messages du site, sans toucher au code. Chaque publication est inscrite au journal d’audit."
        actions={<>
          <Button variant="outline" size="sm" asChild><Link href="/mentions-legales" target="_blank"><Globe className="h-4 w-4" /> Mentions légales</Link></Button>
          <Button size="sm" asChild><Link href="/" target="_blank"><ExternalLink className="h-4 w-4" /> Voir le site</Link></Button>
        </>} />
      <SiteManager
        initialTab={tab}
        settings={settings}
        content={contentOf(settings)}
        messages={(messages ?? []) as ContactMessage[]}
        announcements={announcements ?? 0}
        changes={((changes ?? []) as unknown as { id: number; action: string; created_at: string; details: Record<string, unknown> | null; actor: { full_name: string } | null }[])
          .map((c): SiteChange => ({ id: c.id, at: c.created_at, by: c.actor?.full_name ?? "—", title: String(c.details?.title ?? c.action) }))}
        media={files.map((f) => ({ name: f.name, size: Number((f.metadata as { size?: number } | null)?.size ?? 0), type: String((f.metadata as { mimetype?: string } | null)?.mimetype ?? ""), at: f.created_at ?? null }))}
        photos={(photos ?? []) as AdminSitePhoto[]}
        courses={(courses ?? []) as AdminOnlineCourse[]}
      />
    </>
  );
}
