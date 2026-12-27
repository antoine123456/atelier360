# Atelier 360 v2 : l'interface et les changements de commandes

Version **v2.04**, 27/12/2026. Adresse : https://antoine123456.github.io/atelier360/v2/.
La v1 reste à https://antoine123456.github.io/atelier360/. Elle est revenue à son avant-dernier commit (e8a8959).

## 1. L'écran

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ Atelier 360 [v2.04] clip · ⚫ Viseur · projection · vue libre   ● REC  Instruments  2 écrans  Réglages │  barre du haut
├───────────────────────┬──────────────────────────────────────────────────────────────┤
│ Instruments (2×2)     │ img 123 · 00:04,10                       ◆ Suivi : tête      │
│  Horizon · Cap        │                                                              │
│  Caméra  · Forces G   │                 VUE D'ÉDITION (360 stabilisé)                │
│ [Masquer]             │                  ⚫ Viseur au centre, ◆ Cible                 │
│                       │                                                              │
│ Annotations           │ Flèches : image                                gaz ■ arrêt   │  pastilles aux coins
│  + Annoter ici        │                                                              │
│  liste…               │                                                              │
├───────────────────────┴──────────────────────────────────────────────────────────────┤
│ Timeline : Temps · Mouvement · Enregistrement (bande verte) · Annotations            │
├──────────────────────────────────────────────────────────────────────────────────────┤
│ ligne d'état                                                                         │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

**Barre du haut**
- version, clip ;
- mode du ⚫ Viseur (au centre / suit la ◆ / opposé) ;
- projection et champ ;
- vue libre ou ressort ;
- **● REC** et sa durée pendant un enregistrement ;
- boutons Instruments, 2 écrans, Réglages.

**Colonne de gauche**, de haut en bas :
- **instruments** de la vue éditée (horizon, cap, caméra, forces G). On les cache avec « Masquer » ou la touche I ;
- **annotations** de timeline :
  - quatre types : instruction, coupe a → b, transition, texte ;
  - le bouton « image actuelle » remplit le début (et la fin d'une coupe) ;
  - la touche N annote à l'image affichée ;
  - un clic dans la liste va à l'image.

**Vue d'édition.** La stabilisation est celle de la v1. Les infos sont de petites pastilles aux coins :
- en haut à gauche : temps ;
- en haut à droite : REC et suivi ;
- en bas à gauche : mode des flèches et vue ;
- en bas à droite : gaz.

Les changements de mode s'affichent un instant au milieu.

**Timeline**
- un clic va à l'image ;
- un clic sur la bande verte sélectionne le passage enregistré, avec Relire et « Supprimer ce passage… ».

**2 écrans** : la vidéo s'ouvre seule dans une autre fenêtre, en plein écran. En deux écrans le bouton devient **1 écran** (ferme la fenêtre vidéo). Elle n'ouvre aucun fichier : elle reçoit tout de la
fenêtre des outils. Celle-ci montre alors les dessins du HOTAS et du pavé, avec la dernière commande pressée en bleu.

**Réglages**
- le dessin du HOTAS, avec l'action écrite à côté de chaque commande ;
- une liste déroulante par commande, « inverser » pour les axes, et un rectangle qui montre en direct la position de chaque axe ;
- le dessin du pavé et ses touches ;
- les boutons « Refaire l'attribution », « Copier pour Claude » et « Revenir à la référence ».

Sur les dessins, chaque axe porte son **numéro Chrome** (« axe 2 »). Ce n'est plus un nom deviné (« gaz », « twist »…).

## 2. Refaire l'attribution (nouveau)

Réglages → **Refaire l'attribution**. Il y a 21 étapes, une commande par étape.

1. **Axes.** L'écran dit ce que la commande doit faire, et dans quel sens :
   - « la commande qui sert à la LECTURE : pousse-la dans le sens qui fait AVANCER la vidéo » ;
   - puis la projection (vers la petite planète), le cap (vers la droite), l'assiette (regarder plus haut) et le zoom (rapprocher).

   Tu bouges la commande que tu veux pour cette action. L'éditeur garde l'axe qui a vraiment bougé, et le sens.
2. **Chapeau** : haut, droite, bas, gauche, en le maintenant poussé.
3. **Boutons** : « appuie sur le bouton qui doit faire : image suivante », et ainsi de suite pour 2…12, SE et ST.

Pendant les étapes :
- Le bas de l'écran montre les valeurs brutes de tous les axes et boutons vus par Chrome, et le nom de la manette.
- Une commande déjà prise est refusée.
- « Passer » garde l'attribution actuelle de l'étape, « Retour » refait l'étape précédente, « Annuler » ne change rien.
- Si un axe ne bouge pas : quand la LED à côté de HOME est rouge (mode 4 axes), la torsion et la bascule partagent un axe.
  Appuie sur HOME pour la passer au vert.
- Pendant l'assistant, les commandes n'agissent pas sur l'éditeur.

À la fin, l'attribution est gardée dans ce navigateur et copiée dans le presse-papiers : colle-la à Claude. Elle devient alors
la référence du dépôt (`v2/hotas-binding.json`). Claude peut aussi la relire directement dans Chrome.

## 3. Ce qui change par rapport à la v1

### HOTAS

Le tableau garde le nom des boutons de la v1. Les axes, eux, se règlent avec l'assistant.

| Commande (v1) | v1 | v2 |
|---|---|---|
| 3 | vue libre ↔ ressort (« sticky ») | pareil |
| **8** | lecture / pause | **début du passage enregistré suivant + lecture** (lecture / pause : pavé 0, Espace) |
| **ST** | revenir au début de l'enregistrement | **début du passage courant, puis le précédent à chaque appui**, + lecture (même sans enregistrement) |
| **12** | court : garder la prise · maintenu 2 s : l'annuler | pareil, et **maintenu 2 s sur un passage enregistré (hors prise) : le supprime** (barre de progression, lâcher = non) |
| 1, 2, 4, 5, 6, 7, SE, 11, chapeau | — | mêmes actions |
| axes (cap, assiette, zoom, lecture, projection) | attribution de hotas.html | **attribution v2 à part**, refaite avec l'assistant |

Actions de la v1 absentes de la v2, qui ne font rien si elles restent attribuées :
- clés (poser, supprimer, suivante) ;
- mode viser, suivre le plan, recentrer ;
- scènes et notes sur les vidéos.

### Clavier

| Touche | v1 | v2 |
|---|---|---|
| Espace | lecture / pause (aussi K) | lecture / pause |
| ← → (⇧) | image (1 s) | pareil |
| ↑ ↓ | annotation précédente / suivante | regarder plus haut / plus bas |
| Début / Fin | première / dernière image (aussi 1 / 0) | passage enregistré précédent / suivant + lecture |
| J / L | −1 s / +1 s | L = vue libre ↔ ressort |
| R | — | Rec |
| Entrée / ⌫ | garder / annuler la prise | pareil |
| S, P, G | suivi, projection, lignes des skis | pareil |
| E | — | relire l'enregistrement |
| N | — | annoter ici |
| I | point d'entrée de scène | instruments affichés / cachés |
| Suppr | supprimer la sélection | supprimer le passage sélectionné (avec confirmation) |
| V, C, A, T, O, F, ? | outils, clé, flèche, texte, sortie de scène, plein écran, aide | — (2 écrans pour la vue seule) |

### Pavé numérique

Mêmes touches qu'en v1 :
- 7 tête, 8 regard, 9 personne ;
- 4 skis, 5 libre, 6 mouvement ;
- 1 pente, 2 lignes des skis, 3 ⚫ opposé à la ◆ ;
- . ⚫ suit la ◆, 0 lecture ;
- / normale, * fisheye, − planète, + tunnel.

Sauf **Entrée** : en v1 elle posait une clé ; en v2 elle garde la prise.

Chaque touche se change dans Réglages. La touche « 00 » ne compte qu'une fois.

## 4. Fichiers

- La v2 enregistre dans le même fichier que la v1 (`atelier360_<clip>.json`, via `serve_atelier.py`), au même format.
  Le rendu le lit donc tel quel.
- Les clés et les scènes de la v1 sont gardées sans changement.
