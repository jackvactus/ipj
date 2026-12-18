import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceCreate, ResourceDetail, ResourceList, UUID } from "@/components/erp/resource-views";
import { MODULES } from "@/lib/erp/modules";
import { resourceFor } from "@/lib/erp/resources";
import { SPECIAL_PAGES } from "@/components/erp/special";

type Props = { params: Promise<{ module: string; resource: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { module, resource } = await params;
  const m = MODULES.find((x) => x.code === module);
  const p = m?.pages.find((x) => x.slug === resource);
  return { title: p?.label ?? resourceFor(module, resource)?.title ?? m?.label ?? "GNOSIS" };
}

/**
 * /erp/{module}/{écran} : écran dédié s'il existe, sinon liste générique.
 * Pour la liste principale d'un module (/erp/{module}), « nouveau » et un identifiant ouvrent création et fiche.
 */
export default async function ResourcePage({ params, searchParams }: Props) {
  const { module, resource } = await params;
  const sp = await searchParams;
  const special = SPECIAL_PAGES[`${module}/${resource}`] ?? (UUID.test(resource) ? SPECIAL_PAGES[`${module}/:id`] : undefined);
  if (special) return special({ id: resource, searchParams: sp });
  if (resourceFor(module, resource)) return <ResourceList moduleCode={module} slug={resource} params={sp} />;
  if (resourceFor(module, "")) {
    if (resource === "nouveau" || resource === "nouvelle") return <ResourceCreate moduleCode={module} slug="" />;
    if (UUID.test(resource)) return <ResourceDetail moduleCode={module} slug="" id={resource} edit={sp.modifier === "1"} />;
  }
  notFound();
}
