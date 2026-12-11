# loyers-V3-2
# Gestion Loyers v3.2 : synchronisation de 2 téléphones, jour limite de paiement et clôture de l'historique

Deux rôles :

| | Administrateur | Encaisseur |
|---|---|---|
| Voir locataires, loyers dus, paiements | oui | oui |
| Encaisser, créer un reçu, relancer | oui | oui |
| Annuler un encaissement (motif obligatoire) | tous | **uniquement les siens** |
| Rétablir un encaissement annulé, supprimer définitivement | oui | non |
| Ajouter / modifier / supprimer un locataire | oui | non |
| Modifier un paiement | oui | non |
| Dépenses, rapports, **caution, notes** | oui | non (cachés **et** refusés par le serveur) |
| Réglages du bailleur, sauvegarde | oui | non |

Les droits sont appliqués par le serveur (fichier `firestore.rules`). Depuis la v3.1, le serveur vérifie aussi le **contenu** de chaque paiement créé par l'encaisseur (format du mois et de la date, montant, mode de paiement, tailles, numéro de reçu en `C`), et la caution et les notes sont dans une collection réservée à l'administrateur.

## Nouveautés de la v3.2

**Mise à jour depuis la v3.1 : remplacez simplement les fichiers (sauf votre `firebase-config.js`). Les règles Firestore ne changent pas : inutile de les republier.**

**Jour limite de paiement**
- Chaque locataire peut avoir un **jour limite** (1 à 28) dans sa fiche, et vous pouvez en fixer un par défaut dans **Réglages**.
- Avant ce jour, le loyer du mois est **« À venir »** (pastille neutre, ○ dans le calendrier) et ne compte **pas en retard** : ni dans « Arriérés cumulés », ni dans le filtre « En retard », ni dans les relances WhatsApp.
- Sans jour limite, le comportement reste celui d'avant (en retard dès le 1er du mois).

**Clôture de l'historique ancien (Réglages → Historique ancien)**
- Le service gratuit de Firebase limite les lectures (50 000 par jour). Chaque ouverture recharge tous les paiements : avec les années, cela finirait par dépasser la limite.
- La clôture d'une année passée **n'efface rien** : les reçus restent dans Firebase. L'application cesse seulement de les recharger, et conserve dans chaque locataire les **totaux par mois**. Soldes, statuts par mois, retards, « encaissé » et rapports annuels restent **identiques** (vérifié par test sur des données aléatoires).
- Les reçus archivés ne s'affichent plus (mention « 📦 archivés » sur la fiche du locataire et dans le rapport de l'année). Il n'est plus possible de saisir un paiement daté avant la date de clôture.
- **La clôture est réversible** : « Annuler la clôture » recharge tous les reçus.
- Avant de clôturer : **exportez une sauvegarde** (obligatoire, l'application le vérifie) et conservez le fichier.
- Quand l'utiliser : pas avant plusieurs années d'historique (voir Réglages : nombre de paiements chargés). Une clôture ne concerne que les années entièrement passées.

**Divers**
- Les champs « mois » fonctionnent aussi sur les navigateurs qui ne proposent pas de sélecteur de mois (saisie AAAA-MM).

---

## Passer de la v3 à la v3.1 (ordre important)

1. **Firebase → Firestore → Règles** : remplacez tout par le contenu de **`firestore.rules`** (v3.1) → **Publier**. À faire AVANT de mettre en ligne la nouvelle application.
2. Remplacez les fichiers de l'application sur GitHub Pages par ceux de ce dossier (tous dans le même dossier). **Gardez votre `firebase-config.js` actuel** : ne le remplacez pas par celui de ce dossier, qui est vide.
3. Ouvrez l'application **avec le compte administrateur**, avec Internet. Un message « Nouvelle version installée » propose de recharger. La caution et les notes de vos locataires sont alors déplacées automatiquement (une seule fois) vers l'espace réservé à l'administrateur.
4. Ouvrez ensuite l'application sur le téléphone de l'encaisseur (rechargez-la une fois).

## Mise en place initiale (nouvelle installation, environ 15 minutes, gratuit)

1. Allez sur https://console.firebase.google.com → **Ajouter un projet** (désactivez Google Analytics, inutile).
2. **Paramètres du projet** → **Vos applications** → icône **Web `</>`** → copiez le bloc `firebaseConfig` dans **`firebase-config.js`**.
3. **Authentication** → **Commencer** → activez **E-mail/Mot de passe**. Onglet **Users** → créez 2 comptes (le vôtre et celui de l'encaisseur). Notez l'**UID** de chacun.
   - **Recommandé** : dans **Authentication → Paramètres → Actions de l'utilisateur**, désactivez la **création de compte** (l'inscription libre). Les règles bloquent déjà les inconnus, mais cela évite des comptes parasites.
4. **Firestore Database** → **Créer une base de données** → mode **production**.
5. Onglet **Règles** : collez **`firestore.rules`** → **Publier**.
6. Onglet **Données** → collection `users` : un document dont l'ID est votre UID avec le champ `role` = `admin`, un document dont l'ID est l'UID de l'encaisseur avec `role` = `collector`.
7. Hébergez les fichiers (HTTPS) et ajoutez le domaine dans **Authentication → Paramètres → Domaines autorisés**.
8. Ouvrez l'application, connectez-vous, puis **Réglages → « Envoyer vers le cloud »** (une seule fois) pour transférer les données déjà saisies sur ce téléphone.
9. Sur le téléphone de l'encaisseur : connectez-vous avec son compte. Il reçoit les données automatiquement.

## Ce qui change dans la v3.1

**Sécurité**
- Règles Firestore : validation complète des paiements d'un encaisseur ; caution et notes réservées à l'administrateur.
- L'application n'affiche plus de données brutes : dates, mois, identifiants et devise sont contrôlés. Un enregistrement mal formé est ignoré (et signalé à l'administrateur) au lieu de bloquer l'écran.
- Plus de code dans le numéro de téléphone (bouton Appeler), exports CSV protégés contre les formules.
- La déconnexion efface aussi les données mises en cache sur le téléphone. Si l'accès d'un compte est retiré, son téléphone s'en aperçoit.

**Calculs**
- **Excédent reporté** : un paiement supérieur au loyer du mois (ex. 150 000 pour deux loyers de 75 000) couvre automatiquement les mois suivants, avec un seul reçu. Un message l'annonce à la saisie.
- **Historique des loyers** : une augmentation s'applique à partir d'un mois choisi, sans changer les mois passés (Modifier le locataire → « nouveau loyer valable à partir du mois »). Les anciennes données restent valables.
- Les chiffres du tableau de bord et des rapports sont cohérents avec les statuts par mois.

**Relances et reçus**
- « Relancer » liste les mois réellement impayés et le total ; plus de message « 0 FCFA restant ». Le bouton disparaît si le locataire est à jour.
- Numéros de reçu : un compteur par année, et jamais réutilisé sur un même téléphone, même après suppression définitive.
- Annulation : **motif obligatoire**, visible sur le reçu. L'administrateur voit la liste des **annulations récentes** (30 jours) sur le tableau de bord. Les modifications de paiement sont datées.

**Données**
- « Envoyer vers le cloud » ne s'affiche plus après un premier envoi réussi, avec un avertissement renforcé si le cloud contient déjà des données.
- Import d'une sauvegarde : le fichier est vérifié (structure, dates, montants) avant toute action.
- Un locataire qui a des paiements ne peut plus être supprimé (indiquez sa date de départ). Les paiements « orphelins » sont signalés à l'administrateur.
- Le tableau de bord montre les **anciens locataires qui doivent encore de l'argent**.
- Contrôles à la saisie : doublon de paiement, bien déjà occupé sur la même période.

**Confort et hors connexion**
- Bouton Retour d'Android : revient à l'écran précédent au lieu de quitter l'application.
- PIN : reverrouillage après 2 minutes en arrière-plan, et blocage temporaire après 5 essais ratés.
- Démarrage plus rapide (rôle mis en cache), écran « Chargement » au lieu d'une liste vide.
- Service worker : bascule sur la copie locale après 4 s si le réseau est lent ; le SDK Firebase est préchargé pour rouvrir l'application hors connexion ; message « Nouvelle version installée » après une mise à jour.
- Rappel de sauvegarde aussi en mode cloud (le service gratuit ne fait pas de sauvegarde automatique : **exportez une copie chaque mois**).

## Annulation avec trace

Annuler un encaissement ne le supprime pas : il reste visible **barré** avec « ANNULÉ », la date, l'auteur et le motif. Le montant n'est plus compté. L'encaisseur ne voit plus les paiements annulés ; l'administrateur peut les **rétablir** ou les **supprimer définitivement**. Un numéro de reçu annulé n'est pas réutilisé.

## Fonctionnement hors connexion

Chaque téléphone garde une copie locale. Sans réseau, on peut encaisser ; les saisies partent au retour d'Internet (indicateur en haut : « ✓ synchro », « ⟳ en attente », « ⚠ hors ligne »). La toute première ouverture de chaque téléphone doit se faire avec Internet, et il faut l'ouvrir une 2e fois en ligne pour que la version hors connexion soit complète.

## Bon à savoir

- Numéros de reçu : `R-2026-A0001` (administrateur), `R-2026-C0001` (encaisseur).
- Si l'administrateur et l'encaisseur modifient la même donnée au même moment, la dernière écriture l'emporte.
- Pour retirer l'accès à l'encaisseur : supprimez son document dans la collection `users` (son téléphone est bloqué à la prochaine synchronisation).
- Sans configuration (`apiKey` vide), l'application reste utilisable en mode local. Si le fichier `firebase-config.js` ne peut pas être chargé, l'application affiche une erreur au lieu de passer en mode local sans le dire.
- Limite à surveiller : le service gratuit autorise 50 000 lectures par jour. Utilisez la **clôture de l'historique** (Réglages) quand les paiements s'accumulent sur plusieurs années.
