# GNOSIS — Smart School ERP (INOV AFRIK)

> *Learn · Grow · Succeed* — *Savoir · Compétences · Réussite*

**GNOSIS** est un ERP scolaire SaaS multi-établissements conçu par **INOV AFRIK** (Lomé, Togo) pour les écoles maternelles, primaires, collèges, lycées, centres de formation et établissements supérieurs d’Afrique de l’Ouest (contexte UEMOA : FCFA / XOF, barèmes sur 20, trimestres et semestres, suivi Mobile Money). Il intègre également une plateforme de formation en ligne complète (algorithmique, langage C et bases de données SQL).

## Fonctionnalités principales

- **23 modules ERP activables par établissement** : Admissions & préinscriptions publiques (`/preinscription`), Élèves & classes (dossier élève 360°), Pédagogie & cahier de textes, Emplois du temps avec générateur automatique sans conflits, Présences & feuilles d’appel, Notes & bulletins officiels, Finances (encaissements, caisse du jour, factures, bourses, impayés, balance & journal comptable), Ressources humaines, Paie, Vie scolaire, Infirmerie, Bibliothèque (prêts/retours), Transport, Internat, Cantine, Stocks & achats, Communication, Documents officiels, Médiathèque (images, vidéos, sons, documents), Événements & clubs, Anciens élèves & stages, Accès & sécurité (scan badges), Administration.
- **12 tableaux de bord métier** : Direction (avec visualisation 3D interactive des classes et détection des élèves à risque), Directeur des études, Secrétariat, Enseignant (« Ma journée »), Comptabilité, Caisse, RH, Paie, Bibliothèque, Infirmerie, Sécurité et Services.
- **Portails dédiés** : Portail Famille & Élève (`/erp/famille`), Portail Enseignant (`/erp/enseignant`), Console Plateforme INOV AFRIK (`/plateforme`).
- **Démarrage & gouvernance** : Assistant de création d’école (`/demarrage`), invitations par codes `GN-XXXX-XXXX` partageables sur WhatsApp, matrice fine Rôles & Permissions (Voir / Ajouter / Modifier / Archiver / Exporter / Valider + rôles personnalisés), isolation multi-tenant par RLS PostgreSQL, journal d’audit complet, export CSV et réinitialisation contrôlée des données dans **Administration → Données et réinitialisation**.
- **Formation en ligne intégrée** (`/formation`, `/programme`) : 16 modules, 64 leçons interactives, traces pas à pas, bac à sable SQL dans le navigateur et attestations vérifiables en ligne (`/verification`).

## Technologies

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Three.js (scènes 3D WebGL), Recharts, Lucide, Supabase (PostgreSQL 17, Auth, RLS, Storage), tests automatisés `tsx --test` + PGlite.

## Démarrage rapide

Prérequis : Node.js 20+.

```bash
npm install
cp .env.example .env.local   # renseigner les clés Supabase et DATABASE_URL
npm run db:migrate           # applique toutes les migrations SQL (001 à 020)
npm run db:seed-gnosis       # charge l'établissement de démonstration complet
npm run dev                  # http://localhost:3000
```

## Configuration en production (sans redirection localhost)

1. Définissez `NEXT_PUBLIC_SITE_URL=https://votre-domaine.tld` dans les variables d’environnement de votre hébergeur (Vercel, etc.).
2. Configurez **Authentication → URL Configuration** dans le tableau de bord Supabase (**Site URL** = `https://votre-domaine.tld`, et **Redirect URLs** incluant `https://votre-domaine.tld/**`), ou exécutez :

```bash
SUPABASE_ACCESS_TOKEN=... NEXT_PUBLIC_SITE_URL=https://votre-domaine.tld npm run supabase:auth
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run verify` | Types TypeScript, ESLint et suite de tests |
| `npm test` | Tests automatisés (sécurité RLS, scolarité, finances, purge, contenu) |
| `npm run db:migrate` | Applique les migrations de `supabase/migrations` |
| `npm run db:seed-gnosis` | Charge la démonstration complète GNOSIS |
| `npm run db:seed` | Injecte le contenu pédagogique de la formation en ligne |
| `npm run erp:schema` | Régénère `lib/erp/schema.json` depuis le schéma SQL |
| `npm run supabase:auth` | Applique les modèles d’emails et les URLs d’authentification Supabase |

## Points d’exploitation à prévoir avant mise en service réelle

- **Emails transactionnels** : configurez un serveur SMTP personnalisé et la Site URL dans Supabase Auth pour la confirmation de compte et la réinitialisation de mot de passe.
- **Mobile Money, SMS et WhatsApp** : les passerelles (Mixx by Yas / TMoney, Moov Money / Flooz, Wave, etc.) nécessitent des contrats marchands et clés webhooks opérateurs dans *Administration → API et paiements en ligne*.
- **Paie** : les rubriques et taux préchargés sont des exemples ; faites-les valider par votre comptable avant la première campagne de paie.
- **Matériel externe** (lecteurs RFID/QR, biométrie, traceurs GPS bus) : les endpoints et tables d’événements sont prêts, le raccordement matériel dépend des équipements sur site.

## Documentation complémentaire

- [Exploitation](docs/EXPLOITATION.md)
- [Documentation technique](docs/TECHNIQUE.md)
- [Contenu pédagogique](docs/CONTENU.md)
