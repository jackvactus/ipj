import type { Metadata } from "next";
import { ResourceDialog, ResourceRow } from "@/components/admin/resource-manager";
import { PageHeader } from "@/components/app/page-header";
import { requirePermission } from "@/lib/auth";
import { getOutline, moduleLessons } from "@/lib/course";
import { rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { Resource } from "@/lib/types";

export const metadata: Metadata = { title: "Gestion des ressources" };

export default async function ResourcesAdminPage() {
  await requirePermission("resources.manage");
  const [result, outline] = await Promise.all([
    (await createClient()).from("resources")
      .select("*")
      .order("is_official_support", { ascending: false })
      .order("created_at", { ascending: false }),
    getOutline(true),
  ]);
  const resources = rows<Resource>(result);
  const targets = {
    modules: (outline?.modules ?? []).map((m) => ({ id: m.id, title: m.title })),
    lessons: (outline?.modules ?? []).flatMap((m) => moduleLessons(m).map((l) => ({ id: l.id, title: l.title, module_id: m.id }))),
  };
  const moduleTitles = new Map(targets.modules.map((m) => [m.id, m.title]));

  return (
    <>
      <PageHeader
        title="Gestion des ressources"
        description="Les fichiers sont conservés dans un stockage privé, accessible aux seuls comptes connectés."
        actions={<ResourceDialog targets={targets} />}
      />
      <ul className="surface divide-y">
        {resources.map((r) => (
          <ResourceRow key={r.id} resource={r} targets={targets} moduleTitle={r.module_id ? moduleTitles.get(r.module_id) : undefined} />
        ))}
        {resources.length === 0 && (
          <li className="p-8 text-center text-muted-foreground">
            Aucune ressource. Commencez par déposer le support PDF, en cochant « Support officiel ».
          </li>
        )}
      </ul>
    </>
  );
}
