# Script de la vidéo de démo (challenge Kitt « Pitch Deck & Video Demo »)

Durée visée : **7 minutes** (10 minutes au maximum). Support : `presentation/Radar-presentation.html`
(5 slides, annexe non montrée) et l’app en ligne. Enregistrement : Loom ou équivalent, écran entier + micro.

Fil rouge : **Claire**, gestionnaire, a une idée ; **Marc**, pilote du portefeuille IA, doit l’arbitrer.
On raconte ce qu’ils cherchent à faire, jamais le code.

## Avant d’enregistrer

- [ ] Présentation ouverte en plein écran (touche **F**), sur la slide 1. Animations actives (touche **A** si besoin).
- [ ] Fenêtre 1 : app connectée avec le **compte porteur** (Claire), sur « Mes idées ».
- [ ] Fenêtre 2, **navigation privée** : app connectée avec le **compte pilote** (Marc), sur « Pilotage ».
- [ ] Idée copiée dans le presse-papiers :
      « J’aimerais qu’une IA trie les mails des adhérents pour les envoyer directement à la bonne équipe. »
- [ ] Réponses préparées (ci-dessous), notifications du poste coupées, onglets inutiles fermés.
- [ ] Une répétition complète, chronomètre en main.

## 1. Contexte · slide 1 · 0:00 → 0:40

> « Je m’appelle Rémi, et voici Radar. Dans une mutuelle, depuis l’arrivée de l’IA générative, les idées d’usage
> de l’IA se multiplient dans tous les métiers : on parle de 200 idées par an. Et l’AI Act impose maintenant de
> savoir quels usages de l’IA on a, et à quel niveau de risque. Radar s’adresse à deux personnes : celle qui a
> l’idée, et le pilote qui doit l’arbitrer. »

## 2. Problème · slide 2 · 0:40 → 1:40

Avancer clic par clic sur l’histoire.

> « Prenons Claire, gestionnaire. Lundi, elle a une idée : faire trier par une IA les mails des adhérents. Elle
> l’envoie… par mail. Un mois plus tard, Marc, le pilote, la retrouve dans un tableur de 47 lignes, et découvre
> qu’une autre équipe a proposé la même chose. Entre-temps, une idée de tri de CV a démarré sans revue : c’est un
> cas à haut risque au sens de l’AI Act. Et Claire ne sait toujours pas où en est son idée.
> Le problème : les idées arrivent en vrac, en double, sans avis de risque. Le pilote trie au lieu d’arbitrer. »

## 3. Solution · slides 3 et 4 · 1:40 → 3:00

Slide 3, clic par clic sur les 4 étapes :

> « Avec Radar, Claire dépose son idée en parlant. Un assistant lui pose les bonnes questions et la prévient
> qu’un cas proche existe déjà. Il rédige avec elle une fiche complète : le problème, la solution, les
> indicateurs de valeur. Dès qu’elle valide, la fiche est qualifiée automatiquement : doublon probable et risque
> AI Act pressenti. Et Claire suit l’avancement sur son tableau de bord. »

Slide 4, en suivant le point orange de gauche à droite (une phrase par brique, pas plus) :

> « Côté technique : une app Next.js sur Vercel, où tous les droits sont vérifiés côté serveur. OpenAI mène
> l’entretien et rédige la fiche dans un format imposé. Le backlog vit dans Airtable, que le pilote connaît déjà.
> À chaque dépôt, un workflow n8n compare l’idée à toutes les autres par le sens, grâce à Supabase, et propose un
> niveau de risque. Le tout en moins de 5 secondes. »

## 4. Preuve : la démo · slide 5 puis l’app · 3:00 → 6:00

Montrer la slide 5 (clics 1 à 4) en une phrase : « Voici le parcours que je vais vous montrer, en vrai. »
Puis basculer sur la **fenêtre 1 (Claire)**.

| Temps | Écran | Action | À dire |
| --- | --- | --- | --- |
| 3:10 | Mes idées | Montrer le tableau de bord | « Je suis Claire. Ici, je vois mes idées et où elles en sont. » |
| 3:20 | Nouvelle idée | Coller l’idée, envoyer | « Je décris mon idée comme à un collègue. » |
| 3:30 | Conversation | Répondre aux questions (réponses ci-dessous) | « L’assistant me questionne sur ce qui manque : qui fait ce tri aujourd’hui, combien de mails… » |
| 4:00 | Conversation | Montrer l’alerte de cas proche | « Il me prévient qu’une idée proche existe déjà : CU-001. Je continue, la mienne précise le besoin. » |
| 4:20 | Fiche à valider | Parcourir les 3 blocs, montrer un « (à confirmer) » | « Il a rédigé la fiche avec moi. Ce qu’il a estimé est signalé “à confirmer” : je garde la main. » |
| 4:40 | Fiche créée | Cliquer « Créer la fiche », attendre la qualification | « Quelques secondes plus tard : doublon probable avec CU-001, et le risque AI Act pressenti, justifié. » |

Basculer sur la **fenêtre 2 (Marc)**.

| Temps | Écran | Action | À dire |
| --- | --- | --- | --- |
| 5:00 | Pilotage | Montrer les tuiles, puis « À arbitrer en priorité » | « Je suis Marc. D’un coup d’œil : les fiches qualifiées, les cas à risque élevé, les doublons. » |
| 5:20 | Backlog | Rechercher « mails », cocher la fiche de Claire et CU-001, statut « En cours », Appliquer | « Je regroupe les deux idées et je lance le sujet, en un clic pour les deux. » |
| 5:40 | Fenêtre 1 | Recharger « Mes idées » | « Et Claire voit son idée passer “En cours”, sans avoir relancé personne. » |

**Réponses préparées pour l’entretien** (adapter si l’assistant pose d’autres questions) :

- Qui fait ce tri aujourd’hui ? « L’accueil, environ 400 mails par jour, triés à la main. »
- Qui en profite ? « L’accueil, et les équipes qui reçoivent les mails plus vite : prestations, cotisations, réclamations. »
- Quelles données ? « Le texte des mails des adhérents ; certains peuvent mentionner des informations de santé. »
- Comment saurez-vous que ça marche ? « Plus de 90 % des mails envoyés à la bonne équipe, et un délai de première réponse divisé par deux. »
- Si l’assistant tarde à rédiger la fiche : cliquer « Rédiger la fiche maintenant ».

**Si quelque chose rame ou casse** : le dire en une phrase et continuer. Par exemple « la qualification prend
quelques secondes de plus que d’habitude ». Si elle n’arrive pas, ouvrir la fiche **CU-029**, déjà qualifiée
comme doublon de CU-001, et poursuivre avec la vue de Marc. Ne jamais ouvrir le code ni n8n.

## 5. Résultats, limites et suite · slide 5 (clics 5 et 6) · 6:00 → 7:00

Clic 5, les résultats :

> « Sur notre jeu de test de 30 cas fictifs : les 2 quasi-doublons volontaires sont détectés, sans faux doublon
> une fois le seuil calibré ; les 2 cas à haut risque, tri de CV et tarification santé, sont signalés ; et la
> qualification prend moins de 5 secondes. »

Clic 6, les limites puis la suite :

> « Les limites, maintenant. Radar n’a été testé que sur 30 cas fictifs : le seuil devra être recalibré sur de
> vraies idées. Le classement AI Act varie parfois sur les cas limites : c’est pour ça qu’il reste un avis, validé
> par un humain. Et l’essai n8n est limité dans le temps.
> La suite : mesurer le délai d’arbitrage, notifier le porteur à chaque étape, recalibrer sur 100 idées réelles,
> puis une revue conformité et un audit d’accessibilité avant un vrai pilote.
> Avec Radar, Marc arbitre au lieu de trier, et Claire suit son idée. Merci. »

## Après l’enregistrement

- Couper les silences de début et de fin, vérifier le son.
- Titre de la vidéo : « Radar · le radar des cas d’usage IA · démo ».
- Partager le lien dans « Project Submission » sur Kitt.
