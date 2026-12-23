import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Kente } from "@/components/erp/kente";
import { Logo } from "@/components/erp/logo";
import { SupportButton } from "@/components/erp/platform-panel";
import { ErpHeader, KpiBand, Panel, Status } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getErpContext } from "@/lib/erp/context";
import { day } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Console de la plateforme IPJ" };

type Overview = {
  tenants: {
    id: string;
    name: string;
    slug: string;
    plan: string;
    status: string;
    ends_on: string | null;
    limit: number | null;
    email: string | null;
    establishments: { id: string; name: string; code: string; city: string | null; is_demo: boolean; students: number; staff: number; modules: number }[];
    support: { id: string; ends_at: string; reason: string } | null;
  }[];
  health: { queued: number; failed: number; webhooks: number; accounts: number; events_today: number; size: string };
};

export default async function PlatformPage() {
  await requireUser();
  const ctx = await getErpContext();
  if (!ctx.platform_admin) redirect("/erp");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("platform_overview");

  return (
    <div className="min-h-dvh bg-background">
      <Kente seed="plateforme" height={5} />
      <header className="border-b bg-card">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link href="/" className="text-base"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline"><Link href="/erp">Ouvrir l’ERP</Link></Button>
            <Button asChild size="sm" variant="ghost"><Link href="/demarrage">Démarrage</Link></Button>
          </div>
        </div>
      </header>
      <main className="container space-y-6 py-8">
        <ErpHeader eyebrow="IPJ · Administration de la plateforme" title="Supervision multi-établissements" description="Indicateurs techniques et gestion des abonnements (sans exposition de données étudiants)." />
        {error || !data ? (
          <Panel title="Erreur"><p className="text-sm text-destructive">{error?.message ?? "Données indisponibles."}</p></Panel>
        ) : (
          (() => {
            const d = data as Overview;
            return (
              <>
                <KpiBand
                  items={[
                    { label: "Organisations", value: d.tenants.length },
                    { label: "Comptes actifs", value: d.health.accounts },
                    { label: "Événements audit (24 h)", value: d.health.events_today },
                    { label: "Base de données", value: d.health.size, hint: `${d.health.queued} en file · ${d.health.failed} échecs` },
                  ]}
                />
                <div className="space-y-4">
                  {d.tenants.map((t) => (
                    <Panel
                      key={t.id}
                      title={`${t.name} (${t.slug})`}
                      description={`Offre ${t.plan} · statut ${t.status}${t.ends_on ? ` · fin ${day(t.ends_on)}` : ""}`}
                      actions={<SupportButton tenantId={t.id} active={!!t.support} />}
                    >
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {t.establishments.map((e) => (
                          <div key={e.id} className="rounded-lg border p-3.5 text-sm">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold">{e.name}</p>
                              <Status label={e.code} />
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {e.students} étudiants · {e.staff} personnels · {e.modules} modules
                            </p>
                          </div>
                        ))}
                      </div>
                    </Panel>
                  ))}
                </div>
              </>
            );
          })()
        )}
      </main>
    </div>
  );
}
