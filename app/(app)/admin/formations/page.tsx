import { Layers } from "lucide-react";
import type { Metadata } from "next";
import { FormationCard, FormationDialog } from "@/components/admin/formation-manager";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { requirePermission } from "@/lib/auth";
import { getFormations } from "@/lib/course";
import { rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Formations" };

export default async function FormationsPage() {
  await requirePermission("content.manage");
  const [formations, moduleResult] = await Promise.all([
    getFormations(true),
    (await createClient()).from("modules").select("formation_id"),
  ]);
  const modules = rows<{ formation_id: string }>(moduleResult);

  return (
    <>
      <PageHeader
        title="Formations"
        description="La première formation publiée est celle présentée sur le site public."
        actions={<FormationDialog />}
      />
      {formations.length === 0 ? (
        <EmptyState icon={Layers} title="Aucune formation">Créez votre première formation.</EmptyState>
      ) : (
        <ul className="space-y-4">
          {formations.map((f) => (
            <FormationCard key={f.id} formation={f} moduleCount={modules.filter((m) => m.formation_id === f.id).length} />
          ))}
        </ul>
      )}
    </>
  );
}
