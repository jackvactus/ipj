import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceList } from "@/components/erp/resource-views";
import { ErpHeader } from "@/components/erp/ui";
import { requireErp } from "@/lib/erp/context";
import { MODULES, pageHref, pageVisible } from "@/lib/erp/modules";
import { resourceFor } from "@/lib/erp/resources";
import { SPECIAL_ROOTS } from "@/components/erp/special";

type Props = { params: Promise<{ module: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { module } = await params;
  return { title: MODULES.find((m) => m.code === module)?.label ?? "Module" };
}

export default async function ModuleHome({ params, searchParams }: Props) {
  const { module } = await params;
  const m = MODULES.find((x) => x.code === module);
  if (!m) notFound();
  const special = SPECIAL_ROOTS[module];
  if (special) return special({ searchParams: await searchParams });
  if (resourceFor(module, "")) return <ResourceList moduleCode={module} slug="" params={await searchParams} />;

  // Module sans liste principale : sommaire de ses écrans.
  const { est } = await requireErp(...m.caps);
  const pages = m.pages.filter((p) => pageVisible(p, m, est.caps));
  return (
    <>
      <ErpHeader eyebrow={m.group} title={m.label} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {pages.map((p) => (
          <Link key={p.slug} href={pageHref(m.code, p.slug)} className="group rounded-lg border bg-card px-5 py-4 transition-colors hover:border-primary/40">
            <p className="font-bold group-hover:text-primary">{p.label}</p>
            {p.hint && <p className="mt-0.5 text-sm text-muted-foreground">{p.hint}</p>}
          </Link>
        ))}
      </div>
    </>
  );
}
