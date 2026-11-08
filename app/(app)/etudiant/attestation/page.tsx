import { Award, MousePointer2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { PrintButton } from "@/components/course/print-button";
import { PageBanner } from "@/components/student/page-banner";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { formatDate, formatScore } from "@/lib/format";
import { SITE } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mon attestation" };

type Certificate = {
  code: string;
  score: number;
  issued_at: string;
  formations: { title: string; subtitle: string | null };
};

export default async function CertificatePage() {
  const profile = await requireUser();
  const certificates = rows<Certificate>(
    await (await createClient()).from("certificates")
      .select("code, score, issued_at, formations (title, subtitle)")
      .eq("user_id", profile.id)
      .is("revoked_at", null)
      .order("issued_at", { ascending: false }),
  );

  if (certificates.length === 0) {
    return (
      <>
        <PageBanner
          eyebrow="Ma progression"
          title="Mon attestation"
          description="Le document qui reconnaît votre réussite, vérifiable en ligne."
          photo="bureau-soir"
          position="70% 30%"
        />
        <EmptyState icon={Award} title="Pas encore d'attestation">
          Obtenez au moins la note requise à l&apos;
          <Link href="/etudiant/evaluations" className="text-primary underline">examen final</Link> pour recevoir la vôtre.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <div className="no-print">
        <PageHeader title="Mon attestation" description="Félicitations pour votre réussite !" actions={<PrintButton />} />
      </div>
      <div className="space-y-8">
        {certificates.map((certificate) => (
          <article key={certificate.code} className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl bg-card p-2 shadow-lift print:shadow-none">
            <div className="rounded-[1.25rem] border-2 border-primary/70 p-1.5">
              <div className="rounded-2xl border border-primary/30 px-6 py-12 text-center sm:px-14">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary text-primary-foreground">
                  <MousePointer2 aria-hidden className="h-8 w-8" />
                </span>
                <p className="mt-3 font-display font-bold">{SITE.name}</p>
                <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-highlight">Attestation de réussite</p>
                <p className="mt-8">Nous attestons que</p>
                <p className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">{profile.full_name || profile.email}</p>
                <p className="mt-6">a suivi et réussi la formation</p>
                <p className="mt-2 font-display text-2xl font-bold text-primary">
                  {certificate.formations.title}
                  {certificate.formations.subtitle ? ` · ${certificate.formations.subtitle}` : ""}
                </p>
                <p className="mt-6">avec une note de <strong>{formatScore(certificate.score)}</strong> à l&apos;examen final.</p>
                <p className="mt-8">Délivrée le {formatDate(certificate.issued_at)}</p>
                <p className="mt-8 border-t pt-4 text-sm text-muted-foreground">
                  Code de vérification : <strong className="text-foreground">{certificate.code}</strong>
                  <br />
                  À vérifier sur {SITE.url.replace(/^https?:\/\//, "")}/verification
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
