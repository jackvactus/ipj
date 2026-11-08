/** Pages de l'espace étudiant : la barre latérale et la recherche partagent cette liste. */
export type NavIcon =
  | "award" | "chart" | "book" | "clipboard" | "file" | "graduation" | "history" | "dashboard" | "layers" | "library" | "mail"
  | "report" | "scroll" | "settings" | "users" | "trophy" | "activity" | "notebook" | "target" | "help" | "spell"
  | "megaphone" | "messages" | "shield" | "key" | "question" | "quality" | "gauge" | "cards" | "grid" | "search" | "teacher" | "send" | "trend";

export type StudentPage = { href: string; label: string; icon: NavIcon; hint: string; exact?: boolean };

export const STUDENT_SECTIONS: { title: string; pages: StudentPage[] }[] = [
  {
    title: "Apprendre",
    pages: [
      { href: "/etudiant", label: "Tableau de bord", icon: "dashboard", hint: "Votre journée en un coup d'œil", exact: true },
      { href: "/etudiant/cours", label: "Mes cours", icon: "book", hint: "Tous les modules et leçons" },
      { href: "/etudiant/evaluations", label: "Évaluations", icon: "clipboard", hint: "QCM, modules et examen final" },
      { href: "/etudiant/revisions", label: "Révisions", icon: "cards", hint: "Cartes de révision et leçons à revoir" },
      { href: "/etudiant/glossaire", label: "Glossaire", icon: "spell", hint: "Les mots de l'informatique expliqués" },
      { href: "/etudiant/ressources", label: "Ressources", icon: "library", hint: "Support de cours et documents" },
    ],
  },
  {
    title: "Ma progression",
    pages: [
      { href: "/etudiant/progression", label: "Statistiques", icon: "activity", hint: "Calendrier, temps et notes" },
      { href: "/etudiant/succes", label: "Succès", icon: "trophy", hint: "Niveaux et récompenses" },
      { href: "/etudiant/resultats", label: "Mes résultats", icon: "history", hint: "Vos tentatives et corrections" },
      { href: "/etudiant/attestation", label: "Mon attestation", icon: "award", hint: "Votre document de réussite" },
    ],
  },
  {
    title: "Mes outils",
    pages: [
      { href: "/messagerie", label: "Messagerie", icon: "messages", hint: "Écrire à votre enseignant ou à l'administration" },
      { href: "/annonces", label: "Annonces", icon: "megaphone", hint: "Les informations de la plateforme" },
      { href: "/etudiant/objectifs", label: "Objectifs", icon: "target", hint: "Votre programme de la semaine" },
      { href: "/etudiant/carnet", label: "Carnet de notes", icon: "notebook", hint: "Vos notes personnelles" },
      { href: "/etudiant/aide", label: "Aide", icon: "help", hint: "Questions fréquentes et contact" },
    ],
  },
];
