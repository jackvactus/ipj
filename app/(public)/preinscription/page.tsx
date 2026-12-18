import type { Metadata } from "next";
import { PreinscriptionForm } from "@/components/marketing/preinscription-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Préinscription en ligne" };
export const dynamic = "force-dynamic";

export default async function PreinscriptionPage() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_campaigns");
  const campaigns = Array.isArray(data) ? data : [];

  return (
    <section className="container py-14 sm:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow">Admissions GNOSIS</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
          Préinscription en ligne
        </h1>
        <p className="mt-3 text-muted-foreground">
          Déposez un dossier d’admission auprès d’un établissement partenaire ou suivez l’avancement de votre demande.
        </p>
      </div>
      <div className="mt-10">
        <PreinscriptionForm campaigns={campaigns} />
      </div>
    </section>
  );
}
