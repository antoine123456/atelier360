# Atelier 360 — ce qui a marché (référence)

Pour chaque chose, la dernière version validée par l'utilisateur (ou par les tests), où elle est, et ce qu'il ne faut pas casser.
À relire avant de toucher à l'une d'elles ; à mettre à jour dans le même commit quand une nouvelle version la remplace.

| Chose | Version qui marche | Où | Commit |
|---|---|---|---|
| Stabilisation de la vue | v1 du 26/12, reprise telle quelle en v2.02 | `index.html` `texUp` / `fvDrawNow` · `v2/js/view.js` `upload` / `drawNow` | 462fa0d, dfe9be0 (v2 : #1) |
| Lissage du suivi enregistré | gaussienne σ 0,2 s, coupée aux trous > 15 images | `v2/js/rec.js` `gs` = `scripts/camera_solve.py` `SMOOTH` | 6e0ae93 |
| Attribution HOTAS | celle de la v1 (hotas.html + migrations m1–m14) | `index.html` `HOTAS_USER` + `hotasMigrate` · `v2/js/controls.js` `v1Mapping` | e8a8959 (m14), v2 : #1 |
| Axes : zone morte, repos | repos appris près du centre (immobile 1,2 s, < 0,2), zone morte 0,1, retour au centre matériel = immobile | `hotasDev` `ax` · `v2/js/controls.js` `ax` | 6e0ae93, ba8440a |
| Manettes sans focus | en pause (Chrome fige leurs valeurs), sauf manette relayée par la fenêtre vidéo < 250 ms | `hotasPoll` · `controls.poll` | ba8440a |
| Gâchette / pas image | 1 appui = 1 image, maintenu = répète (350 ms puis 15/s), relâcher arrête ; un pas met les gaz en pause jusqu'à ce qu'ils bougent de 0,08 | `controls.poll` / `step` | a22ff7d |
| Gaz | cran d'arrêt ±20 %, courbe ((t − 0,2)/0,8)² × 4 | `controls.throttle` | a22ff7d |
| Vue libre / ressort | ressort : ±100° / ±60° / ×2,5 au plein débattement, retour k = 1 − e^(−10·dt) ; libre : vitesse = champ × 0,9 /s | `hotasPoll` · `v2/js/stick.js` | 916a635 |
| Viseur ⚫ / Cible ◆ | creux : cercle R = max(12, 3 % largeur) trait blanc 6 + noir 4 ; losange R = max(8, 1,8 %) trait #000a 5 + #3dff8a 2,5 | `v2/js/view.js` `overlay` | v2 : #1 |
| Rec / « Garder ? » | Rec → prise ; arrêt → boucle + question ; 12 court / ⏎ garder ; 12 maintenu 2 s / ⌫ annuler la prise ; Rec reprend à la fin de la prise | `v2/js/rec.js`, `controls.poll` | af3ff14, a22ff7d |
| 12 maintenu dans un passage | supprime le passage enregistré sous la tête de lecture (barre de progression, lâcher = non) | `controls.poll` (`runHere`, `runDelete`) | v2 : #2 |
| ST / 8 | ST = début du passage courant, puis le précédent… ; 8 = le suivant ; les deux lancent la lecture | `v2/js/rec.js` `runNav` | v2 : #3 |
| Bande verte | clic = sélectionner le passage (Relire / Supprimer… avec confirmation) | `v2/js/timeline.js` | 2841961 |
| Suivis 🎯 | targets.json (tête, regard, personne, skis, pente, sens du mouvement), lignes des skis | `v2/js/track.js`, `view.skiLines` | — |
| Pavé numérique | 7 tête · 8 regard · 9 personne · 4 skis · 5 libre · 6 mouvement · 1 pente · 2 lignes skis · 3 ⚫ opposé · . ⚫ suit la ◆ · / * − + projections · 0 (et 00, une fois) lecture · Entrée garder | `v2/js/controls.js` `NUMPAD_DEF` | — |
| Deux écrans | BroadcastChannel `atelier360v2-vue` ; la fenêtre vidéo reçoit données + vidéo de l'éditeur, renvoie manette et touches | `v2/js/screens.js` | v2 : #1 |
| Fichier enregistré | `atelier360_<clip>.json` : notes (annotations `target:'timeline'`), scenes, keys, gyro `{id, clip, c, rows[300]}` arrondis 0,1 ; POST /save + versions datées | `v2/js/store.js`, `scripts/serve_atelier.py` | — |
| Rendu d'un plan | `scripts/render_atelier.py CLIP` (liste les commentaires, `check_shot.py`) | insta360-pipeline | — |

## Stabilisation : le détail qui compte
- La vidéo 360 doit rester **rendue** (fixe, 64 × 36 px, opacité 0,01, `pointer-events:none`) : une vidéo `display:none` ne reçoit plus de
  `requestVideoFrameCallback`, et la texture n'a plus la rotation de sa propre image → la prévisualisation tremble (bug de la v2.01).
- La texture est envoyée **dans** le callback, avec `texF = round(mediaTime × fps)`, et le shader utilise `Q[texF]` (orient.json) : image et
  rotation de la même image. À l'arrêt / pendant un seek (pas de callback depuis 250 ms), envoi au dessin avec `floor(currentTime × fps)`.
- Une seule image dessinée par image d'écran ; canevas limité à 1,25 × (le proxy fait 1920 de large).

## Attribution HOTAS de la v1 (défauts, avant les changements faits dans hotas.html)
| Commande | Action | Commande | Action |
|---|---|---|---|
| Gâchette (1) | image suivante | Gaz 5 | projection suivante |
| 2 (pouce) | mode des flèches (mouvement / 1 s / image) | Gaz 6 | suivi suivant |
| 3 | vue libre ↔ ressort | Gaz 7 | ⚫ Viseur suit la ◆ Cible |
| 4 | ⚫ Viseur opposé à la ◆ Cible | Gaz 8 | lecture / pause (v1) · enregistrement suivant (v2.02) |
| Chapeau | selon le mode du 2 | SE | relire l'enregistrement / pause |
| Manche X | cap | ST | début de l'enregistrement (v2.02 : puis le précédent, + lecture) |
| Manche Y | assiette (inversé) | 11 | Rec |
| Torsion | zoom (inversé) | 12 | garder (court) · annuler / supprimer (2 s) |
| Gaz (axe) | vitesse de lecture | Bascule | projection continue |
