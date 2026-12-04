# Radar · registre des cas d’usage IA

Projet final de la formation Le Wagon **AI Product Builder** (décembre 2026), par Rémi Cornet.

Dans une mutuelle, les idées d’usage de l’IA arrivent en vrac, souvent en double, et sans premier avis sur leur
risque au sens de l’AI Act. **Radar** transforme chaque idée en fiche exploitable :

1. le **porteur** décrit son idée à un assistant qui lui pose 6 à 8 questions et rédige avec lui le **PRD** et la
   **mesure de valeur** ;
2. un workflow **n8n** qualifie la fiche en moins de 5 secondes : recherche de **doublons** par similarité
   sémantique et **pré-classement AI Act** justifié ;
3. le **pilote** du portefeuille arbitre dans un backlog filtrable, un Kanban et un tableau de bord d’indicateurs.

> **Données fictives uniquement.** Le classement AI Act est indicatif et ne remplace pas l’analyse de la conformité.

Démo en ligne : <https://radar-cas-usage-ia-le-wagon4.vercel.app>

## Livrables du projet (pour le jury)

| Livrable | Lien |
| --- | --- |
| **PRD** (PDF) | [livrables/Batch6-RemiCornet-PRD.pdf](livrables/Batch6-RemiCornet-PRD.pdf) |
| **Présentation** (5 slides + annexe, PDF) | [livrables/Batch6-RemiCornet-Presentation.pdf](livrables/Batch6-RemiCornet-Presentation.pdf) |
| **Site en ligne** | <https://radar-cas-usage-ia-le-wagon4.vercel.app> (créer un compte pour déposer une idée en tant que porteur) |
| **Démo** | présentée en direct pendant la soutenance ; déroulé dans [docs/script-soutenance.md](docs/script-soutenance.md) |
| **Code et documentation** | ce dépôt : voir [Documentation](#documentation) |

Les versions interactives du PRD et de la présentation (animations, notes) sont dans `presentation/` : les
télécharger et les ouvrir dans un navigateur.

## Fonctionnalités

| Rôle | Ce qu’il peut faire |
| --- | --- |
| **Porteur** (tout compte confirmé) | Déposer une idée en conversant avec l’assistant ; relire et corriger la fiche avant de la créer ; être prévenu d’un cas proche ; suivre l’avancement de ses idées ; exporter ses données et supprimer son compte |
| **Pilote** (e-mails listés dans `ADMIN_EMAILS`) | En plus : tableau de bord **Pilotage** ; **Backlog** filtrable avec sélection multiple et actions groupées (statut, requalification n8n, remise « à traiter », export CSV) ; **Kanban** ; **import CSV** ; toutes les fiches et l’e-mail du porteur |

Les droits sont vérifiés côté serveur à chaque page et à chaque action. Une fiche d’un autre porteur répond
« page introuvable » pour ne pas révéler son existence.

## Stack

| Brique | Rôle |
| --- | --- |
| [Next.js 16](https://nextjs.org) (App Router, server actions) sur [Vercel](https://vercel.com) | Interface, règles d’accès, appels à l’assistant ; aucun secret côté navigateur |
| [Supabase](https://supabase.com) | Comptes et sessions ; index vectoriel `pgvector` des fiches |
| [Airtable](https://airtable.com) | Backlog des cas d’usage, source de vérité lisible par le métier |
| [OpenAI](https://platform.openai.com) | Entretien et rédaction de la fiche (`gpt-4o-mini`, JSON strict) ; embeddings (`text-embedding-3-small`) ; pré-classement AI Act |
| [n8n Cloud](https://n8n.io) | Workflow de qualification déclenché à chaque dépôt |

```mermaid
flowchart LR
  P[Porteur] -->|conversation| A[App Next.js<br/>Vercel]
  A <-->|entretien, fiche JSON| O[(OpenAI)]
  A -->|crée la fiche| T[(Airtable<br/>Backlog)]
  A -->|webhook + clé secrète| N[n8n<br/>qualification]
  N -->|relit la fiche| T
  N -->|embedding, AI Act| O
  N <-->|match_radar, seuil 0,80| S[(Supabase<br/>pgvector)]
  N -->|doublon, score, risque| T
  A <-->|comptes| S
  PI[Pilote] -->|backlog, Kanban, pilotage| A
```

## Documentation

| Document | Contenu |
| --- | --- |
| [docs/installation.md](docs/installation.md) | Installer et déployer pas à pas : Supabase, Airtable, OpenAI, n8n, Vercel |
| [docs/architecture.md](docs/architecture.md) | Flux, modèle de données, sécurité, garde-fous de l’IA, choix techniques |
| [docs/guide-utilisateur.md](docs/guide-utilisateur.md) | Utiliser Radar en tant que porteur ou pilote |
| [docs/difficultes.md](docs/difficultes.md) | Difficultés rencontrées pendant le projet et solutions retenues |
| [docs/script-soutenance.md](docs/script-soutenance.md) | Script de la soutenance en direct (5 minutes, démo minutée) |
| [presentation/Radar-PRD.html](presentation/Radar-PRD.html) | PRD complet (à ouvrir dans un navigateur après téléchargement) |
| [presentation/Radar-presentation.html](presentation/Radar-presentation.html) | Présentation de la soutenance : ← → pour avancer, N notes, F plein écran, A animations |

## Démarrage rapide

```bash
npm install
cp .env.example .env.local   # puis remplir les variables (voir docs/installation.md)
npm run dev                  # http://localhost:3000
```

Sans `OPENAI_API_KEY`, l’assistant est désactivé ; sans `N8N_WEBHOOK_URL`, les fiches sont créées sans
qualification automatique.

## Structure du dépôt

```text
app/                 pages et server actions (App Router)
  actions.ts         toutes les actions serveur (dépôt, statut, actions groupées, import…)
  backlog/           backlog du pilote, export CSV
  pilotage/          tableau de bord d’indicateurs
  idees/nouvelle/    conversation avec l’assistant
  fiches/[recId]/    détail d’une fiche
  kanban/ import/ compte/ auth/   autres écrans
components/          composants d’interface (chat, sélection multiple, formulaires…)
lib/                 accès Airtable, assistant OpenAI, appel n8n, authentification, types
n8n/                 exports des workflows (qualification, indexation initiale)
supabase/            script SQL de l’index vectoriel
presentation/        PRD et présentation (HTML)
docs/                documentation
```

## RGPD et accessibilité

- **RGPD** : données minimales (e-mail et identifiant de compte) ; conversations non conservées ; seuls le texte
  de la conversation et les titres du backlog partent chez OpenAI ; pages « Données personnelles » et « Mentions
  légales » ; export JSON et suppression du compte depuis « Mon compte » ; cookies de session uniquement.
- **Accessibilité (RGAA 4.1)** : lien d’évitement, hiérarchie de titres, étiquettes visibles, contrastes d’au
  moins 5,8:1, cibles de 44 px, statuts jamais signalés par la seule couleur, alternative clavier au glisser-déposer
  du Kanban, respect de « réduire les animations ». Déclaration : **non conforme** tant qu’aucun audit n’a été
  réalisé.

## Limites connues

- Seuil de similarité (0,80) calibré sur 30 cas fictifs seulement.
- Le classement AI Act peut varier d’un passage à l’autre sur les cas limites : il reste à valider par un humain.
- L’essai n8n Cloud est limité dans le temps ; les workflows sont exportés dans `n8n/`.
