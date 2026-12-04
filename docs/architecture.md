# Architecture

## Vue d’ensemble

Radar sépare trois responsabilités :

- **l’application** (Next.js sur Vercel) porte l’interface, les droits et l’entretien avec l’assistant ;
- **Airtable** reste la source de vérité du backlog, lisible et corrigeable par le métier ;
- **n8n** qualifie chaque fiche (doublons et risque), de façon visible et modifiable sans toucher au code.

Supabase sert à deux choses distinctes : l’authentification des utilisateurs et l’index vectoriel `radar_index`.

## Flux d’un dépôt

```mermaid
sequenceDiagram
  actor P as Porteur
  participant A as App (Vercel)
  participant O as OpenAI
  participant T as Airtable
  participant N as n8n
  participant S as Supabase pgvector
  P->>A: décrit son idée
  loop 6 à 8 questions
    A->>O: conversation + titres du backlog
    O-->>A: question suivante ou fiche (JSON strict)
  end
  A-->>P: fiche à relire (PRD, mesure de valeur, cas proche)
  P->>A: « Créer la fiche »
  A->>T: crée la fiche (statut Idée, À traiter)
  A->>N: POST /webhook/radar-app-idee (en-tête X-Radar-Key)
  N->>T: relit la fiche
  N->>O: embedding text-embedding-3-small
  N->>S: match_radar (seuil 0,80)
  N->>O: pré-classement AI Act justifié
  N->>T: doublon_de, score, risque, Traité
  N->>S: indexe la fiche
  N-->>A: résultat (moins de 5 s)
```

## Modèle de données

**Airtable `Backlog`** : une ligne par cas d’usage. Champs saisis (titre, description, domaine, objectif, données,
bénéficiaires), champs rédigés par l’assistant (`prd`, `mesure_valeur`, `north_star`), champs de suivi (`statut`,
`traitement`, `porteur_id`, `porteur_email`) et champs écrits par n8n (`doublon_de`, `score_similarite`,
`risque_ia_act_pressenti`, `justification_ia_act`). Détail dans [installation.md](installation.md#3-airtable--le-backlog).

**Supabase `radar_index`** : `airtable_record_id` (clé), `id_metier`, `titre`, `embedding vector(1536)`,
`indexe_le`. Aucune donnée personnelle. Sécurité par ligne activée sans politique publique : seule la clé serveur
de n8n y accède.

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `lib/auth.ts` | utilisateur courant, `requireUser`, `requireAdmin`, règle « un porteur ne voit que ses fiches » |
| `lib/airtable.ts` | lecture, création, modification unitaire et par lots de 10, import, effacement d’un porteur |
| `lib/assistant.ts` | prompt, schéma JSON de la fiche, appel OpenAI, relance forcée, comparaison de titres |
| `lib/n8n.ts` | appel du webhook de qualification |
| `app/actions.ts` | server actions : conversation, création, statut, actions groupées, import, compte |
| `app/backlog/export/route.ts` | export CSV du pilote (formules neutralisées) |
| `components/assistant-chat.tsx` | conversation et fiche à relire |
| `components/selection-backlog.tsx` | sélection multiple et barre d’actions du backlog |

## Sécurité

- Clés API uniquement côté serveur (server actions et routes) ; aucune variable secrète en `NEXT_PUBLIC_`.
- Rôles vérifiés à chaque page et action ; une fiche d’autrui répond 404.
- Identifiants validés avant tout appel Airtable : fiches (`rec` + 14 caractères), utilisateurs (UUID) dans les filtres.
- Webhook n8n protégé par un en-tête secret ; message validé à l’entrée du workflow.
- Export CSV : les cellules commençant par `=`, `+`, `-` ou `@` sont neutralisées (injection de formules).
- Conversation bornée : 20 messages de 1 500 caractères au plus ; requalification groupée limitée à 20 fiches.

## Garde-fous de l’IA

| Risque | Garde-fou |
| --- | --- |
| Chiffres inventés | Valeurs non fournies par le porteur marquées « (à confirmer) » et surlignées ; relecture avant création |
| Fiche jamais rédigée | Si le modèle annonce la fiche sans la fournir, ou après 8 réponses, le serveur relance en l’exigeant ; bouton « Rédiger la fiche maintenant » |
| Doublon manqué | Comparaison de mots dans l’app pendant la conversation, puis recherche sémantique dans n8n |
| Faux doublon | Seuil 0,80 calibré sur le jeu de test ; score affiché au pilote |
| Mauvais classement AI Act | Niveau « pressenti » avec justification ; niveaux élevés « à instruire » par la conformité |

## Résultats des tests (données fictives)

| Test | Résultat |
| --- | --- |
| Quasi-doublons volontaires | 2/2 : CU-029 ↔ CU-001 (0,838), CU-030 ↔ CU-017 (0,901) |
| Faux doublon | CU-009 ↔ CU-010 à 0,785, écarté par le seuil de 0,80 |
| Cas à haut risque | 2/2 : CU-014 et CU-009 |
| Délai de qualification | 3,8 à 4,8 s |

## Choix techniques

| Choix | Raison | Alternative écartée |
| --- | --- | --- |
| Next.js + Vercel | Rôles et secrets côté serveur, app codée avec l’IA, déploiement simple | Softr : l’API ne crée ni pages ni blocs |
| Airtable | Vue tableur familière pour le pilote, import de l’historique | Tout dans Supabase : moins accessible au métier |
| Supabase | Authentification et pgvector dans la même base gratuite | Base vectorielle dédiée : un service de plus |
| n8n | Qualification lisible et modifiable sans code | Tout coder dans l’app |
| OpenAI | Sortie JSON strict, embeddings peu coûteux | Modèle local : impossible sans droits administrateur |
