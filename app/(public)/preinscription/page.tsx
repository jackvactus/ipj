import { ArrowUpRight, FileText, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { PageHero } from "@/components/ipj/page-hero";
import { PreinscriptionForm } from "@/components/marketing/preinscription-form";
import { Button } from "@/components/ui/button";
import { ADMISSION } from "@/lib/ipj";
import { SCHOOL, telUrl, whatsappUrl } from "@/lib/school";
import { getSitePhotos } from "@/lib/site-content";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Préinscription en ligne",
  description: "Préinscription en ligne à l’Institut Polytechnique Jameson : déposez votre dossier et suivez son avancement avec votre code de suivi.",
};
export const dynamic = "force-dynamic";

export default async function PreinscriptionPage() {
  const supabase = await createClient();
  const [{ data }, photos] = await Promise.all([supabase.rpc("public_campaigns"), getSitePhotos()]);
  const campaigns = Array.isArray(data) ? data : [];

  return (
    <>
      <PageHero
        eyebrow="Admissions · Préinscription"
        title={<>Votre préinscription <span className="text-highlight">en ligne</span></>}
        text={`Déposez votre dossier en quelques minutes, puis suivez son avancement avec votre code. Sciences de l’ingénieur : ${ADMISSION.baccalaureates.join(", ")}.`}
        crumbs={[{ href: "/admissions", label: "Admissions" }, { href: "/preinscription", label: "Préinscription" }]}
        slot="admissions"
        photos={photos}
      />
      <section className="container py-12 sm:py-16">
        {campaigns.length === 0 && (
          <div className="mb-8 grid gap-4 rounded-3xl border bg-card p-6 shadow-soft md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 className="font-display text-xl font-extrabold">La campagne en ligne n’est pas encore ouverte</h2>
              <p className="mt-1 text-sm text-muted-foreground">Utilisez le formulaire de préinscription de l’Institut, ou contactez l’accueil : nous vous guidons pas à pas.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="warm"><a href={SCHOOL.preinscriptionUrl} target="_blank" rel="noopener noreferrer"><FileText className="h-4 w-4" /> Formulaire de l’IPJ <ArrowUpRight className="h-4 w-4" /></a></Button>
              <Button asChild variant="outline"><a href={whatsappUrl(SCHOOL.whatsapp, "Bonjour, je souhaite me préinscrire à l'IPJ.")} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a></Button>
              <Button asChild variant="ghost"><a href={telUrl(SCHOOL.phones[0])}><Phone className="h-4 w-4" /> {SCHOOL.phones[0]}</a></Button>
            </div>
          </div>
        )}
        <PreinscriptionForm campaigns={campaigns} />
      </section>
    </>
  );
}
