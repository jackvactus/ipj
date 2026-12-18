import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Kente } from "@/components/erp/kente";
import { Logo } from "@/components/erp/logo";
import { Onboarding } from "@/components/erp/onboarding";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/auth";
import { getErpContext } from "@/lib/erp/context";

export const metadata: Metadata = { title: "Démarrage du compte", description: "Créez votre école sur GNOSIS ou rejoignez votre établissement avec un code d'invitation." };

type Props = { searchParams: Promise<{ choix?: string; code?: string }> };

export default async function StartPage({ searchParams }: Props) {
  const { choix, code } = await searchParams;
  const profile = await getProfile();
  const ctx = profile ? await getErpContext().catch(() => null) : null;
  const places = ctx?.establishments ?? [];
  const initial = choix === "ecole" || choix === "personnel" || choix === "parent" ? choix : null;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Kente seed="demarrage" height={6} />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link href="/" className="text-[17px]" aria-label="GNOSIS, accueil"><Logo /></Link>
        <div className="flex items-center gap-2">
          {profile ? <span className="hidden text-sm text-muted-foreground sm:inline">Connecté : <b className="text-foreground">{profile.full_name || profile.email}</b></span>
            : <Button asChild variant="outline" size="sm"><Link href="/connexion?next=%2Fdemarrage">Se connecter</Link></Button>}
          <ThemeToggle />
        </div>
      </header>
      <main id="contenu" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <div className="mb-8 max-w-2xl animate-fade-up">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Démarrage du compte</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Par où commençons-nous ?</h1>
          <p className="mt-2 text-muted-foreground">Une école se crée en quelques minutes. Le personnel et les familles entrent ensuite avec le code que l’établissement leur remet.</p>
        </div>
        {places.length > 0 && (
          <div className="mb-6 rounded-lg border bg-card p-4">
            <p className="text-sm font-semibold">Vous avez déjà accès à :</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {places.map((p) => (
                <li key={p.id}><Link href={p.roles.length ? "/erp" : "/erp/famille"} className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary">{p.name} <ArrowRight className="h-3.5 w-3.5" /></Link></li>
              ))}
            </ul>
          </div>
        )}
        <Onboarding logged={!!profile} ownsTenant={!!ctx?.owns_tenant} initial={initial} code={code ?? ""} />
        <p className="mt-10 text-center text-xs text-muted-foreground">
          GNOSIS · Smart School ERP, édité par INOV AFRIK, Lomé. {profile?.role === "student" || profile?.role === "teacher" ? <Link href="/tableau-de-bord?lms=1" className="font-semibold underline-offset-4 hover:underline">Plateforme d’apprentissage</Link> : null}
        </p>
      </main>
    </div>
  );
}
