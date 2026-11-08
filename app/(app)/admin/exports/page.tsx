import { Award, BookOpen, Download, FileQuestion, GraduationCap, Mail, ScrollText, Send, TrendingUp, Users, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Exports" };

const EXPORTS: { type: string; title: string; text: string; icon: LucideIcon; format: string }[] = [
  { type: "utilisateurs", title: "Utilisateurs", text: "Tous les comptes, leur rôle et leur statut.", icon: Users, format: "CSV" },
  { type: "etudiants", title: "Suivi des étudiants", text: "Progression, notes et dernière activité.", icon: GraduationCap, format: "CSV" },
  { type: "resultats", title: "Résultats", text: "Chaque évaluation passée, avec sa note.", icon: TrendingUp, format: "CSV" },
  { type: "attestations", title: "Attestations", text: "Les attestations délivrées et leur statut.", icon: Award, format: "CSV" },
  { type: "questions", title: "Banque de questions", text: "Les énoncés et les bonnes réponses : à garder confidentiel.", icon: FileQuestion, format: "CSV" },
  { type: "messages", title: "Messages de contact", text: "Les messages reçus par le formulaire.", icon: Mail, format: "CSV" },
  { type: "journal", title: "Journal des opérations", text: "Les 5 000 dernières opérations.", icon: ScrollText, format: "CSV" },
  { type: "emails", title: "Historique des emails", text: "Les 5 000 derniers envois et leur statut.", icon: Send, format: "CSV" },
  { type: "rapport", title: "Rapport d'activité", text: "Les indicateurs des 30 derniers jours.", icon: TrendingUp, format: "CSV" },
  { type: "contenu", title: "Sauvegarde du contenu", text: "Modules, chapitres, leçons et exercices.", icon: BookOpen, format: "JSON" },
];

export default async function ExportsPage() {
  await requireRole("admin");
  return (
    <>
      <PageHeader title="Exports" description="Téléchargez vos données pour les archiver ou les ouvrir dans Excel. Elles contiennent des informations personnelles : conservez-les en lieu sûr." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXPORTS.map((item, index) => (
          <li key={item.type} className="stagger surface surface-hover flex flex-col p-5" style={{ "--i": index } as React.CSSProperties}>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground"><item.icon aria-hidden className="h-5 w-5" /></span>
            <h2 className="mt-3 text-lg font-bold">{item.title}</h2>
            <p className="mb-4 flex-1 text-sm text-muted-foreground">{item.text}</p>
            <Button asChild variant="outline"><a href={`/api/admin/export?type=${item.type}`}><Download aria-hidden className="mr-2 h-4 w-4" /> Télécharger ({item.format})</a></Button>
          </li>
        ))}
      </ul>
    </>
  );
}
