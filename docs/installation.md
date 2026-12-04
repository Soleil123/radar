# Installation et déploiement

Compter environ une heure. Toutes les offres utilisées ont un niveau gratuit ou d’essai.

## 1. Prérequis

- Node.js 20 ou plus et npm ;
- comptes Supabase, Airtable, OpenAI (clé API), n8n (Cloud ou auto-hébergé) et Vercel.

## 2. Supabase : comptes et index vectoriel

1. Créer un projet Supabase.
2. **Authentication > Providers** : activer *Email*. **Authentication > URL Configuration** : renseigner l’URL du
   site (par exemple `https://votre-app.vercel.app`) et ajouter `https://votre-app.vercel.app/**` aux URL de redirection.
3. **SQL Editor** : exécuter [`supabase/radar-index.sql`](../supabase/radar-index.sql). Il crée la table
   `radar_index` (1 536 dimensions pour `text-embedding-3-small`), active la sécurité par ligne (aucun accès public)
   et crée la fonction `match_radar`.
4. **Project Settings > API Keys** : noter l’URL du projet, la clé publiable (`sb_publishable_…`) et la clé
   secrète (`sb_secret_…`, uniquement côté serveur).

## 3. Airtable : le backlog

Créer une base avec une table `Backlog` contenant ces champs (texte long sauf indication) :

| Champ | Type | Rempli par |
| --- | --- | --- |
| `id` | texte (CU-001…) | l’app |
| `titre`, `description`, `objectif`, `donnees_concernees`, `beneficiaires` | texte | le porteur, via l’assistant |
| `domaine` | sélection unique | le porteur |
| `statut` | sélection unique : Idée, En cours, Livré, Rejeté | le pilote |
| `prd`, `mesure_valeur`, `north_star` | texte long | l’assistant |
| `porteur_id`, `porteur_email` | texte | l’app |
| `doublon_de` | texte | n8n |
| `score_similarite` | nombre décimal | n8n |
| `risque_ia_act_pressenti`, `justification_ia_act` | texte | n8n |
| `traitement` | sélection unique : À traiter, Traité | n8n et le pilote |

Créer ensuite un **jeton d’accès personnel** (*Builder Hub > Personal access tokens*) avec les droits
`data.records:read` et `data.records:write` sur cette base. Un backlog existant peut être chargé plus tard avec
l’écran **Import** (CSV avec au moins `id`, `titre`, `description`).

## 4. n8n : qualification

1. **Identifiants** à créer dans n8n (*Credentials*) :

   | Nom | Type | Valeur |
   | --- | --- | --- |
   | `Radar app webhook` | Header Auth | nom `X-Radar-Key`, valeur : un secret aléatoire long |
   | `Airtable PAT (Yamuto)` | Header Auth | nom `Authorization`, valeur `Bearer pat…` |
   | `OpenAI account` | OpenAI | clé API OpenAI |
   | `Supabase Radar` | Supabase API | URL du projet et clé secrète Supabase |

   L’identifiant Airtable OAuth2 de n8n refuse les nœuds *HTTP Request* : utiliser le jeton en en-tête.

2. **Importer** `n8n/Radar-indexation-initiale-n8n-workflow.json`, rattacher les identifiants, l’exécuter une
   fois : il remplit `radar_index` avec les fiches existantes.
3. **Importer** `n8n/Radar-app-qualification-n8n-workflow.json` et rattacher les identifiants.
4. **Vérifier le champ *Path* du nœud Webhook** : à l’import, n8n le remplace par un identifiant aléatoire. Il doit
   valoir `radar-app-idee`.
5. **Publier** le workflow. L’URL de production est `https://<votre-n8n>/webhook/radar-app-idee`.

Si le base ID Airtable ou le projet Supabase diffèrent, corriger les URL des nœuds HTTP (`appUP933Ou2xV0NVV`,
`cugbulziwporqrdhptfl` dans les exports).

## 5. Variables d’environnement

Copier `.env.example` en `.env.local` (local) ou les saisir dans **Vercel > Settings > Environment Variables** :

| Variable | Exemple | Rôle |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | connexion des utilisateurs |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` | suppression d’un compte (RGPD), serveur uniquement |
| `ADMIN_EMAILS` | `pilote@exemple.fr` | e-mails des pilotes, séparés par des virgules |
| `CONTACT_EMAIL` | `contact@exemple.fr` | contact des pages légales |
| `AIRTABLE_TOKEN` | `pat…` | jeton Airtable |
| `AIRTABLE_BASE_ID` | `app…` | base Airtable |
| `AIRTABLE_BACKLOG_TABLE` | `Backlog` | nom de la table |
| `OPENAI_API_KEY` | `sk-…` | assistant de dépôt |
| `OPENAI_MODEL` | `gpt-4o-mini` | modèle de l’assistant |
| `N8N_WEBHOOK_URL` | `https://…/webhook/radar-app-idee` | qualification |
| `N8N_WEBHOOK_HEADER` | `X-Radar-Key` | nom de l’en-tête |
| `N8N_WEBHOOK_SECRET` | secret du point 4.1 | valeur de l’en-tête |

Aucune clé secrète ne doit porter le préfixe `NEXT_PUBLIC_`.

## 6. Lancer et déployer

```bash
npm install
npm run dev      # local : http://localhost:3000
npm run build    # vérification avant déploiement
```

Sur Vercel : importer le dépôt GitHub, framework **Next.js**, renseigner les variables, déployer. Créer ensuite un
compte avec une adresse listée dans `ADMIN_EMAILS` pour obtenir les écrans du pilote.

## 7. Vérifier

1. Se connecter en porteur, déposer une idée proche d’un cas existant : l’assistant signale le cas proche.
2. Créer la fiche : quelques secondes plus tard, `doublon_de`, `score_similarite` et `risque_ia_act_pressenti`
   sont remplis dans Airtable.
3. Se connecter en pilote : la fiche apparaît qualifiée dans le Backlog et le tableau de bord Pilotage.

En cas d’erreur 404 « webhook not registered », le *Path* du webhook a été régénéré ou le workflow n’est pas publié.
