# Guide d’utilisation

## Porteur d’idée

### Créer un compte

**S’inscrire** avec son e-mail, confirmer l’adresse via le lien reçu, puis se connecter. L’accueil affiche
**Mes idées** et leur avancement : Déposée, Qualifiée, En cours ou Rejetée, Livrée.

### Déposer une idée

1. **Nouvelle idée** : décrire son idée en une ou deux phrases, comme on l’expliquerait à un collègue.
2. L’assistant pose 6 à 8 questions (problème, utilisateurs, contournement actuel, données, bénéfice attendu…).
   Répondre simplement ; « je ne sais pas » est une réponse acceptée.
3. Si un cas proche existe déjà au backlog, l’assistant le signale : on peut continuer si l’idée est différente.
4. L’assistant propose la **fiche** en trois parties : le problème, la solution, le cadre (KPI, garde-fou,
   risques). Les valeurs qu’il a estimées sont surlignées « (à confirmer) ».
5. Corriger en écrivant dans la conversation, puis **Créer la fiche**. Si la fiche tarde, le bouton
   **Rédiger la fiche maintenant** apparaît après 3 réponses.

Ne pas saisir de données personnelles (noms d’adhérents, données de santé…) dans la conversation.

### Suivre et modifier

Une fiche reste modifiable tant qu’elle est au statut **Idée**. Quelques secondes après la création, elle affiche
le doublon probable et le risque AI Act pressenti.

### Mes données

**Mon compte** permet d’exporter ses données (JSON) et de supprimer son compte. Les fiches encore au statut
« Idée » sont supprimées, les autres sont anonymisées.

## Pilote du portefeuille

Les comptes dont l’e-mail figure dans `ADMIN_EMAILS` voient en plus les menus **Pilotage**, **Backlog**,
**Kanban** et **Import**.

### Pilotage

Tuiles d’indicateurs (fiches, part qualifiée, risque élevé, doublons, dépôts avec PRD, livrées), avancement par
statut, répartition des risques AI Act, répartition par domaine, dépôts sur 6 mois et liste **À arbitrer en
priorité**.

### Backlog

- **Filtrer** par recherche, domaine, statut, risque, traitement, doublons, présence d’un PRD.
- **Sélectionner** des fiches avec les cases à cocher (la case d’en-tête sélectionne toutes les lignes affichées).
- **Appliquer** une action à la sélection :
  - changer le statut ;
  - relancer la qualification n8n (20 fiches au plus par lot) ;
  - remettre « à traiter » ;
  - **exporter** la sélection en CSV (ouvrable dans Excel, sans e-mail des porteurs).

Les filtres sont conservés après l’action.

### Kanban

Faire glisser une carte d’une colonne à l’autre pour changer son statut, ou utiliser la liste « Déplacer vers… » de la
carte (accessible au clavier).

### Import

Charger un CSV (séparateur virgule ou point-virgule) avec au moins les colonnes `id`, `titre`, `description`.
Les colonnes inconnues sont signalées et ignorées.

## Lire la qualification

- **Doublon probable** : identifiant du cas le plus proche et score de similarité (de 0 à 1). Au-dessus de 0,80,
  les deux idées décrivent probablement le même besoin ; au pilote de trancher.
- **Risque AI Act pressenti** : minimal, limité (obligation de transparence), haut risque à instruire ou
  inacceptable à instruire, avec une justification. C’est un premier avis, pas une décision de conformité.
