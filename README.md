# IPJ — Institut Polytechnique Jameson

> *Former pour l’industrie* — L’Université des Entreprises, Lomé (Togo)

Plateforme numérique de l’**Institut Polytechnique Jameson (IPJ)**, établissement d’enseignement supérieur technique agréé (arrêté N°050/2026/MD-ESRS/SG/DES) : site vitrine, ERP de gestion de l’institut et plateforme de cours en ligne, dans une seule application.

## Ce que contient l’application

- **Site vitrine multipage** : accueil, l’Institut, formations (licences, BTS, certifications, formation continue) avec une page par formation, admissions, entreprises, cours en ligne, galerie, actualités, contact et préinscription en ligne.
- **Administration du site depuis la plateforme** (`/erp/parametres/site`, réservé à l’administrateur) : textes de l’accueil, coordonnées, réseaux sociaux, logo, bandeau, **photos de chaque page et de la galerie**, **cours en ligne** (ajout, lien, publication), avec un journal des modifications.
- **ERP de l’institut** (`/erp`) : admissions et préinscriptions, étudiants et classes, pédagogie, emplois du temps, présences, notes et bulletins, finances (encaissements, devis, factures, reçus), ressources humaines, paie, communication, documents officiels, médiathèque, sauvegardes, rôles et permissions.
- **Espaces personnels** : direction, enseignants (`/erp/enseignant`), étudiants et familles (`/erp/famille`), plateforme d’apprentissage (`/etudiant`, `/enseignant`).
- **Cours en ligne accessibles depuis chaque tableau de bord** :
  - Algorithme et structures de données — <https://algorithme-tau.vercel.app/>
  - Initiation à l’informatique — <https://ic3-ivory.vercel.app/>

## Technologies

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Three.js, Recharts, Lucide, Supabase (PostgreSQL 17, Auth, RLS, Storage), tests `tsx --test` + PGlite.

## Mise en route

Prérequis : Node.js 20+.

```bash
npm install
cp .env.example .env.local   # renseigner l'URL Supabase, la clé publishable et DATABASE_URL
npm run db:migrate           # applique les migrations SQL 001 à 026 dans l'ordre
npm run db:seed              # contenu pédagogique de la formation en ligne
npm run db:create-admin -- adresse@exemple.tg "Prénom Nom"   # premier administrateur
npm run dev                  # http://localhost:3000
```

Pour imposer le mot de passe de l’administrateur au lieu d’en générer un, le passer dans la variable `ADMIN_PASSWORD` (8 caractères minimum).

`DATABASE_URL` se trouve dans Supabase → **Connect** (mot de passe de la base, caractères spéciaux encodés : `@` devient `%40`).

Avec la CLI Supabase, l’équivalent de `db:migrate` est :

```bash
supabase login
supabase link --project-ref <référence-du-projet>
supabase db push
```

Après la connexion de l’administrateur, `/demarrage` crée la fiche de l’établissement si elle n’existe pas encore. Ne chargez pas `npm run db:seed-gnosis` sur la base de production : il injecte un établissement de démonstration fictif.

## Administrer le site public

1. Se connecter avec un compte administrateur, puis ouvrir **Site public** dans l’ERP.
2. Onglet **Photos du site** : chaque emplacement (accueil, institut, ateliers, admissions, chaque formation, galerie…) affiche la photo d’ambiance actuelle ; **Ajouter** permet de choisir une image de la médiathèque ou d’en téléverser une, avec un texte alternatif et une légende.
3. Onglet **Cours en ligne** : modifier, masquer, réordonner ou ajouter un cours (lien en `https://`). Les tableaux de bord et la page `/cours-en-ligne` se mettent à jour aussitôt.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run verify` | Types TypeScript, ESLint et suite de tests |
| `npm test` | Tests automatisés (sécurité RLS, scolarité, finances, site, cours en ligne) |
| `npm run db:migrate` | Applique les migrations de `supabase/migrations` |
| `npm run db:seed` | Injecte le contenu pédagogique de la formation en ligne |
| `npm run db:create-admin` | Crée un administrateur (mot de passe affiché une seule fois) |
| `npm run db:backup` | Sauvegarde de la base (`pg_dump` requis) |
| `npm run brand:build` | Régénère favicon, icônes PWA et image de partage à partir des logos IPJ |
| `npm run erp:schema` | Régénère `lib/erp/schema.json` depuis le schéma SQL |
| `npm run supabase:auth` | Applique les modèles d’emails et les URLs d’authentification Supabase |

## Avant la mise en service

- **Authentification** : renseigner `NEXT_PUBLIC_SITE_URL` (adresse publique en https) puis **Authentication → URL Configuration** dans Supabase (Site URL et Redirect URLs), ou `npm run supabase:auth`.
- **Emails** : configurer un serveur SMTP pour la confirmation de compte et la réinitialisation de mot de passe.
- **Contenus à confirmer par l’institut** : frais de scolarité, partenaires, programmes détaillés et dates de la prochaine campagne ne sont pas publiés tant qu’ils ne sont pas fournis.
- **Photos** : les visuels d’ambiance proviennent d’Unsplash (crédits sur `/credits`) ; remplacez-les par des photos de l’IPJ depuis l’onglet **Photos du site**.

## Documentation complémentaire

- [Exploitation](docs/EXPLOITATION.md)
- [Documentation technique](docs/TECHNIQUE.md)
- [Contenu pédagogique](docs/CONTENU.md)
