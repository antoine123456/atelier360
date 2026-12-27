# Atelier 360 — ce qui a marché (référence)

Pour chaque chose, la dernière version validée par l'utilisateur (ou par les tests), où elle est, et ce qu'il ne faut pas casser.
À relire avant de toucher à l'une d'elles ; à mettre à jour dans le même commit quand une nouvelle version la remplace.

**27/12, v2.04 : la v2 est de nouveau la v2.02 en modules (`v2/js/`)**, la copie de la v1 (v2.03, 340a6ca) ne marchait pas sur le
vrai HOTAS. L'attribution HOTAS de la v2 se refait avec l'assistant (Réglages → Refaire l'attribution, `v2/js/wizard.js`) : ce qui
bouge vraiment est gardé, jamais un nom d'axe deviné. La v1 (`index.html`) est revenue à e031141 (26/12 au soir, écran divisé). Les emplacements ci-dessous sont
ceux de `index.html` (v1) ; interface et commandes v2 : `v2/UI-v2.md`.

| Chose | Version qui marche | Où | Commit |
|---|---|---|---|
| Stabilisation de la vue | v1 du 26/12 | `texUp` / `fvDrawNow` | 462fa0d, dfe9be0 |
| Lissage du suivi enregistré | gaussienne σ 0,2 s, coupée aux trous > 15 images (v2.11 : σ 0, joué tel quel) | `gs` = `scripts/camera_solve.py` `SMOOTH` | 6e0ae93 |
| **Attribution HOTAS** | celle de `hotas.html` (localStorage `atelier360:hotas`, migrations m1–m14), lue par la v1 et la v2 ; copie de référence `v2/hotas-binding.json` | `hotasMap` / `hotasMigrate` / `hotasSeed` (v2) | e8a8959 (m14), #5 |
| Axes, gaz, torsion, bascule | repos appris près du centre (1,2 s, < 0,1 depuis v2.08) ; zone morte 0,04 sur le manche X / Y (v2.07 : 0,1 faisait un angle mort), 0,1 torsion / bascule ; gaz : cran ±20 %, attend un premier mouvement | `controls.poll` `ax` | 6e0ae93, ba8440a, a22ff7d, v2.07 |
| Journal (v2) | `log.js` : boutons, axes, seek / play / rate avec l'appelant, état 1 /s, anomalies (axe sans effet, lecture partie seule → arrêtée, image qui bouge sans commande), B / 🐞 = bug ici ; POST /log → `logs/AAAAMMJJ.jsonl` | `log.js`, `serve_atelier.py post_log` | v2.08 |
| Éclairs d'enregistrement (v2 + rendu) | 1–3 images > 25° hors d'un trajet qui continue (< 12°/image), > 15° de la ligne → la ligne ; enregistrement prioritaire sur les clés v1 | `rec.despike`, `camera_solve.despike` | v2.13 |
| Machine à états (v2) | LIBRE / REC / GARDER ? / RELECTURE, table complète dans `v2/etats.html` ; SE = lecture / pause ; 12 = relire / garder / annuler / supprimer selon l'état ; bouger en relecture = Rec par-dessus | `controls.poll` (12), `rec.runPlay` / `punchIn` / `leaveReplay` | v2.14 (avant : tag backup-v2.13-ok) |
| Relecture exacte (v2) | la vue = les lignes enregistrées [cap, assiette, roulis, champ, d] sans lissage (G_SM 0 = camera_solve SMOOTH 0), sans décalage ni projection ajoutée ; pastille Lecture simple / RELECTURE | `stick.follow`, `rec.gs` | v2.11 |
| 6 maintenu (v2) | 0,6 s = aucun suivi ; court = suivi suivant au relâcher | `controls.poll` | v2.11 |
| Viseur libre (v2) | un mode de suivi affiche la ◆ Cible sans que la vue la suive ; 7 / 4 lient le Viseur et la vue suit | `stick.base` | v2.10 |
| Suivi personne (pré-traitement) | une personne à la fois (la plus longtemps dans le champ), attendue là où elle a disparu jusqu'à son retour (chaînage par position ≤ 8 s), glissement 1 s vers la suivante | `track_targets.py select` | 28/12 |
| Manche Y en suivi (v2) | décalage vertical borné au zénith / nadir ; en planète / tunnel le Y bouge autour de l'assiette de la projection | `stick.follow` | v2.08 |
| Veille (v2) | `navigator.wakeLock` 'screen', repris au retour sur la page | `main.wake` | v2.08 |
| Sensibilité des axes (v2) | 2 → « Flèches : sensibilité » : ↑ ↓ manche, → ← zoom, ×0,25 … ×4, affichée dans le HUD, gardée dans le navigateur | `controls.sensStep` | v2.07 |
| Limite du zoom (v2) | champ ≤ 2 × (90° + asin d) − 12° (plat 168°, stéréographique 330°) : l'image ne se retourne plus ; le décalage de zoom en suivi s'arrête à la limite | `view.fovMax`, `stick.follow` | v2.07 |
| Projection en suivi (v2) | 5 / pavé / bascule gardés par-dessus le suivi, la relecture et le ressort (`S.proj`) ; une relecture repart de la projection enregistrée | `view.projSet`, `stick.follow` | v2.07 |
| Manettes sans focus | en pause (Chrome fige leurs valeurs), sauf manette relayée par la fenêtre vidéo < 250 ms | `hotasPoll` | ba8440a |
| Gâchette / pas image | 1 appui = 1 image, maintenu = répète (350 ms puis 15/s), relâcher arrête ; un pas met les gaz en pause jusqu'à ce qu'ils bougent de 0,08 | `hotasDev` (rep) | a22ff7d |
| Vue libre / ressort | ressort : ±100° / ±60° / ×2,5 au plein débattement, retour k = 1 − e^(−10·dt) ; libre : vitesse = champ × 0,9 /s | `hotasPoll` | 916a635 |
| Viseur ⚫ / Cible ◆ | creux : cercle trait blanc 6 + noir 4 ; losange trait #000a 5 + #3dff8a 2,5 | `fvDrawNow` (overlay) | — |
| Rec / « Garder ? » | Rec → prise ; arrêt → boucle + question ; 12 court / ⏎ garder ; 12 maintenu 2 s / ⌫ annuler la prise ; Rec reprend à la fin de la prise | `hotasRec`, `recAnswer` | af3ff14, a22ff7d |
| Sauvegarde du suivi | toutes les tranches modifiées sont copiées avant d'enregistrer (sinon les tranches suivantes se perdaient) | `gyroFlush` | v2.03 (v1 aussi) |
| 12 maintenu sur un passage (v2) | supprime le passage sous la tête de lecture (barre, lâcher = non) | `recKeepLong` | v2.03 |
| ST / 8 (v2) | ST = début du passage courant, puis du précédent…, puis début de la séquence ; 8 = fin du passage courant, puis du suivant…, puis fin de la séquence ; les deux lancent la lecture | `runNav` | v2.06 |
| Bande verte | clic = sélectionner le passage (Suppr = effacer, ▶ ou 12 = relire) | `tlHit` / `recRun` | 2841961 |
| Pavé numérique | 7 tête · 8 regard · 9 personne · 4 skis · 5 libre · 6 mouvement · 1 pente · 2 lignes skis · 3 ⚫ opposé · . ⚫ suit la ◆ · / * − + projections · 0 (et 00) lecture | `NUMPAD` (v1) | — |
| Fichier enregistré | `atelier360_<clip>.json` : notes, scenes, keys, gyro `{id, clip, c, rows[300]}` arrondis 0,1 ; POST /save + versions datées | `srvSave`, `scripts/serve_atelier.py` | — |
| Rendu d'un plan | `scripts/render_atelier.py CLIP` (liste les commentaires, `check_shot.py`) | insta360-pipeline | — |

## Stabilisation : le détail qui compte
- La vidéo 360 doit rester **rendue** (fixe, 64 × 36 px, opacité 0,01, `pointer-events:none`) : une vidéo `display:none` ne reçoit plus de
  `requestVideoFrameCallback`, et la texture n'a plus la rotation de sa propre image → la prévisualisation tremble (bug de la v2.01).
- La texture est envoyée **dans** le callback, avec `texF = round(mediaTime × fps)`, et le shader utilise `Q[texF]` (orient.json) : image et
  rotation de la même image. À l'arrêt / pendant un seek (pas de callback depuis 250 ms), envoi au dessin avec `floor(currentTime × fps)`.
- Une seule image dessinée par image d'écran ; canevas limité à 1,25 × (le proxy fait 1920 de large).

## Attribution HOTAS : la référence
**C'est celle de `hotas.html` / de la v1, avec leur code** (index d'axes et de boutons, inversions, actions). La v2 lit la même
(même navigateur) ; `v2/hotas-binding.json` en est la copie de référence (contenu du Chrome du Mac au 27/12), remise dans un navigateur vide.
Ne jamais la remplacer par une table écrite dans le code, ni par l'ancien hotas.json du 25/12 (Bureau, périmé), ni renommer les axes
d'après une supposition (les noms « gaz », « torsion »… de mes schémas étaient faux : seuls comptent les index et ce que la v1 en fait).

## Attribution (actions, telles que la v1 les fait)
| Commande | Action | Commande | Action |
|---|---|---|---|
| Gâchette (1) | image suivante | Gaz 5 | projection suivante |
| 2 (pouce) | mode des flèches (mouvement / 1 s / image) | Gaz 6 | suivi suivant |
| 3 | vue libre ↔ ressort | Gaz 7 | ⚫ Viseur suit la ◆ Cible |
| 4 | ⚫ Viseur opposé à la ◆ Cible | Gaz 8 | v1 : lecture / pause · v2 : fin de l'enregistrement, puis du suivant (en pause : reste en pause, v2.09) |
| Chapeau | selon le mode du 2 (v2 : mouvement / 1 s / image / sensibilité) | SE | lecture / pause (v2.14 ; avant : relire l'enregistrement) |
| axe 0 | cap | ST | début de l'enregistrement, puis du précédent, puis de la séquence (en pause : reste en pause, v2.09) |
| axe 1 | assiette (non inversé) | 11 | Rec |
| axe 5 | zoom (inversé) | 12 | garder (court) · annuler / supprimer (2 s) |
| axe 2 | vitesse de lecture | axe 6 | projection continue |
