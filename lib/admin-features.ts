import type { NavIcon } from "@/lib/student-nav";

export type AdminFeature = { label: string; text: string; href: string };
export type AdminFeatureGroup = { title: string; icon: NavIcon; features: AdminFeature[] };

/**
 * Toutes les fonctions d'administration, affichées dans « Toutes les fonctions ».
 * Un test vérifie que chaque lien mène à une page qui existe.
 */
export const ADMIN_FEATURES: AdminFeatureGroup[] = [
  {
    title: "Comptes et utilisateurs",
    icon: "users",
    features: [
      { label: "Créer un compte", text: "Étudiant, enseignant ou administrateur, avec mot de passe provisoire.", href: "/admin/utilisateurs" },
      { label: "Importer des comptes en masse", text: "Depuis une liste collée ou un fichier CSV.", href: "/admin/utilisateurs/importer" },
      { label: "Rechercher et filtrer", text: "Par nom, adresse, rôle et statut.", href: "/admin/utilisateurs" },
      { label: "Actions groupées", text: "Activer, désactiver, changer le rôle, attribuer ou écrire à une sélection.", href: "/admin/utilisateurs" },
      { label: "Changer un rôle", text: "Le dernier administrateur est protégé par la base.", href: "/admin/utilisateurs" },
      { label: "Activer ou désactiver un compte", text: "L'accès est coupé immédiatement.", href: "/admin/utilisateurs" },
      { label: "Corriger un nom", text: "Depuis la fiche de la personne.", href: "/admin/utilisateurs" },
      { label: "Définir un mot de passe provisoire", text: "Sans dépendre de la réception d'un email.", href: "/admin/utilisateurs" },
      { label: "Envoyer un lien de réinitialisation", text: "La personne choisit elle-même son mot de passe.", href: "/admin/utilisateurs" },
      { label: "Supprimer un compte et ses données", text: "Pour répondre à une demande d'effacement.", href: "/admin/utilisateurs" },
      { label: "Notes internes", text: "Invisibles pour la personne concernée.", href: "/admin/utilisateurs" },
      { label: "Accorder des tentatives supplémentaires", text: "Pour un étudiant et une évaluation précise.", href: "/admin/utilisateurs" },
    ],
  },
  {
    title: "Enseignants et permissions",
    icon: "shield",
    features: [
      { label: "Liste des enseignants", text: "Avec leurs étudiants et leurs droits.", href: "/admin/enseignants" },
      { label: "Attribuer des étudiants", text: "Choisir les étudiants suivis par chaque enseignant.", href: "/admin/enseignants" },
      { label: "Permissions individuelles", text: "Sept droits, vérifiés par la base de données.", href: "/admin/permissions" },
      { label: "Tout accorder ou tout retirer", text: "Pour un enseignant, en un clic.", href: "/admin/permissions" },
    ],
  },
  {
    title: "Élaboration des cours",
    icon: "book",
    features: [
      { label: "Formations", text: "Créer, modifier et publier plusieurs formations.", href: "/admin/formations" },
      { label: "Modules, chapitres et leçons", text: "Organiser tout le programme.", href: "/admin/contenus" },
      { label: "Rédiger une leçon", text: "Texte, aperçu, images, définitions, exemples et erreurs à éviter.", href: "/admin/contenus" },
      { label: "Exercices et corrections", text: "Avec objectif et niveau de difficulté.", href: "/admin/contenus" },
      { label: "Dupliquer une leçon", text: "La copie reprend les exercices et reste en brouillon.", href: "/admin/contenus" },
      { label: "Historique des versions", text: "Comparer et rétablir les 20 dernières versions.", href: "/admin/contenus" },
      { label: "Réordonner", text: "Monter ou descendre chaque élément.", href: "/admin/contenus" },
      { label: "Publier un module entier", text: "Module, chapitres et leçons en une fois.", href: "/admin/contenus" },
      { label: "Contrôle qualité", text: "Ce qu'il manque aux leçons et aux évaluations.", href: "/admin/qualite" },
      { label: "Bibliothèque de ressources", text: "Déposer, remplacer et régler les droits des documents.", href: "/admin/ressources" },
    ],
  },
  {
    title: "Évaluations et attestations",
    icon: "clipboard",
    features: [
      { label: "QCM et examens", text: "Durée, note requise, tentatives, ouverture et fermeture.", href: "/admin/evaluations" },
      { label: "Questions et propositions", text: "Choix unique, choix multiple et vrai ou faux.", href: "/admin/evaluations" },
      { label: "Importer des questions en masse", text: "Une question par ligne.", href: "/admin/evaluations" },
      { label: "Dupliquer une évaluation", text: "Avec ses questions et ses propositions.", href: "/admin/evaluations" },
      { label: "Banque de questions", text: "Toutes les questions, avec leur taux de réussite.", href: "/admin/questions" },
      { label: "Attestations", text: "Consulter, révoquer et rétablir.", href: "/admin/attestations" },
    ],
  },
  {
    title: "Communication",
    icon: "messages",
    features: [
      { label: "Messagerie interne", text: "Écrire à un étudiant ou à un collègue, et recevoir ses réponses.", href: "/messagerie" },
      { label: "Message groupé", text: "À tous les étudiants, à tous les enseignants ou à une sélection.", href: "/messagerie" },
      { label: "Messages de contact", text: "Rechercher, répondre, annoter, clôturer et supprimer.", href: "/admin/messages" },
      { label: "Annonces", text: "Cibler, planifier et épingler une information.", href: "/admin/annonces" },
    ],
  },
  {
    title: "Emails et rapports",
    icon: "messages",
    features: [
      { label: "Configurer le serveur SMTP", text: "Brevo, Resend, Gmail et d'autres, depuis un formulaire guidé.", href: "/admin/emails" },
      { label: "Tester la connexion", text: "Avec un conseil clair en cas d'erreur.", href: "/admin/emails" },
      { label: "Emails d'inscription", text: "Les faire passer par votre serveur, avec les modèles de la plateforme.", href: "/admin/emails" },
      { label: "Envoyer un email groupé", text: "Tous les étudiants, les inactifs, ceux en difficulté ou une seule personne.", href: "/admin/emails/envoyer" },
      { label: "Historique des emails", text: "Chaque envoi, son statut et la cause des échecs.", href: "/admin/emails/historique" },
      { label: "Renvoyer les échecs", text: "Relancer un message groupé pour ceux qui ne l'ont pas reçu.", href: "/admin/emails/historique" },
      { label: "Rapport d'activité", text: "Sur 7 jours, 30 jours, 3 mois ou 1 an, comparé à la période précédente.", href: "/admin/rapports" },
      { label: "Imprimer ou envoyer un rapport", text: "En PDF, en tableau, ou par email à la direction.", href: "/admin/rapports" },
    ],
  },
  {
    title: "Données et suivi",
    icon: "chart",
    features: [
      { label: "Vue d'ensemble", text: "Les chiffres et les graphiques de la plateforme.", href: "/admin" },
      { label: "Statistiques par module", text: "Progression, temps passé et taux de réussite.", href: "/admin/statistiques" },
      { label: "Suivi des étudiants", text: "Avec les personnes en difficulté signalées.", href: "/enseignant" },
      { label: "Résultats", text: "Filtrables par évaluation, par date et par personne.", href: "/enseignant/resultats" },
      { label: "Centre d'exports", text: "Tableaux CSV et sauvegarde du contenu.", href: "/admin/exports" },
      { label: "Recherche globale", text: "Comptes, leçons, exercices, questions et ressources.", href: "/admin/recherche" },
      { label: "Journal des opérations", text: "Filtrable et exportable.", href: "/admin/journal" },
    ],
  },
  {
    title: "Plateforme",
    icon: "settings",
    features: [
      { label: "Organisme et mentions légales", text: "Modifiables sans toucher au code.", href: "/admin/parametres" },
      { label: "Ouvrir ou fermer les inscriptions", text: "Le refus est appliqué par la base.", href: "/admin/parametres" },
      { label: "Bandeau d'information", text: "Un message affiché à toute la plateforme.", href: "/admin/parametres" },
      { label: "Santé de la plateforme", text: "Ce qui fonctionne et ce qu'il reste à configurer.", href: "/admin/sante" },
    ],
  },
];

export const ADMIN_FEATURE_COUNT = ADMIN_FEATURES.reduce((sum, group) => sum + group.features.length, 0);
