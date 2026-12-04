# Difficultés rencontrées et solutions

| Difficulté | Ce qui a été fait | Leçon |
| --- | --- | --- |
| **Softr** : l’API ne crée ni pages ni blocs, et le builder a monté une app sur la mauvaise base | Bascule vers une app Next.js codée avec l’IA et déployée sur Vercel | Changer d’outil vite plutôt que forcer |
| **Faux doublon** à 0,785 entre une idée de tarification et une de scoring santé | Tests sur le jeu de données, seuil relevé de 0,78 à 0,80 ; les 2 vrais doublons restent détectés (0,84 et 0,90) | Calibrer sur des cas concrets |
| **Doublons** pas toujours signalés par le modèle pendant la conversation | Double contrôle : comparaison de mots dans l’app, puis recherche sémantique pgvector dans n8n | Ne pas tout confier au LLM |
| **L’agent annonçait « voici le PRD »** sans jamais l’envoyer | Le serveur détecte l’annonce et relance l’appel en exigeant la fiche ; bouton « Rédiger la fiche maintenant » | Vérifier la sortie, pas la promesse du modèle |
| **Menu non mis à jour** après la connexion (toujours « Se connecter ») | La navigation côté client gardait l’en-tête : rechargement complet après connexion et déconnexion | Tester chaque rôle de bout en bout |
| **Webhook n8n en 404** après chaque import | n8n régénère le *Path* du webhook : remis à `radar-app-idee` et workflow republié | Documenter les pièges de l’outil |
| **Identifiant Airtable OAuth2** refusé dans les nœuds HTTP de n8n | Jeton d’accès personnel passé en en-tête | Lire les limites des intégrations |
| **Offres gratuites** : pas d’API n8n en essai, protection Vercel, droits Airtable | Configuration dans les interfaces, droits revus | Lire les limites du plan avant de concevoir |
| **Classement AI Act instable** sur un cas limite | Niveau présenté comme « pressenti », validation humaine | Afficher l’incertitude plutôt que la cacher |
| **Clés API** partagées pendant le développement | Secrets uniquement côté serveur, renouvellement avant la soutenance | Hygiène des secrets dès le départ |
