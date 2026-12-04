# Radar · cas d’usage IA

Application du projet final (formation Le Wagon *AI Product Builder*). Un porteur d’idée métier dépose un
cas d’usage IA en discutant avec un assistant qui rédige avec lui le **PRD** et la **mesure de valeur**. Il suit
ensuite l’avancement de ses idées sur son tableau de bord. Le pilote du portefeuille voit tout le Backlog.
**Données fictives uniquement.**

## Rôles

| Rôle | Qui | Accès |
| --- | --- | --- |
| Porteur | tout compte confirmé | son tableau de bord, le dépôt d’idée, ses fiches (modifiables tant qu’elles sont au statut « Idée »), son compte |
| Pilote (admin) | e-mails listés dans `ADMIN_EMAILS` | en plus : Backlog filtrable, Kanban, import CSV, toutes les fiches, changement de statut, e-mail du porteur |

Les droits sont vérifiés côté serveur à chaque page et à chaque action. Une fiche d’un autre porteur répond
« page introuvable » pour ne pas révéler son existence.

## Dépôt qualifié par le porteur (méthode du cours « AI Product Strategy »)

L’assistant (OpenAI, appelé côté serveur, sortie JSON stricte) mène un entretien de 6 à 8 questions, puis
affiche une fiche à valider ou à corriger :

- **PRD** : problème, utilisateurs cibles et contexte, contournement actuel, pourquoi maintenant, hypothèse de
  valeur, contraintes, rôle de l’IA, rôle stratégique de l’IA, parcours cible, risques, hors périmètre ;
- **Mesure de la valeur** : North Star, 2 ou 3 KPI produit (mesure, méthode, valeur actuelle, cible),
  2 ou 3 KPI IA (taux de réussite, escalade, latence p95, coût par tâche), garde-fou, gain estimé.

Les valeurs estimées par l’assistant sont marquées « (à confirmer) ». Un cas proche du Backlog est signalé
pendant la conversation, par le modèle et par une comparaison de mots indépendante du modèle.
« Créer la fiche » enregistre tout dans Airtable (`prd`, `mesure_valeur`, `north_star`, `porteur_id`,
`porteur_email`), puis appelle n8n.

## Qualification par n8n

Importer `n8n/Radar-app-qualification-n8n-workflow.json` dans n8n. Identifiants attendus : `Radar app webhook`
(*Header Auth*, en-tête `X-Radar-Key`), `Airtable PAT (Yamuto)` (*Header Auth* ; l’identifiant Airtable OAuth2 refuse
les nœuds HTTP), `OpenAI account` (*OpenAI*) et `Supabase Radar` (*Supabase API*, projet `cugbulziwporqrdhptfl`).
**Après un import ou un copier-coller, vérifier le champ *Path* du webhook** : n8n le remplace par un identifiant
aléatoire ; il doit valoir `radar-app-idee`. Publier, puis renseigner `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_HEADER` et
`N8N_WEBHOOK_SECRET` dans Vercel. Le workflow relit la fiche dans Airtable, cherche les voisins dans `radar_index` (`match_radar`, seuil
0,80, calibré sur les 30 cas de test), propose le pré-classement IA Act indicatif, met à jour la fiche (`traitement` = Traité) et l’indexe.
L’index doit avoir été rempli une première fois avec le workflow d’indexation initiale.

## RGPD

- Minimisation : e-mail et identifiant de compte uniquement ; conversations non conservées ; à OpenAI ne sont
  transmis que le texte de la conversation et les titres du Backlog.
- Pages « Données personnelles » (finalités, base légale, durées, sous-traitants, transferts, droits) et
  « Mentions légales » ; seulement des cookies de session (pas de bandeau nécessaire).
- « Mon compte » : export JSON des données (accès et portabilité) et suppression du compte (fiches anonymisées,
  ou supprimées si encore au statut « Idée »).

## Accessibilité (RGAA 4.1)

Titre unique par page, lien d’évitement, zones principales, hiérarchie de titres, étiquettes visibles et aides
associées, messages annoncés et focalisés, contrastes vérifiés (au moins 5,8:1 pour le texte), cibles de 44 px,
statuts jamais signalés par la seule couleur, alternative clavier au glisser-déposer du Kanban, respect de
« réduire les animations ». Déclaration d’accessibilité : **non conforme** tant qu’aucun audit n’a été réalisé.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis remplir
npm run dev
```
