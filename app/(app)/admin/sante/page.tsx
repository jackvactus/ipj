import { CheckCircle2, CircleAlert, CircleX, Gauge } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, StatCard } from "@/components/app/page-header";
import { requireRole } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Santé du site" };
export const dynamic = "force-dynamic";

type Check = { label: string; state: "ok" | "todo" | "error"; detail: string; href?: string };

const STATES = {
  ok: { icon: CheckCircle2, className: "text-success", label: "Fonctionne" },
  todo: { icon: CircleAlert, className: "text-warning", label: "À compléter" },
  error: { icon: CircleX, className: "text-destructive", label: "En panne" },
} as const;

export default async function HealthPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const settings = await getSiteSettings();

  const [lessons, assessments, support, admins, resources, email] = await Promise.all([
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("is_published", true),
    supabase.from("assessments").select("id", { count: "exact", head: true }).eq("is_published", true),
    supabase.from("resources").select("id").eq("is_official_support", true).eq("is_published", true).limit(1),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin").eq("is_active", true),
    supabase.storage.from("resources").list("", { limit: 1 }),
    supabase.from("email_settings").select("host, last_test_ok").maybeSingle(),
  ]);

  const local = SITE.url.includes("localhost");
  const checks: Check[] = [
    { label: "Base de données", state: lessons.error ? "error" : "ok", detail: lessons.error ? "La base ne répond pas." : "La base répond normalement." },
    { label: "Contenu publié", state: (lessons.count ?? 0) > 0 ? "ok" : "todo", detail: `${lessons.count ?? 0} leçons et ${assessments.count ?? 0} évaluations publiées.`, href: "/admin/contenus" },
    { label: "Stockage des fichiers", state: resources.error ? "error" : "ok", detail: resources.error ? "Le stockage ne répond pas." : "Le stockage répond normalement." },
    { label: "Support de cours PDF", state: support.data?.length ? "ok" : "todo", detail: support.data?.length ? "Le PDF officiel est en ligne." : "Aucun PDF officiel publié dans la bibliothèque.", href: "/admin/ressources" },
    { label: "Administrateurs", state: (admins.count ?? 0) > 1 ? "ok" : "todo", detail: (admins.count ?? 0) > 1 ? `${admins.count} administrateurs actifs.` : "Un seul administrateur actif : prévoyez un second compte de secours.", href: "/admin/utilisateurs?role=admin" },
    { label: "Mentions légales", state: settings.address && settings.contact_email && settings.director ? "ok" : "todo", detail: settings.address && settings.contact_email && settings.director ? "Toutes les mentions sont confirmées." : "Elles reprennent pour l'instant les informations publiques de l'Institut : confirmez-les.", href: "/admin/parametres" },
    { label: "Envoi d'emails", state: email.data?.host && email.data.last_test_ok ? "ok" : "todo", detail: email.data?.host ? (email.data.last_test_ok ? `Serveur ${email.data.host} testé avec succès.` : "Le serveur est renseigné, mais il n'a pas réussi son test.") : "Aucun serveur SMTP configuré.", href: "/admin/emails" },
    { label: "Adresse publique du site", state: local ? "todo" : "ok", detail: local ? "La variable NEXT_PUBLIC_SITE_URL n'est pas configurée sur l'hébergeur." : SITE.url },
    { label: "Inscriptions", state: "ok", detail: settings.registrations_open ? "Ouvertes." : "Fermées : seul un administrateur crée des comptes.", href: "/admin/parametres" },
  ];

  const count = (state: Check["state"]) => checks.filter((c) => c.state === state).length;

  return (
    <div className="max-w-3xl">
      <PageHeader title="Santé du site" description="Contrôles effectués à l'instant : ce qui fonctionne et ce qu'il reste à configurer." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={CheckCircle2} label="Fonctionne" value={count("ok")} />
        <StatCard icon={CircleAlert} label="À compléter" value={count("todo")} />
        <StatCard icon={Gauge} label="En panne" value={count("error")} />
      </div>
      <ul className="surface divide-y">
        {checks.map((check) => {
          const state = STATES[check.state];
          const content = (
            <>
              <state.icon aria-hidden className={`mt-0.5 h-5 w-5 shrink-0 ${state.className}`} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{check.label}</span>
                <span className="block text-sm text-muted-foreground">{check.detail}</span>
              </span>
              <span className={`text-sm font-bold ${state.className}`}>{state.label}</span>
            </>
          );
          return (
            <li key={check.label}>
              {check.href ? <Link href={check.href} className="flex items-start gap-3 p-4 transition-colors hover:bg-accent/40">{content}</Link> : <div className="flex items-start gap-3 p-4">{content}</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
