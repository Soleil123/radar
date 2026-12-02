# Radar · cas d’usage IA

Application web du projet final (module 3 de la formation Le Wagon *AI Product Builder*).
Une idée de cas d’usage IA saisie par un métier devient une fiche du Backlog. Le pilote du
portefeuille la suit ensuite dans une liste filtrable et un Kanban.
**Données fictives uniquement.**

## Fonctions

- **Assistant de dépôt** : le porteur décrit son idée à un chatbot (OpenAI, appelé côté serveur) qui pose
  4 à 6 questions (problème, objectif, données, bénéficiaires, gain, domaine), signale un cas proche
  parmi les titres du Backlog, puis affiche un récapitulatif à valider ou corriger. « Créer la fiche »
  remplit aussi `objectif`, `donnees_concernees` et `beneficiaires`. Sans `OPENAI_API_KEY`, la page
  bascule sur le formulaire. Limites : 14 messages par conversation, 1 500 caractères par message.
- **Formulaire classique** (`/idees/nouvelle?mode=formulaire`) : titre, description et domaine. La fiche est créée dans Airtable avec le
  prochain ID libre (`CU-031`…), le statut `Idée` et le traitement `À traiter`.
- **Qualification IA (optionnelle)** : après la création, l’app appelle le webhook n8n
  `radar-softr-idee` avec le même message que Softr (`record_id`, `titre`, `description`, `domaine`).
  Le workflow structure la fiche, cherche les doublons dans Supabase (`match_radar`), propose le
  pré-classement IA Act et enrichit la même ligne Airtable. Le bouton « Lancer la qualification IA »
  de chaque fiche relance l’appel.
- **Backlog** : tableau filtrable (recherche, domaine, statut, niveau IA Act, traitement, doublons).
- **Kanban** : colonnes Idée, En cours, Livré et Rejeté. On déplace une carte par glisser-déposer
  ou avec la liste « Déplacer vers ». Le statut est écrit dans Airtable.
- **Fiche** : objectif, données concernées, bénéficiaires, justification IA Act, lien vers le doublon
  probable et score de similarité. Modification du titre, de la description, du domaine et du statut.
- **Import CSV** : même format que `Radar-cas-usage-fictifs.csv`. Les ID déjà présents sont ignorés,
  donc réimporter le fichier ne crée pas de doublon.
- **Accueil** : indicateurs (fiches, à traiter, haut risque, doublons) et trajet d’une idée.

Le pré-classement IA Act est indicatif. Il doit être validé par la conformité et n’a pas valeur
d’avis juridique.

## Architecture

| Brique | Rôle |
| --- | --- |
| Next.js (Vercel) | Interface et actions serveur |
| Airtable `Backlog` | Source de vérité des fiches |
| Supabase (projet Radar) | Connexion des utilisateurs ; l’index `radar_index` reste piloté par n8n |
| n8n | Qualification IA (OpenAI + recherche des voisins dans Supabase) |

Le jeton Airtable et le secret du webhook n8n sont des variables d’environnement **côté serveur**.
Ils ne sont jamais envoyés au navigateur.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev
```

Variables : voir `.env.example`. Sans `N8N_WEBHOOK_URL`, l’app fonctionne sans IA et les fiches
restent « À traiter ».

Dans Supabase → Authentication → URL Configuration, ajouter `http://localhost:3000/**` et l’URL
Vercel aux URL de redirection.
