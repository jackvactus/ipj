import "server-only";
import type { NavGroup } from "@/components/app/sidebar";
import { hasPermission } from "@/lib/auth";
import type { Profile } from "@/lib/types";

export type StaffCounts = { contact: number; direct: number };

/** Menu de l'équipe : chacun ne voit que ce que ses droits lui permettent d'ouvrir. */
export function staffNav(profile: Profile, counts: StaffCounts): NavGroup[] {
  const admin = profile.role === "admin";
  const groups: NavGroup[] = [];

  if (admin) {
    groups.push({
      title: "Pilotage",
      items: [
        { href: "/admin", label: "Vue d'ensemble", icon: "chart", exact: true },
        { href: "/admin/fonctions", label: "Toutes les fonctions", icon: "grid" },
        { href: "/admin/rapports", label: "Rapports", icon: "trend" },
        { href: "/admin/statistiques", label: "Statistiques", icon: "activity" },
        { href: "/admin/recherche", label: "Recherche globale", icon: "search" },
      ],
    });
  }

  const people: NavGroup["items"] = [];
  if (admin) {
    people.push(
      { href: "/admin/utilisateurs", label: "Utilisateurs", icon: "users" },
      { href: "/admin/enseignants", label: "Enseignants", icon: "teacher" },
      { href: "/admin/permissions", label: "Permissions", icon: "key" },
    );
  }
  people.push(
    { href: "/enseignant", label: "Suivi des étudiants", icon: "graduation", exact: true },
    { href: "/enseignant/resultats", label: "Résultats", icon: "report" },
  );
  groups.push({ title: admin ? "Personnes" : "Pédagogie", items: people });

  const talk: NavGroup["items"] = [{ href: "/messagerie", label: "Messagerie", icon: "messages", badge: counts.direct }];
  if (admin) talk.push({ href: "/admin/emails", label: "Emails et SMTP", icon: "send" });
  if (hasPermission(profile, "messages.manage")) {
    talk.push({ href: "/admin/messages", label: "Messages de contact", icon: "mail", badge: counts.contact });
  }
  if (hasPermission(profile, "announcements.manage")) {
    talk.push({ href: "/admin/annonces", label: "Gérer les annonces", icon: "megaphone" });
  } else {
    talk.push({ href: "/annonces", label: "Annonces", icon: "megaphone" });
  }
  groups.push({ title: "Communication", items: talk });

  const contents: NavGroup["items"] = [];
  if (hasPermission(profile, "content.manage")) {
    contents.push(
      { href: "/admin/formations", label: "Formations", icon: "layers" },
      { href: "/admin/contenus", label: "Modules et leçons", icon: "book" },
    );
  }
  if (hasPermission(profile, "assessments.manage")) {
    contents.push(
      { href: "/admin/evaluations", label: "Évaluations", icon: "clipboard" },
      { href: "/admin/questions", label: "Banque de questions", icon: "question" },
    );
  }
  if (hasPermission(profile, "resources.manage")) {
    contents.push({ href: "/admin/ressources", label: "Ressources", icon: "library" });
  }
  if (hasPermission(profile, "content.manage") && hasPermission(profile, "assessments.manage")) {
    contents.push({ href: "/admin/qualite", label: "Contrôle qualité", icon: "quality" });
  }
  if (contents.length > 0) groups.push({ title: "Contenus", items: contents });

  const platform: NavGroup["items"] = [];
  if (hasPermission(profile, "certificates.manage")) {
    platform.push({ href: "/admin/attestations", label: "Attestations", icon: "award" });
  }
  if (admin) {
    platform.push(
      { href: "/admin/exports", label: "Exports", icon: "file" },
      { href: "/admin/journal", label: "Journal", icon: "scroll" },
      { href: "/admin/parametres", label: "Paramètres", icon: "settings" },
      { href: "/admin/sante", label: "Santé du site", icon: "gauge" },
    );
  }
  if (platform.length > 0) groups.push({ title: "Plateforme", items: platform });

  groups.push({
    title: "Consulter",
    items: [
      { href: "/etudiant/cours", label: "Les cours", icon: "book" },
      { href: "/etudiant/ressources", label: "La bibliothèque", icon: "library" },
    ],
  });
  return groups;
}
