import type { Metadata } from "next";
import { ResourceCreate, ResourceDetail } from "@/components/erp/resource-views";
import { resourceFor } from "@/lib/erp/resources";
import { SPECIAL_PAGES } from "@/components/erp/special";

type Props = { params: Promise<{ module: string; resource: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { module, resource, id } = await params;
  const r = resourceFor(module, resource);
  return { title: id === "nouveau" ? `Nouveau : ${r?.singular ?? "élément"}` : r?.title ?? "Fiche" };
}

export default async function RecordPage({ params, searchParams }: Props) {
  const { module, resource, id } = await params;
  const sp = await searchParams;
  const special = SPECIAL_PAGES[`${module}/${resource}/${id}`] ?? SPECIAL_PAGES[`${module}/${resource}/:id`];
  if (special) return special({ id, searchParams: sp });
  if (id === "nouveau" || id === "nouvelle") return <ResourceCreate moduleCode={module} slug={resource} />;
  return <ResourceDetail moduleCode={module} slug={resource} id={id} edit={sp.modifier === "1"} />;
}
