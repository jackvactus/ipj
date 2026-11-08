# Algorithmique et bases de données

Plateforme e-learning complète de l'Institut Polytechnique Jameson : algorithmique, programmation en langage C, bases de données relationnelles et SQL. Elle est construite à partir de deux supports de cours, repris section par section :

- le polycopié *Algorithmique et Structures de Données I* du Dr Hafida Bouziane (USTO-MB, 132 pages), modules 1 à 9 ;
- le cours *Bases de données relationnelles et langage SQL* (63 pages), modules 10 à 15.

En chiffres :

- **16 modules, 64 leçons**, 113 exercices corrigés, 64 schémas animés, 7 figures des supports
- **Dans chaque leçon** : objectifs, cours, définitions, exemple concret, erreurs à éviter, résumé, questions de compréhension et exercices
- **Code commenté** : pseudo-code, C et SQL colorés ; plus de 120 requêtes SQL exécutables d'un clic
- **Entraînements interactifs** : bac à sable SQL (SQLite dans le navigateur, base festival.db du cours), ordre d'exécution d'une requête GROUP BY / HAVING, 16 traces d'algorithmes pas à pas (mémoire et écran), tours de Hanoï
- **Évaluations** : un QCM d'entraînement et une évaluation chronométrée par module, une évaluation intermédiaire (algorithmique et C) et un examen final
- **Corrections transparentes** : chaque erreur des supports est rectifiée dans un encadré « Correction »
- **Quatre espaces** : public, étudiant, enseignant, administrateur, avec des permissions fines
- Reprise automatique de la lecture, notions à revoir, étudiants en difficulté, attestation vérifiable, lecteur PDF ouvert à la bonne page, statistiques et exports CSV

## Technologies

Next.js 15, React 19, TypeScript, Tailwind CSS, shadcn/ui, Lucide, Recharts, sql.js (SQLite en WebAssembly), Supabase (PostgreSQL, Auth, Storage), hébergement Vercel.

## Démarrage

Il faut Node.js 20 ou plus.

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs
npm run db:migrate           # crée le schéma
npm run db:seed              # injecte la formation
npm run dev                  # http://localhost:3000
```

Pour créer le premier administrateur :

```bash
npm run db:create-admin -- votre@adresse.fr "Prénom Nom"
```

Le mot de passe s'affiche une seule fois : notez-le, puis changez-le depuis votre profil.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run verify` | Types, lint et tests |
| `npm test` | Tests du contenu (dont l'exécution de chaque requête SQL), de la sécurité et du suivi |
| `npm run db:migrate` | Applique les migrations de `supabase/migrations` |
| `npm run db:seed` | Injecte la formation (`--force` rétablit les textes d'origine) |
| `npm run db:finalize` | Applique les migrations, puis rétablit les textes d'origine |
| `npm run db:create-admin -- email "Nom"` | Crée un compte administrateur (`--reset-password` en redonne un nouveau) |
| `npm run db:promote-admin -- email` | Donne le rôle administrateur à un compte existant |
| `npm run db:upload-support` | Dépose les deux supports PDF (clé secrète, ou `ADMIN_EMAIL` et `ADMIN_PASSWORD`) |
| `npm run brand:build` | Décline le logo : favicon, icônes, image de partage |
| `npm run emails:build` | Génère les modèles d'emails de `supabase/templates` |
| `npm run emails:apply` | Applique ces modèles au projet Supabase (jeton personnel requis) |

## Documentation

- [Exploitation](docs/EXPLOITATION.md) : mise en production, réglages Supabase, emails, administrateurs, sauvegarde et restauration
- [Documentation technique](docs/TECHNIQUE.md) : architecture, base de données, sécurité, tests
- [Contenu pédagogique](docs/CONTENU.md) : correspondance section par section avec les deux supports, et corrections apportées
