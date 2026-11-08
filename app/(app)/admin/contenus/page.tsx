import type { Metadata } from "next";
import { ContentTree, ModuleDialog } from "@/components/admin/content-tree";
import { FormationSwitcher } from "@/components/app/formation-switcher";
import { PageHeader } from "@/components/app/page-header";
import { requirePermission } from "@/lib/auth";
import { getFormations, getOutline } from "@/lib/course";

export const metadata: Metadata = { title: "Modules et leçons" };

export default async function ContentPage(props: { searchParams: Promise<{ formation?: string }> }) {
  const { formation: slug } = await props.searchParams;
  await requirePermission("content.manage");
  const [formations, outline] = await Promise.all([getFormations(true), getOutline(true, slug)]);
  return (
    <>
      <PageHeader
        title="Modules et leçons"
        description={outline ? `${outline.title} : organisez les modules, les chapitres et les leçons.` : undefined}
        actions={outline ? <ModuleDialog formationId={outline.id} /> : undefined}
      />
      {outline ? (
        <>
          <FormationSwitcher formations={formations} current={outline.slug} path="/admin/contenus" />
          <ContentTree modules={outline.modules} formationId={outline.id} />
        </>
      ) : (
        <p>Aucune formation. Créez-en une dans la page Formations.</p>
      )}
    </>
  );
}
