# Atelier 360 v2 — idées

## Règles
- agents: claude, toi
- unit: 1 min
- start: 2026-12-27 13:14
- version: v2.04 (= v2.02 + assistant d'attribution)
- Tester en headless sur une COPIE du dossier du segment (`?src=…&nosave`), jamais sur le vrai serveur.
- Chaque changement de commande ou d'élément : hotas.html + README dans le même commit (CLAUDE.md du pipeline).
- Ce qui a marché est gardé dans `REFERENCE.md` (à relire avant de toucher à la stabilisation ou aux attributions).

## Tags
| @hotas | HOTAS T.Flight X : boutons, axes, attribution | bleu |
| @pave | pavé numérique | orange |
| @vue | la vue éditée (WebGL, stabilisation, Viseur / Cible) | vert |
| @rec | enregistrement du suivi, bande verte | rouge |
| @ui | mise en page, schémas, annotations | violet |
| @ecrans | deux écrans | cyan |
| @doc | documentation, références | gris |
| @bug | correction | rouge |

## Idées
- [X] v2.01 « peau neuve » : modules ES, une vue, HUD discret, REC dans la barre, 2 écrans, réglages avec axes en direct, annotations de timeline, clair / sombre @ui
- [X] bouton « image actuelle » dans le formulaire d'annotation (début, et fin d'une coupe) (#1) @ui
- [X] instruments et annotations empilés, à gauche de la vidéo (#1) @ui
- [X] schéma du HOTAS X d'après le manuel (gaz à gauche, manche à droite, socle SE ST 11 12, HOME / PRESET / MAPPING), action écrite à côté de chaque commande, commande pressée en bleu, clic = sa liste (#1) @hotas @ui
- [X] schéma du pavé numérique comme sur la photo (Num, ⇥ / * ⌫, 7 8 9 −, 4 5 6 +, 1 2 3 Entrée, 0 00 .) ; « 00 » ne compte qu'une fois (#1) @pave @ui
- [X] 2ᵉ écran = extension de l'éditeur : n'ouvre aucun fichier, reçoit données, rotations, cibles et la vidéo de la fenêtre des outils (#1) @ecrans
- [X] 12 maintenu 2 s dans une zone enregistrée la supprime, barre de progression, lâcher = non (sinon : annule la prise demandée) (#2) @rec @hotas
- [X] ST : début de l’enregistrement courant, appui suivant le précédent… ; 8 : le suivant (repris de la v1 : 8 lecture / pause devient enregistrement suivant ; lecture / pause = pavé 0, Espace, gaz) ; ST et 8 lancent la lecture, même sans enregistrement ; clavier Début / Fin (#3) @rec @hotas
- [X] REFERENCE.md : dernière version qui a marché de chaque chose (stabilisation, lissage, attribution, axes, Rec, ST / 8, pavé, 2 écrans, fichier) avec ses commits (#4) @doc
- [X] v2.04 : retour à la v2.02 (modules) — la v2.03 ne marchait pas sur le vrai HOTAS ; assistant « Refaire l'attribution » dans Réglages (une action par étape, l'axe / bouton / chapeau qui bouge est gardé avec le sens) ; axes affichés par index Chrome ; v1 revenue à e8a8959 ; `v2/UI-v2.md` (#7) @hotas @ui @doc
- [X] (abandonné, 340a6ca) v2.03 : la v2 repart de la dernière v1 (même code et même attribution HOTAS, palier et twist compris) + ST / 8 / 12 long seulement ; la réécriture v2.01–v2.02 est dans `archive/` (#6) @hotas @rec
  → voir Réponses détaillées
- [ ] annotations de timeline (instruction / coupe a→b / transition / texte) + « image actuelle », sur la base v1 @ui
- [ ] instruments et annotations empilés à gauche de la vidéo, HUD discret, REC dans la barre @ui
- [ ] réglages : schémas HOTAS / pavé, cases d'axes en direct (libellés = index d'axe, jamais de nom deviné) @hotas @pave @ui
- [ ] thème clair / sombre automatique @ui
- [ ] 2ᵉ écran = extension de l'éditeur (vérifier celui de la v1) @ecrans
- [ ] version NX8 (plus tard) @hotas

## Correction
- [X] Viseur ⚫ et Cible ◆ creux comme en v1 (les formes pleines masquaient la vidéo) (#1) @vue @bug
- [X] stabilisation de la prévisualisation : la vidéo était en display:none, plus de requestVideoFrameCallback, la texture ne correspondait plus à sa rotation ; remise comme en v1 (64 px, opacité .01) (#1) @vue @bug
- [X] attribution des boutons et axes : la v2 repartait de valeurs par défaut ; elle reprend maintenant celle de la v1 (stockage `atelier360:hotas`, migrations m1–m14, bindings « Associer » compris) (#1) @hotas @bug
- [X] axes affichés faux (attribution du tout début, manche ↕ inversé) : la référence est maintenant le fichier `v2/hotas-binding.json` du dépôt (attribution v1 réelle lue dans le Chrome du Mac) ; les restes de la v2.01 sont effacés ; un changement local n'est qu'un écart en orange, « Copier pour Claude » pour en faire la référence ; index de chaque axe affiché (#5) @hotas @bug

## Réponses détaillées
### Pourquoi l'attribution avait changé ?
La v2 gardait ses réglages sous une autre clé (`atelier360v2:hotas`) et partait des valeurs par défaut du code, sans lire ce que la v1
avait enregistré dans ce navigateur (actions choisies dans hotas.html, inversions d'axes, boutons ré-associés). Elle lit maintenant
l'attribution v1 telle que la v1 la calcule ; seul un changement fait dans les réglages v2 passe devant, pour cette commande.
Mise à jour (#5) : la v2.01 avait enregistré dans ce navigateur toute sa table par défaut (manche ↕ inversé…), qui passait devant.
L'attribution réelle est maintenant gardée dans `v2/hotas-binding.json` (dépôt git), et c'est elle qui fait foi.

### Pourquoi le palier derrière les gaz et le twist ne marchaient plus ? (#6)
La réécriture en modules (v2.01–v2.02) avait recopié l'attribution au lieu de reprendre le code de la v1, et nommé les axes
d'après des suppositions (« gaz », « assiette »…) : les index réels (manche 0 / 1, gaz 2, twist 5, palier 6, chapeau 9),
les points de repos et zones mortes de `hotasDev` n'étaient plus ceux de la v1. Plutôt que corriger erreur après erreur,
la v2 est repartie du fichier de la v1 (27/12, a22ff7d) : même code HOTAS, même stockage `atelier360:hotas`. Seuls changent
ST / 8 / 12 long ; le reste de la v2 sera ajouté une chose à la fois, chacune testée. Corrigé aussi dans les deux versions :
un enregistrement sur plusieurs blocs de 300 images pouvait perdre les derniers blocs à la sauvegarde (`gyroFlush`).

## Plan
- [X] retours 27/12 : formes creuses, image actuelle, outils à gauche, stabilisation, 2ᵉ écran, attribution v1, schémas (#1) @claude
  - gantt: 0-12
- [X] 12 long dans une zone enregistrée (#2) @claude
  - gantt: 12-15
- [X] ST / 8 : enregistrement précédent / suivant + lecture (#3) @claude
  - gantt: 15-19
- [X] tests headless + captures (#1 #2 #3) @claude
  - gantt: 19-25
- [X] REFERENCE.md, hotas.html, README, commit 96c8b58 (#4) @claude
  - gantt: 25-30
- [X] attribution de référence dans `v2/hotas-binding.json` (#5) @claude
  - gantt: 30-38
- [X] v2 repartie de la v1 + ST / 8 / 12, tests headless 9/9 (#6) @claude
  - gantt: 38-50
- [X] v2.04 : v2.02 reprise + assistant d'attribution, tests headless 15/15, v1 → e8a8959, UI-v2.md (#7) @claude
  - gantt: 50-70
- [ ] Réglages → Refaire l'attribution sur le vrai HOTAS, puis « Copier pour Claude » @toi
  - gantt: 70-80

## Pending
