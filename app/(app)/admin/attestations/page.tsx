import { Award, BadgeCheck, Ban, Download } from "lucide-react";
import type { Metadata } from "next";
import { CertificateTable, type CertificateRow } from "@/components/admin/certificate-table";
import { EmptyState, PageHeader, StatCard } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Attestations" };

export default async function CertificatesPage() {
  const profile = await requirePermission("certificates.manage");
  const certificates = unwrap(await (await createClient()).rpc("list_certificates")) as CertificateRow[];
  const revoked = certificates.filter((c) => c.revoked_at).length;

  return (
    <>
      <PageHeader
        title="Attestations"
        description="Toutes les attestations délivrées. Une attestation révoquée n'est plus reconnue par la page de vérification."
        actions={profile.role === "admin" ? <Button asChild variant="outline"><a href="/api/admin/export?type=attestations"><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter</a></Button> : undefined}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Award} label="Délivrées" value={certificates.length} />
        <StatCard icon={BadgeCheck} label="Valides" value={certificates.length - revoked} />
        <StatCard icon={Ban} label="Révoquées" value={revoked} />
      </div>
      {certificates.length === 0 ? (
        <EmptyState icon={Award} title="Aucune attestation délivrée">Elles apparaîtront ici dès qu&apos;un étudiant aura réussi l&apos;examen final.</EmptyState>
      ) : (
        <CertificateTable certificates={certificates} />
      )}
    </>
  );
}
