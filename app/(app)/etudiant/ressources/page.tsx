import { BookOpen, Download, ExternalLink, Eye, FileText, Image as ImageIcon, Library, Link2, Video, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/app/page-header";
import { PageBanner } from "@/components/student/page-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { formatFileSize } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Resource, ResourceKind } from "@/lib/types";

export const metadata: Metadata = { title: "Ressources" };

const KIND_ICONS: Record<ResourceKind, LucideIcon> = {
  pdf: FileText, document: FileText, image: ImageIcon, video: Video, link: Link2, other: FileText,
};

type Row = Resource & { modules: { title: string } | null };

export default async function ResourcesPage() {
  await requireUser();
  const supabase = await createClient();
  const resources = rows<Row>(
    await supabase
      .from("resources")
      .select("*, modules (title)")
      .eq("is_published", true)
      .order("is_official_support", { ascending: false })
      .order("position")
      .order("created_at", { ascending: false }),
  );

  // Liens temporaires : le stockage reste privé.
  const paths = resources.filter((r) => r.storage_path && r.kind !== "pdf").map((r) => r.storage_path as string);
  const { data: signed } = paths.length
    ? await supabase.storage.from("resources").createSignedUrls(paths, 3600)
    : { data: [] };
  const urls = new Map((signed ?? []).map((s) => [s.path as string, s.signedUrl]));

  return (
    <>
      <PageBanner
        eyebrow="Apprendre"
        title="Ressources"
        description="Le support de cours et les documents utiles à votre formation."
        photo="bibliotheque"
        position="50% 6%"
      />
      {resources.length === 0 ? (
        <EmptyState icon={Library} title="Aucune ressource pour le moment" />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {resources.map((r, index) => {
            const Icon = KIND_ICONS[r.kind] ?? FileText;
            const url = urls.get(r.storage_path ?? "");
            return (
              <li key={r.id} className="stagger lift-card flex flex-col p-5" style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Icon aria-hidden className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="font-bold">{r.title}</p>
                    <p className="mt-1 flex flex-wrap gap-1.5">
                      {r.is_official_support && <Badge>Support officiel</Badge>}
                      {r.audience === "staff" && <Badge variant="secondary">Équipe pédagogique</Badge>}
                      {r.modules?.title && <Badge variant="outline">{r.modules.title}</Badge>}
                    </p>
                  </div>
                </div>
                {r.description && <p className="mt-3 text-muted-foreground">{r.description}</p>}
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <span className="text-sm text-muted-foreground">{formatFileSize(r.file_size)}</span>
                  {r.kind === "pdf" && r.storage_path ? (
                    <Button asChild><Link href={`/etudiant/ressources/${r.id}`}><BookOpen aria-hidden className="mr-2 h-4 w-4" /> Lire</Link></Button>
                  ) : r.external_url ? (
                    <Button asChild variant="outline">
                      <a href={r.external_url} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden className="mr-2 h-4 w-4" /> Ouvrir</a>
                    </Button>
                  ) : (
                    url && (
                      <Button asChild variant="outline">
                        {r.allow_download ? (
                          <a href={url}><Download aria-hidden className="mr-2 h-4 w-4" /> Télécharger</a>
                        ) : (
                          <a href={url} target="_blank" rel="noopener noreferrer"><Eye aria-hidden className="mr-2 h-4 w-4" /> Consulter</a>
                        )}
                      </Button>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
