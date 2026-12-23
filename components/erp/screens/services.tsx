import { BadgeScanner, IntegrationsManager, LendCopyForm, ReturnLoanButton, RevokeKeyButton } from "@/components/erp/services-client";
import { ErpHeader, Panel, Status, RowList } from "@/components/erp/ui";
import { requireErp } from "@/lib/erp/context";
import { day, xof } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";

export async function ScanBadgeScreen() {
  const { est } = await requireErp("access.manage");
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("access_events")
    .select("id, direction, gate, granted, reason, happened_at, persons(full_name)")
    .eq("establishment_id", est.id)
    .order("happened_at", { ascending: false })
    .limit(20);

  return (
    <div className="space-y-6">
      <ErpHeader eyebrow="Accès et sécurité" title="Contrôle des entrées" description="Scannez un badge étudiant, personnel ou visiteur pour enregistrer le passage." />
      <BadgeScanner estId={est.id} />
      <Panel title="Derniers passages enregistrés" flush>
        <RowList
          empty="Aucun passage enregistré."
          rows={(events ?? []).map((e) => ({
            title: `${(e.persons as unknown as { full_name: string } | null)?.full_name ?? "Badge inconnu"} · ${e.direction === "in" ? "Entrée" : "Sortie"}`,
            sub: `${day(e.happened_at)} · ${e.gate}${e.reason ? ` · ${e.reason}` : ""}`,
            value: e.granted ? "Autorisé" : "Refusé",
            tone: e.granted ? "ok" : "bad",
          }))}
        />
      </Panel>
    </div>
  );
}

export async function LibraryLoansScreen() {
  const { est } = await requireErp("library.manage");
  const supabase = await createClient();
  const [{ data: loans }, { data: copies }, { data: students }] = await Promise.all([
    supabase
      .from("loans")
      .select("id, loaned_on, due_on, returned_on, penalty, outcome, copies(barcode, works(title)), student_records(full_name)")
      .eq("establishment_id", est.id)
      .order("loaned_on", { ascending: false })
      .limit(40),
    supabase.from("copies").select("id, barcode, works(title)").eq("establishment_id", est.id).eq("status", "available").limit(100),
    supabase.from("student_records").select("id, full_name").eq("establishment_id", est.id).is("archived_at", null).order("full_name"),
  ]);

  const availableCopies = (copies ?? []).map((c) => ({
    id: c.id,
    label: `${(c.works as unknown as { title: string } | null)?.title ?? "Ouvrage"} (${c.barcode})`,
  }));

  return (
    <div className="space-y-6">
      <ErpHeader eyebrow="Bibliothèque" title="Prêts et retours" description="Enregistrez un emprunt d’exemplaire ou validez un retour avec calcul automatique des pénalités." />
      <LendCopyForm copies={availableCopies} students={(students ?? []).map((s) => ({ id: s.id, name: s.full_name }))} />
      <Panel title="Prêts récents" flush>
        {(loans ?? []).length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">Aucun prêt enregistré.</p>
        ) : (
          <ul className="divide-y">
            {(loans ?? []).map((l) => {
              const cp = l.copies as unknown as { barcode: string; works: { title: string } | null } | null;
              const st = l.student_records as unknown as { full_name: string } | null;
              return (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-bold">{cp?.works?.title ?? "Ouvrage"} ({cp?.barcode ?? ""})</p>
                    <p className="text-xs text-muted-foreground">
                      {st?.full_name ?? "Emprunteur"} · prêté le {day(l.loaned_on)} · retour prévu {day(l.due_on)}
                      {l.penalty ? ` · pénalité ${xof(Number(l.penalty))}` : ""}
                    </p>
                  </div>
                  {l.returned_on ? (
                    <Status tone="good" label={`Rendu le ${day(l.returned_on)}`} />
                  ) : (
                    <ReturnLoanButton loanId={l.id} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

export async function IntegrationsScreen() {
  const { est } = await requireErp("integrations.manage");
  const supabase = await createClient();
  const [{ data: keys }, { data: gateways }] = await Promise.all([
    supabase.from("api_keys").select("id, name, prefix, scopes, status, created_at").eq("establishment_id", est.id).order("created_at", { ascending: false }),
    supabase.from("payment_gateways").select("id, provider, merchant_label, status").eq("establishment_id", est.id).order("provider"),
  ]);

  return (
    <div className="space-y-6">
      <ErpHeader eyebrow="Administration" title="API et paiements en ligne" description="Clés d’accès API et passerelles Mobile Money (nécessitent un contrat opérateur actif pour encaisser en ligne)." />
      <IntegrationsManager estId={est.id} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Clés API" flush>
          {(keys ?? []).length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-muted-foreground">Aucune clé API créée.</p>
          ) : (
            <ul className="divide-y">
              {(keys ?? []).map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div>
                    <p className="font-semibold">{k.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{k.prefix}… · {k.status}</p>
                  </div>
                  {k.status === "active" ? <RevokeKeyButton keyId={k.id} /> : <Status label="Révoquée" />}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Passerelles configurées" flush>
          <RowList
            empty="Aucune passerelle configurée."
            rows={(gateways ?? []).map((g) => ({
              title: `${g.merchant_label} (${g.provider})`,
              value: g.status,
              tone: g.status === "active" ? "ok" : "warn",
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
