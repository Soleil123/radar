# Script de la soutenance en direct (5 minutes)

Support : `presentation/Radar-presentation.html` (5 slides ; l’annexe sert seulement aux questions) et l’app en
ligne. Touches : **→** avancer, **N** notes, **F** plein écran, **A** animations.

Fil rouge : **Claire**, gestionnaire, a une idée ; **Marc**, pilote du portefeuille IA, doit l’arbitrer.
On raconte ce qu’ils cherchent à faire, jamais le code.

## Avant de commencer

- [ ] Présentation en plein écran sur la slide 1, animations actives.
- [ ] Fenêtre 1 : app connectée avec le **compte porteur** (Claire), sur « Mes idées ».
- [ ] Fenêtre 2, **navigation privée** : app connectée avec le **compte pilote** (Marc), sur « Pilotage ».
- [ ] Idée copiée dans le presse-papiers :
      « J’aimerais qu’une IA trie les mails des adhérents pour les envoyer directement à la bonne équipe. »
- [ ] Notifications du poste coupées, onglets inutiles fermés, une répétition chronométrée faite.

## 1. Contexte · slide 1 · 0:00 → 0:30

> « Je m’appelle Rémi, et voici Radar. Dans une mutuelle, l’IA générative a fait exploser les idées d’usage :
> environ 200 par an. Et l’AI Act impose de savoir quels usages de l’IA on a, et à quel niveau de risque.
> Radar s’adresse à celle qui a l’idée, et au pilote qui doit l’arbitrer. »

## 2. Problème · slide 2 · 0:30 → 1:15

Un clic par phrase.

> « Claire a une idée : faire trier les mails des adhérents par une IA. Elle l’envoie… par mail. Un mois plus
> tard, Marc la retrouve dans un tableur de 47 lignes, à côté d’une idée identique. Entre-temps, un tri de CV a
> démarré sans revue : un cas à haut risque. Et Claire ne sait toujours pas où en est son idée.
> Le pilote trie au lieu d’arbitrer. »

## 3. Solution · slide 3 · 1:15 → 2:00

> « Avec Radar, Claire dépose son idée en parlant. L’assistant lui pose les bonnes questions, la prévient qu’un
> cas proche existe, et rédige la fiche avec elle. À la validation, la fiche est qualifiée automatiquement :
> doublon probable et risque AI Act pressenti. Et Claire suit son idée sur son tableau de bord. »

## 4. Stack · slide 4 · 2:00 → 2:40

Suivre le point orange, une phrase par brique.

> « Une app Next.js sur Vercel, où les droits sont vérifiés côté serveur. OpenAI mène l’entretien et rédige la
> fiche dans un format imposé. Le backlog vit dans Airtable, que le pilote connaît déjà. À chaque dépôt, n8n
> compare l’idée à toutes les autres par le sens, grâce à Supabase, et propose un niveau de risque. »

## 5. Démo en direct · slide 5 (clics 1 à 4) puis l’app · 2:40 → 4:30

Sur la slide 5 : « Voici le parcours, en vrai. » Basculer sur la **fenêtre 1 (Claire)**.

| Temps | Écran | Action | À dire |
| --- | --- | --- | --- |
| 2:45 | Mes idées | Montrer le tableau de bord | « Je suis Claire : mes idées et leur avancement. » |
| 2:55 | Nouvelle idée | Coller l’idée, envoyer | « Je décris mon idée comme à un collègue. » |
| 3:05 | Conversation | Répondre à 2 ou 3 questions, montrer l’alerte de cas proche | « Il me questionne, et me prévient qu’une idée proche existe : CU-001. » |
| 3:30 | Conversation | Cliquer « Rédiger la fiche maintenant » | « Pour gagner du temps, je lui demande de rédiger la fiche. » |
| 3:40 | Fiche à valider | Montrer les 3 blocs et un « (à confirmer) », puis « Créer la fiche » | « Ce qu’il a estimé est signalé “à confirmer” : je garde la main. » |
| 3:55 | Fiche créée | Montrer doublon et risque | « Quelques secondes plus tard : doublon avec CU-001 et risque AI Act pressenti. » |

Basculer sur la **fenêtre 2 (Marc)**.

| Temps | Écran | Action | À dire |
| --- | --- | --- | --- |
| 4:05 | Pilotage | Montrer les tuiles et « À arbitrer en priorité » | « Je suis Marc : fiches qualifiées, cas à risque, doublons, d’un coup d’œil. » |
| 4:15 | Backlog | Rechercher « mails », cocher la fiche de Claire et CU-001, statut « En cours », Appliquer | « Je regroupe les deux idées et je lance le sujet, en un clic. » |
| 4:25 | Fenêtre 1 | Recharger « Mes idées » | « Et Claire voit son idée passer “En cours”. » |

**Réponses courtes pour l’entretien :**

- Qui fait ce tri aujourd’hui ? « L’accueil, environ 400 mails par jour, à la main. »
- Qui en profite ? « L’accueil et les équipes destinataires : prestations, cotisations, réclamations. »
- Quelles données ? « Le texte des mails ; certains mentionnent des informations de santé. »

**Si quelque chose rame ou casse** : le dire en une phrase et continuer. Si la qualification n’arrive pas,
ouvrir la fiche **CU-029**, déjà qualifiée comme doublon de CU-001, puis passer à la vue de Marc.
Ne jamais ouvrir le code ni n8n.

## 6. Résultats, limites, suite · slide 5 (clics 5 et 6) · 4:30 → 5:00

> « Sur 30 cas fictifs : les 2 doublons et les 2 cas à haut risque sont détectés, en moins de 5 secondes.
> Les limites : des données fictives, un seuil à recalibrer sur de vraies idées, et un classement AI Act qui
> reste un avis validé par un humain. La suite : mesurer le délai d’arbitrage, notifier le porteur, puis un vrai
> pilote après revue conformité.
> Avec Radar, Marc arbitre, et Claire suit son idée. Merci, j’attends vos questions. »

## Questions du jury

Ouvrir l’**annexe** (touche **Fin**) : six difficultés avec ce qui a été fait et la leçon tirée.
Détails supplémentaires dans `docs/difficultes.md`.
