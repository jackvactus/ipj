import { MediaLibrary, type MediaAsset } from "@/components/erp/media-library";
import { ErpHeader, Empty } from "@/components/erp/ui";
import { requireErp } from "@/lib/erp/context";
import { MEDIA_READ_CAPS } from "@/lib/erp/modules";
import { createClient } from "@/lib/supabase/server";

/** Médiathèque : fichiers de l'établissement, aperçus signés pour une heure. */
export async function MediathequeScreen() {
  const { est, can } = await requireErp(...MEDIA_READ_CAPS);
  const supabase = await createClient();
  const { data, error } = await supabase.from("media_assets")
    .select("id, name, folder, path, mime, kind, size, tags, description, favorite, created_at")
    .eq("establishment_id", est.id).order("created_at", { ascending: false }).limit(1000);

  const header = <ErpHeader eyebrow="Communication" title="Médiathèque" description="Photos, vidéos, sons et documents de l’établissement, rangés par dossier et prêts à partager." />;
  if (error) {
    return (
      <div className="space-y-5">
        {header}
        <Empty title="Médiathèque indisponible">La base n’est pas à jour : lancez <code className="rounded bg-muted px-1">npm run db:migrate</code> (migration 024), puis rechargez la page.</Empty>
      </div>
    );
  }

  const rows = (data ?? []) as Omit<MediaAsset, "url">[];
  const signed = rows.length ? (await supabase.storage.from("mediatheque").createSignedUrls(rows.map((r) => r.path), 3600)).data ?? [] : [];
  const urls = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const assets: MediaAsset[] = rows.map((r) => ({ ...r, tags: r.tags ?? [], url: urls.get(r.path) ?? null }));

  return (
    <div className="space-y-5">
      {header}
      <MediaLibrary assets={assets} establishmentId={est.id} canManage={can("media.manage")} />
    </div>
  );
}
