# Atelier 360

Éditeur de revue pour des plans tirés d'une vidéo 360 (Insta360) : le plan monté et la vidéo 360 d'origine défilent
ensemble, image par image. On y dessine des flèches et des notes, on marque des scènes à couper, et on dirige une
**vue libre** (cap, assiette, roulis, champ, projection plat → planète) avec des **clés de caméra**. Entre deux clés,
la cible se déplace sur la sphère et la vue la suit (« suivre la cible »).

**En ligne : https://antoine123456.github.io/atelier360/**

**Nouvelle version (peau neuve) : https://antoine123456.github.io/atelier360/v2/** — à essayer avant qu'elle remplace celle-ci.

## English (v2.42)

The v2 editor follows the browser's language (**EN | FR** in Settings since v2.46; `?lang=fr` for one page). A **guided tour** (bubbles) opens
on the first visit and in the demo; **? Guide** replays it.

**Names**
- **⚫ Aim** (black round): the centre of what is recorded; double click on it = the mouse / trackpad steers the view (Esc to leave).
- **✚ Cross**: the two thin lines through the view, crossing at its centre.
- **◆ Target** (green diamond): the point followed by the 🎯 tracking modes (head, gaze, person, skis, slope, direction of travel).
- **Free view / Spring view**: the stick moves the view and it stays / it comes back at neutral.
- **Recording**: the view recorded frame by frame (Rec): direction, horizon, zoom, projection. Green strip on the timeline; a **run**
  is one recorded passage, a **take** is what one Rec made (kept or cancelled at the end).
- **Comment** (Comment / Instruction / Cut / Transition) on a frame or a passage, on **comment lines**; **#tags** with a category and a description.
- **Clip browser** (clip name / C): rename, tag, sort, open another clip; **Transition**: end of clip A + start of clip B opened as one clip.

**Default keys** (Settings → Keyboard to change): A 1 · Tab 2 · L 3 · E 4 · P 5 · X 6 · W 7 · D 8 · Space SE · Q ST · R 11 · ⏎ 12 ·
arrows = the HOTAS hat · ⌫ cancel the take · B note a bug · S next tracking · G ski lines · Esc leave · N comment · I instruments · T tags · C clips.

| HOTAS (v2 reference) | Action |
|---|---|
| 1 (trigger) | next frame (repeats) |
| 2 | arrow mode: move → ± 1 s → ± 1 frame → sensitivity |
| 3 | free view ↔ spring view |
| 4 | ⚫ Aim opposite the ◆ Target |
| 5 | next projection: Normal → Fisheye → Little planet → Tunnel |
| 6 | next tracking mode · held: none |
| 7 | ⚫ Aim on the ◆ Target + free view · held: free Aim |
| 8 | end of the run (then the next one) |
| SE | play / pause |
| ST | start of the run (then the previous one) |
| 11 | ● Rec |
| 12 | replay the run · in Rec: stop and keep · held 2 s: cancel / delete the run |
| Stick X / Y, twist | heading / pitch, zoom |
| Throttle, rocker | playback speed, projection |

**Recording, step by step**: steer the view (mouse, stick, tracking) → **R / 11** records while the video plays → **⏎ / 12** stops and asks
« Keep the take? » (12 again keeps it, held 2 s cancels it, 11 continues) → click the green strip to select a run, **12** replays it exactly →
move during the replay to **record over it** from that frame. The state machine is in [`v2/etats.html`](v2/etats.html) (French).

v2.42 (30/12): English UI + EN | FR, guided tour, comment lines drawn like the Recording row (passages as solid rectangles), projection
cycle no longer stuck after Tunnel, trackpad two-finger scroll / pinch zoom (also in mouse-look).
Then: the on-screen HOTAS buttons have their own box under the instruments (« On-screen HOTAS buttons » ▸ / ▾, closed by default);
after a click-drag on a comment line the draft rectangle stays shown while the comment form is open; the tour says Rec does not play by itself.
Dragging the left or right edge of a passage comment resizes it (↔ cursor); dragging its middle moves it.

v2.46 (01/01, the user's visual-ideas board): no top bar. Its controls are chips on the view, clickable and coloured while engaged
(⚫ Aim → on the ◆ Target, projection + field, Free / Spring view, 🎯 Tracking, Aim → Target, play / pause bottom right, axis sensitivity); the
« Arrows » chip is gone and the throttle chip only shows while the throttle acts; tools top right (⧉ two screens, # tags, ⚙ settings, ◐ light /
dark, ? tour, 🐞 bug); EN | FR in Settings (the browser's language until chosen); « Atelier 360 v2.x » bottom left on the status line, which keeps
only the controllers, the arrows' function and messages. The left panel is foldable menus (▸ / ▾, kept): Clip (the clip cards: identifier +
editable name, .insv and the cut's times, the clip's own tags on one scrolling line, A | B for a transition — an A | B cartouche on top, cards
can be dragged onto it), Instruments, On-screen HOTAS buttons (lit while their function is engaged), Recordings (the runs + « ● Record »; the
selected run's bar and its whole-run field / projection / tracking, applied at once, the chip says how many frames changed and by how much),
Comments (the comment being edited is the form, not a row; suggested tags on one scrolling line). The current comment unrolls at the top centre
of the view when the playhead enters it.

v2.45 (01/01): ⌘Z / Ctrl+Z undoes the last change of the comments, lines, a run's field / projection / tracking and a deleted run (50 levels);
a circle is drawn from one edge to the opposite edge; with the comment form open, click a drawing to pick it (handles), drag it to move it,
drag an end of the arrow / the edge of the circle to reshape it, ⌫ deletes it; « Comment… » on a run writes the comment inside the run on the
Recording row (lane `rec`); the comment being written or edited follows its frame fields live (and the view shows that frame), its rectangle can
be dragged / resized before typing; jumping to a comment (hat ↑ ↓) no longer selects it and stops at the start and the end of each passage;
▴ on the Recording label hides the Time and Motion rows; Vue ressort now also brings the view back after the mouse / trackpad (0.25 s after the
last move); with the mouse driving the view, a double tap switches the wheel between zoom and perspective; « ⤓ Review » imports your review.py
comments on this clip's renders onto a line of their own (GET /api/review, frames mapped through the render's .frames.json); signature « Coda ».

v2.44 (01/01): the comment form's ↗ / ◯ / ✕ N (drawings) buttons sit on the Delete / Cancel / Save row; an unfolded comment in the list shows its text once (the line wraps); an empty new comment is not saved; tag colours are kept on the Mac (tags.json `color`; an older server had dropped them).

v2.43 (30/12): comments without a type menu — colour = first tag (starter set #cut #transition #instruction #slowmo #zoom #fall #jump
#turn #person #keep, colour swatch per tag; #cut / #transition / #instruction set the kind the renders read). Click = select (tight dashed
outline): ⌫ deletes, ← → move a frame (⇧ 1 s), ↑ ↓ change line, ⏎ / double click edits; drag across lines. Form: line menu first
(＋ New line…), aligned « current frame », Tags… at the end of the text, ↗ Arrow / ◯ Circle drawn on the view (on the sphere, saved in
the comment's `marks`). One-line list with ▸ details. Selected recorded run: « Comment… », « Change ▸ » field / projection / tracking for
the whole run, each alone (⌘Z undoes). Wheel: steps a focused number field (⇧ ×10) and any drop-down.

## Version 2 (`v2/`)

v2.04 (27/12) : la v2.02 (éditeur en modules : une vue, outils à gauche, annotations de timeline, 2 écrans, réglages dessinés)
reprise, avec un **assistant « Refaire l'attribution »** (Réglages) : chaque étape dit ce que la commande doit faire, on la bouge
ou on l'appuie, l'éditeur enregistre l'axe / le bouton / la valeur du chapeau qui a vraiment bougé, et le sens. Aucun nom d'axe
deviné : les dessins montrent l'index Chrome de chaque axe. Détails : `v2/UI-v2.md`. Suite : `v2/idee.md`.

v2.23 (28/12) : **boutons du HOTAS à l'écran** à la place des capteurs (instruments) quand la manette n'est pas branchée, avec un sélecteur **Capteurs / Boutons** (le choix est gardé). Chaque bouton fait exactement ce que fait le bouton du HOTAS (selon l'attribution) : 12 tenu 2 s, 6 tenu, gâchette répétée en la tenant, flèches selon le mode du 2.

v2.24 (28/12) : boutons à l'écran rangés (rangées de quatre, libellés courts, le libellé complet en info-bulle) ; corrige la mise en page cassée de la v2.23 (un style des boutons s'appliquait à toute la page).

v2.25 (28/12) : **sélecteur Flèches** sous les boutons du manche (mouvement · ± 1 s · ± 1 image · sensibilité) pour choisir directement la fonction des flèches, comme le bouton 2 ; un clic sur la pastille « Flèches : … » de la vidéo les fait aussi tourner.

v2.26 (28/12) : les **flèches du clavier** font comme les flèches du HOTAS et suivent le mode Flèches (en mouvement elles tournent / font regarder, tenues ; avant elles avançaient toujours d'une image). Maj + ← → : ± 1 s.

v2.27 (28/12) : la **touche du clavier** qui fait la même chose est écrite sous chaque bouton à l'écran ; **double clic dans le ⚫ Viseur** : la souris / le trackpad pilote la vue (molette : zoom), **Échap** pour quitter ; la page vérifie au chargement qu'elle a bien tous les fichiers de la dernière version (GitHub garde 10 min les anciens) et se recharge une fois sinon.

v2.28 (28/12) : **Tab** fait tourner le mode des flèches (mouvement → ± 1 s → ± 1 image → sensibilité), comme le bouton 2.

v2.29 (28/12) : **le clavier fait les boutons du HOTAS** (tenus comme eux : gâchette répétée, 6 tenu, 12 tenu 2 s) : A 1 · Tab 2 · L 3 · E 4 · P 5 · X 6 · W 7 · D 8 · Espace SE · Q ST · R 11 · ⏎ 12 ; ← ↑ ↓ → les flèches selon leur mode ; ⇧ ← → ± 1 s. La touche est écrite sous chaque bouton à l'écran.

v2.30 (28/12) : signature manuscrite en bas à droite : « coda claudedz that in 26 ».

v2.31 (28/12) : la signature devient « Coda the Crazy Claudeur Produced © 2026 ».

v2.32 (28/12) : signature restylée : capitales larges géométriques (Michroma), monogramme C + étoile, « Produced © 2026 » en petites capitales espacées.

v2.33 (28/12) : **7 / W = ⚫ Viseur sur la ◆ Cible + Vue libre** à chaque appui (un nouvel appui ne le libère plus ; **maintenu 0,6 s : Viseur libre**). Corrige le zoom qui augmentait à chaque appui (le décalage de zoom se cumulait à chaque changement de mode).

v2.34 (28/12) : la signature devient « Cloda » seul, le C étant le monogramme C + étoile.

v2.35 (28/12) : **✚ Croix** : une ligne horizontale et une verticale traversent toute la vue d'édition, croisées au centre (là où se tient le ⚫ Viseur en Rec).

v2.22 (28/12) : **vue ressort + image suivante** (gâchette, flèches, ←/→) : la vue du moment devient le nouveau centre du ressort ; le manche ne compte plus tant qu'il n'est pas revenu au neutre (la vue reste en place quand on le lâche), puis repart de là. **Changement de projection** (bouton 5) sans saut de direction : fondu de 0,4 s au lieu d'une coupe nette, en relecture comme au rendu.

v2.21 (28/12) : **7 (⚫ Viseur suit la ◆ Cible) marche dans toutes les projections** : en petite planète / tunnel la vue gardait la hauteur fixe (nadir / zénith) et ne faisait que tourner vers la Cible ; maintenant la Cible est au centre. Si le manche a écarté la vue de la Cible (vue libre), **7** la remet d'abord sur la Cible, un nouvel appui libère (pareil pour 4).

v2.20 (28/12) : en deux écrans, le bouton **2 écrans** devient **1 écran** : il ferme la fenêtre vidéo et l'éditeur reprend la vidéo tout de suite.

v2.19 (28/12) : **deux écrans avec plusieurs éditeurs ouverts** : la fenêtre vidéo suit un seul éditeur (celui qui a eu le focus en dernier) ; avant, un vieil onglet sur un autre segment lui répondait aussi et elle se rechargeait toutes les 5 s (écran noir, « img 0 »).

v2.18 (28/12) : **cap stabilisé** en relecture comme au rendu : le petit va-et-vient gauche-droite du cap disparaît (bande morte de ±6 % du champ, 2 à 10°, passée dans les deux sens : pas de retard dans un panoramique, un virage net se pose tout de suite).

v2.17 (28/12) : 1–2 images égarées au tout début / à la fin d'un passage (reste d'une autre prise : 014_s02 image 0) prennent la vue voisine, en relecture comme au rendu.

v2.16 (28/12) : **relecture = le rendu** : la relecture joue la trajectoire lissée exactement comme `render_atelier.py`
(changements de vue nets, mouvements et zooms adoucis : même calcul que `camera_solve.polish`, écart 0) ; en arrière (gaz, image
précédente) la vue suit l'image affichée et non l'image demandée (avant : la vue partait vers l'image visée pendant que l'ancienne
restait à l'écran, le suivi semblait perdu) ; avec deux écrans, la fenêtre vidéo calcule elle-même la vue de l'image qu'elle montre.

v2.15 (28/12) : **deux écrans** : le HOTAS passe par la fenêtre vidéo sans trous (envoi sur minuterie, appuis brefs retenus,
tolérance 0,8 s au lieu de 0,25 s : avant, « HOTAS en pause » clignotait et des appuis se perdaient) ; l'éditeur continue de tourner
quand sa fenêtre est cachée (écran noirci par la vue en plein écran, autre bureau) et sa vidéo n'est plus mise en pause par Chrome ;
**12** en Rec : lâché avant 2 s = arrêter et garder (entre 0,6 et 2 s il ne faisait rien).

v2.14 (28/12) : **machine à états** de l'enregistrement, décrite dans [`v2/etats.html`](v2/etats.html) (diagramme + table bouton × état) :
**SE** = lecture / pause seulement (affectation changée dans `v2/hotas-binding.json`) ; **12** court hors enregistrement = relire le passage sous la tête
(sinon le suivant) depuis son début ; en relecture, **bouger** (manche, torsion, bascule, flèches, souris) ou 11 = **Rec par-dessus** depuis l'image affichée ;
**12** court en Rec = arrêter et garder, maintenu 2 s = arrêter et annuler ; fin du passage relu = pause, vue libre ; Échap = quitter la relecture.
Sauvegarde de l'état d'avant : tag `backup-v2.13-ok`.

v2.13 (28/12) : relecture = rendu au degré près : là où c'est enregistré, l'enregistrement gagne sur les anciennes clés v1 ; les « éclairs » d'enregistrement
(1 à 3 images où la vue saute ailleurs puis revient) sont remplacés par la ligne entre les deux côtés (même règle que `camera_solve.despike`) ; un saut qui reste est gardé.

v2.12 (28/12) : le HUD affiche l'image sur le total et ce qui reste (« img 430 / 491 · reste 61 »).

v2.11 (28/12) : la **relecture joue exactement l'enregistrement** : direction, horizon, zoom et projection de chaque image telles qu'enregistrées
(plus de lissage σ 0,2 s, qui arrondissait les changements de zoom / projection ; le rendu `camera_solve.py` fait pareil, `CAM_SMOOTH=0,2` pour lisser),
Viseur au centre, sans décalage du manche ni projection par-dessus (manche, 5, molette ignorés pendant la relecture). Pastille en haut à gauche :
« ▶ Lecture simple », « ▶ RELECTURE de l'enregistrement » (verte), « ↻ Relecture de la prise », « ● REC », « ⏸ Pause ». La projection (d) est
enregistrée au centième. **6** maintenu 0,6 s = aucun suivi (appui court : suivi suivant, au relâcher).

v2.10 (28/12) : **Viseur libre** = la vue ne suit plus la ◆ Cible : un mode de suivi l'affiche seulement ; **7** (Viseur suit la Cible) ou **4** (opposé) fait suivre la vue.
Suivi « personne » (pré-traitement) : une seule personne à la fois, celle qui reste le plus longtemps dans le champ ; cachée ou sortie du champ, la Cible
l'attend là où elle a disparu jusqu'à ce qu'elle revienne (retrouvée par la position, jusqu'à 8 s) ; quand elle est partie pour de bon, glissement de 1 s vers la suivante.

v2.09 (28/12) : **ST** / **8** en pause vont à l'image visée et restent en pause ; en lecture, la lecture continue depuis là.

v2.08 (27/12) : **journal** pour traquer les derniers bugs : boutons, axes (valeur brute, repos appris, après zone morte), lectures / pauses / sauts
de la vidéo avec qui les a demandés, état de la vue chaque seconde, erreurs ; envoyé toutes les 3 s à `serve_atelier.py` (POST /log →
`output/atelier_<clip>/logs/AAAAMMJJ.jsonl`), les 3 000 dernières lignes gardées dans le navigateur. **B** ou 🐞 (Maj + clic : télécharger) note
« bug ici » ; des gardes notent seules un axe poussé sans effet, une lecture partie seule (arrêtée), une image qui bouge sans commande.
Manche Y : en petite planète / tunnel pendant un suivi il était bloqué (assiette fixée) ; le décalage vertical s'arrête au zénith / nadir
(plus de décalage caché à rattraper) ; le repos n'est appris que sous 0,1. L'écran ne se met plus en veille (Wake Lock).

v2.07 (27/12) : le zoom arrière s'arrête avant que l'image se retourne (plat 168°) ; **5** (et le pavé, la bascule) change la projection aussi en suivi, en relecture et en ressort ;
**2** a un 4ᵉ mode « sensibilité » : flèches ↑ ↓ = sensibilité du manche (cap / assiette), → ← = du zoom, affichée dans le HUD ; zone morte du manche X / Y réduite (0,1 → 0,04).

v2.06 (27/12) : **ST** = début de l'enregistrement, appui suivant = début du précédent…, puis début de la séquence (aussi sans enregistrement) ;
**8** = l'inverse : fin de l'enregistrement, puis fin du suivant…, puis fin de la séquence. Les deux lancent la lecture (sauf à la toute fin).

La v1 (`index.html`) est revenue au commit e031141 (26/12 23:48, écran encore divisé : Plan v1, 360 brut, vue libre) ; la tentative v2.03 (copie de la v1) est dans l'historique git (340a6ca).

## Utilisation

1. Ouvrir la page, « Choisir les fichiers » et sélectionner ensemble les fichiers d'un plan :
   `data.json`, `orient.json`, `orig….mp4`, `shot….mp4` (produits par `editor_data.py` / `directed_shot.py --orient-json`
   du pipeline insta360), et le fichier de notes `atelier360_<clip>.json` s'il existe.
2. Annoter, poser des clés (◆, touche C), viser (⌖), enregistrer un suivi au gyroscope.
3. ☰ → « Exporter les notes » : le fichier `atelier360_<clip>.json` sert au rendu
   (`directed_shot.py atelier360_<clip>.json OUT.mp4`).

## Mode gyroscope (tablette)

📱 Gyroscope : la vue suit l'orientation de la tablette, en plein écran. À droite, sous le pouce : zoom (curseur
vertical), pas image / 1 s, ◀ ▶ et lecture. ● Rec enregistre le suivi pendant la lecture : c'est un ciblage
**faible**, que les clés manuelles remplacent autour d'elles (entièrement jusqu'à 0,3 s, plus du tout à 1,5 s).

Les capteurs ne marchent qu'en https, dans le navigateur (pas dans une vue intégrée). Pour vérifier :
[capteurs.html](https://antoine123456.github.io/atelier360/capteurs.html).

## Téléphone (iPhone)

Sur un téléphone, la page passe en mise en page « téléphone » : la vue libre en grand, les commandes en dessous
(debout) ou à droite (couché), la timeline en bas ; 🎞 affiche le plan monté et le 360. En mode gyroscope, tenez le
téléphone couché : tout le bord droit est le zoom (glisser vers le haut = zoomer), les boutons sont dans une colonne
de même hauteur juste à sa gauche. 〰 règle le lissage (aucun → très fort) ; il est adaptatif : fort quand
l'appareil est immobile, presque nul quand il tourne vite, pour suivre sans retard. Glisser le doigt sur l'image décale
la vue par-dessus le mouvement de l'appareil, pincer zoome ; ⟲ annule le décalage.
« gain » (×1 / ×1,5 / ×2 / ×3, ×2 par défaut) démultiplie le cap et l'assiette : la vue tourne N fois plus que le
téléphone, et que le doigt. Joystick en bas à droite de l'image (sur écran tactile) : il tourne la vue tant qu'on le
tient ; sortir du cercle fait tourner plus vite. Rester appuyé sur l'image sans bouger lit la vidéo tant que le doigt
reste posé. Safari demande l'accès « Mouvement et
orientation » au premier appui sur 📱 Gyroscope (sinon : Réglages › Apps › Safari › Mouvement et orientation).

## Disposition (écran d'ordinateur)

Seule la vue d'édition (la vue libre) est affichée : le Plan v1 et le 360 brut ne se voient plus (🎞 les remet, ancienne
disposition). **Un écran** : la vue libre et ses réglages en haut, la timeline, puis les 4 instruments des capteurs en
ligne. **Deux écrans** : dès que la fenêtre de la vue est ouverte (🖥 2ᵉ écran), la vidéo est sur l'autre écran et
celui-ci garde les instruments (en grand, 2 × 2), les réglages et la timeline. Fermer la fenêtre de la vue remet la
disposition à un écran (après ~3 s).

## Deux écrans

Bouton **🖥 2ᵉ écran** (ou Maj+F) : la vue libre s'ouvre seule dans une fenêtre, sur l'autre écran si Chrome le permet
(il le demande une fois), sinon glissez-la. Cliquez dedans (ou F) pour le plein écran. Elle suit la fenêtre des outils :
image, temps, lecture, cadrage, cercle, cible, lignes des skis, gros messages (REC, mode des flèches). Les touches
et le HOTAS pilotent les outils même quand la fenêtre de la vue a le focus.

## Copie sur le Mac (versions)

Quand l'éditeur ouvre les fichiers du serveur local (`scripts/serve_atelier.py`), chaque modification est aussi copiée
sur le Mac, pour tous les clips que le navigateur connaît : `output/atelier_<clip>/atelier360_<clip>.json` (ce que
`directed_shot.py` rend), plus une copie datée dans `output/atelier_<clip>/versions/` toutes les 10 minutes de travail
et à chaque « Exporter les notes ». Le dossier du segment contient ainsi tout ce qu'il faut pour y revenir.

## Raccourcis

`?` dans la page. Espace lecture · ← → image · Maj+← → seconde · A flèche · T note · C clé · I / O début / fin de scène ·
Échap outil clic.
Sur la timeline, un commentaire se déplace en le cliquant-glissant (un simple clic y va, un double-clic le modifie).

## Fichiers locaux ouverts d'office (Mac)

`scripts/serve_atelier.py [DOSSIER]` (dépôt insta360-pipeline) sert un dossier `atelier_<clip>` sur http://localhost:8360
avec CORS et requêtes partielles ; la page essaie cette adresse en premier (après les fichiers posés à côté d'elle), puis
les derniers fichiers gardés sur l'appareil, et seulement ensuite demande les fichiers.

## Mises à jour sans recharger

Les derniers fichiers ouverts restent sur l'appareil (IndexedDB) : recharger la page les rouvre sans repasser par 📂.
La page vérifie toutes les 20 s (et au retour dans l'onglet) si une nouvelle version est publiée. Si oui, elle se
recharge d'elle-même dès que la lecture est en pause, en gardant fichiers, instant, cadrage et notes. Si le mode
gyroscope était actif, un bouton « Reprendre le gyroscope » apparaît (iOS exige un appui pour rendre les capteurs).
Le numéro `BUILD` de index.html est mis à jour à chaque commit par le hook `.git/hooks/pre-commit`.

## Noms

(English names: see « English (v2.42) » at the top.)

- **⚫ Viseur** (rond noir) : où le plan regarde ; enregistré dans les clés ; en Rec il reste au centre.
- **✚ Croix** (deux lignes fines à travers toute la vue) : le centre de la vue d’édition.
- **◆ Cible** (losange vert) : le point suivi par les modes 🎯 (tête, mouvement, skis, pente, regard, personne).
- **Enregistrement** : la vue pilotée image par image (Rec), lissée ; « suivre l'enregistrement » / socle SE la relit.
  Sur la timeline c'est la bande verte : un clic sélectionne le passage enregistré (cadre blanc), Suppr / ⌫ l'efface, SE le relit.

- **v2.46 — plus de barre du haut** : puces de la vue (cliquables, colorées quand engagées) : ⚫ Viseur, projection, Vue libre / ressort,
  🎯 Suivi, Viseur → Cible, lecture / pause (en bas à droite), sensibilité ; outils en haut à droite (⧉ deux écrans, # tags, ⚙ réglages,
  ◐ clair / sombre, ? visite, 🐞 bug) ; EN | FR dans Réglages ; version en bas à gauche. **Menus du panneau gauche** (▸ / ▾) : Clip,
  Instruments, Boutons du HOTAS à l’écran (surlignés quand engagés), Enregistrements (passages, « ● Enregistrer », réglages du passage
  appliqués tout de suite), Commentaires. **Bandeau du commentaire courant** en haut au centre de la vue. **Raccord** : A | B sur les cartes.
- **Aperçu** (v2.41) : « ▶ Aperçu » sur la page d'ouverture = l'éditeur avec la démo `v2/demo/` (10 s de 008_s01, faite par
  `scripts/make_demo.py` du pipeline), rien n'est enregistré.
- **Raccord** (v2.39 ; v2.46 : « A » sur un clip puis « B » sur le suivant, ou glisser leurs images sur le cartouche A | B) : navigateur des clips, « Raccord… » sur un clip puis « début ici » sur le suivant : fin du 1er + début du 2nd
  (5 s chacun par défaut) comme un seul clip, pour ajuster la continuité du mouvement ; chaque partie est enregistrée dans son clip
  (`serve_atelier.py` `/api/join`, dossier `output/raccords/<a>+<b>/`).
- **Clavier** (v2.38) : Réglages → Clavier, chaque touche se change (cliquer la touche, appuyer sur la nouvelle ; une touche déjà
  prise quitte son ancienne place ; ✕ = aucune ; « Touches par défaut »). Stockage `atelier360v2:keys` (seulement les changements).
- **Lignes de commentaires** (v2.36) : sous l'Enregistrement, une ligne au départ, « ＋ » en ajoute (double clic sur le nom :
  renommer). Double clic sur une ligne = un commentaire là ; un commentaire peut couvrir un passage (« jusqu'à img »)
  — v2.40 : cliquer-glisser sur une partie vide d'une ligne = un commentaire sur ce passage.
- **Tag** (v2.36) : « #flor » dans un commentaire, proposé en tapant # ; catégorie (personne, action, lieu, plan, autre) + description.
  **Navigateur des tags** : bouton Tags / touche T (ajouter, renommer, décrire, supprimer dans tous les clips, filtrer).
- **Navigateur des clips** (v2.36) : menu Clip du panneau gauche (v2.46), « Tous… » / touche C ; renommer (le nom d'origine reste affiché), ouvrir un autre clip.
  v2.37 : tags du clip (« + #tag » sur sa carte), filtre par tags (barre du haut), tri (origine, nom, durée, commentaires, groupés par tag).
  Il passe par `scripts/serve_atelier.py` (`/api/clips`, `/api/tags`, `/api/switch` ; noms dans `output/clips.json`, tags dans `output/tags.json`).

La page `hotas.html` montre le schéma avec l'assignation en cours, les noms et toutes les commandes possibles.
Supprimer l'enregistrement n'a plus de bouton (assignable dans hotas.html, ou « Tout supprimer »).

## Pavé numérique

Touches reconnues par leur position (Verr. num allumé ou non) ; une touche de suivi déjà active repasse en « libre ».

| Touche | Action | Touche | Action |
|---|---|---|---|
| 7 | 🎯 tête | / | projection plat |
| 8 | 🎯 regard | * | fisheye |
| 9 | 🎯 personne | − | planète |
| 4 | 🎯 skis | + | tunnel |
| 5 | 🎯 libre | Entrée | poser une clé |
| 6 | 🎯 sens du mouvement | 0 (et 00) | lecture libre / pause |
| 1 | 🎯 pente | . | ⚫ Viseur suit la ◆ Cible |
| 2 | lignes des skis | 3 | ⚫ Viseur à l'opposé de la ◆ Cible |

## HOTAS (Thrustmaster T.Flight Hotas X)

Branché en USB, Chrome le voit comme une manette non standard ; l'éditeur le pilote d'après
[hotas.html](https://antoine123456.github.io/atelier360/hotas.html) (schéma, test en direct, action par commande, même site
donc lu directement par l'éditeur). Correspondance actuelle :

| Commande | Action |
|---|---|
| Manche gauche/droite (axe 0) | cap : négatif = tourner à gauche |
| Manche avant/arrière (axe 1) | assiette : positif = regarder vers le bas (inversé le 25/12) |
| Rotation du manche | zoom (sens inversé) |
| Manette des gaz | vitesse de défilement : en avant = avance, en arrière = recule, au milieu = arrêt (inactive tant qu'elle n'a pas bougé) |
| Bascule | projection plat → planète |
| Gâchette (bouton 0) | image suivante (répété si maintenu) ; en vue ressort, la vue du moment devient le centre du ressort |
| Pouce (« 2 » du schéma) | mode des flèches, en boucle, affiché en gros au changement : **mouvement** (← → tourner, ↑ ↓ haut / bas) → **saut 1 s** (← → −1 s / +1 s) → **saut image** (← → image par image) ; dans les deux modes de saut, ↑ ↓ vont de clé en clé |
| Chapeau, mode temps | ↑ ↓ : +1 s / −1 s · ← → : clé précédente / suivante |
| Chapeau, mode mouvement | ← → : tourner · ↑ ↓ : regarder plus haut / plus bas |
| Gaz 6 | 🎯 suivi suivant (tête → mouvement → skis → pente → regard → personne) ; le cycle repasse par « libre » |
| Gaz 7 | poser une clé à l'image courante (vue libre actuelle) |
| Gaz 8 | lecture / pause libre : quitte « suivre le plan » et « suivre l'enregistrement », le manche pilote la vue |
| Gaz 5 | projection suivante : plat → fisheye → planète → tunnel (touche P) |
| Socle 11 | ● Rec : lancer / arrêter l'enregistrement du suivi (le ⚫ Viseur reste au centre ; « ● REC » en gros sur la vue) ; à l'arrêt : « Garder l'enregistrement ? » — Entrée garde, ⌫ (retour arrière) annule la prise |
| Socle 12 | ⚫ Viseur suit la ◆ Cible (on / off) |
| Tête 3 | vue **ressort** ↔ **collante** (en suivi et en relecture) : ressort = manche et rotation (zoom) décalent la vue et elle revient sur le point au neutre ; collante = ils la déplacent et elle reste |
| Tête 4 | ⚫ Viseur à l'opposé de la ◆ Cible (on / off) : en suivi, la vue tourne vers l'opposé et le suit ; en Rec le Viseur reste au centre |
| Socle SE | lire le suivi enregistré ; pendant la lecture, pause / reprise en restant sur le suivi ; le manche décale la vue autour du suivi et elle y revient au neutre |
| Socle ST | revenir au début de l'enregistrement (sa première image ; sans enregistrement, le début du clip) |

**Rec HOTAS** : le bouton Rec (socle 11) fixe la cible au centre de l'image et enregistre la vue à chaque image
(lecture ou gaz) dans la piste « faible », comme le mode gyroscope ; les clés manuelles restent prioritaires.
Un second appui arrête et sauvegarde.

## Radio Spektrum NX8

Sur la radio : Paramètres système → Paramètres USB → Mode : **Game Controller**, puis câble USB-C (données). Chrome la voit
comme « Spektrum Radio » : 8 voies, les manches vont à ±0,67 (ramenés à ±1). Elle marche seule ou avec le HOTAS (les manches
s'additionnent). Mêmes rôles que le HOTAS ; tableau aussi dans hotas.html.

| Commande (mode 2) | Action |
|---|---|
| Manche droit ↔ (ailerons, axe 3) | cap : à droite = tourner à droite |
| Manche droit ↕ (profondeur, axe 4) | assiette : en avant = regarder plus haut |
| Manche gauche ↔ (dérive, axe 0) | zoom : à droite = zoomer |
| Manche gauche ↕ (gaz, axe 1) | vitesse de lecture : haut = avance, bas = recule, milieu = arrêt |
| Voie 5 (axe 7) | ● Rec : haut / milieu = enregistrer, bas = arrêter (puis « Garder l'enregistrement ? ») |
| Voie 6 (axe 2) | — (suit les gaz dans le modèle actuel) |
| Voie 7, inter 3 positions (axe 5) | 🎯 suivi : bas = libre, milieu = tête, haut = skis |
| Voie 8, potentiomètre (axe 6) | projection continue plat → planète |

Les inters n'agissent qu'en changeant de position ; pour choisir lesquels, les affecter aux voies 5–8 dans la radio. Bouger
une commande affiche « Radio voie N → action ». Les boutons de la radio ne font que répéter les positions des inters.

## Itérations et plein écran

- **Itérations** (menu dans l'en-tête, ＋ pour en créer une) : chaque itération a ses propres clés, notes, scènes et
  suivis. Une nouvelle itération part de zéro ou copie ce que l'on coche dans l'itération actuelle. L'export porte le
  numéro (`atelier360_<clip>_itN.json`), toujours lisible par `directed_shot.py`.
- **🗑 Tout supprimer** (en-tête) : efface clés, notes, scènes et suivis de l'itération en cours, après confirmation.
- **▶ Lire le suivi** (vue libre) : lit la vidéo, la vue pilotée par le suivi enregistré (clés + gyroscope / Rec HOTAS) ;
  repart du début du suivi si l'on est en dehors. Action « Lire le suivi enregistré » disponible pour le HOTAS.
- **Plein écran** de la vue libre : bouton ⛶ ou touche F (Échap pour sortir) ; H ou le bouton HUD affiche ou cache les
  informations (temps, cible, messages, joystick). Sans HUD, les deux boutons réapparaissent quand on bouge la souris.

## Suivi d'un point d'intérêt (🎯)

Bouton **🎯 Suivi** (vue libre et mode gyroscope), touche **S** (Maj+S en arrière), bouton 6 des gaz :
libre → **tête** → **mouvement** → **skis** → **pente** → **regard** → **personne**. La vue se centre sur le point (losange vert) et le suit ;
toutes les rotations (manche, chapeau, joystick, doigt, curseurs, gyroscope) deviennent un décalage autour de ce point,
gardé quand il bouge. Exception : le **manche du HOTAS** fait regarder autour du point comme un ressort
(plein débattement ≈ 100° de côté, 60° en haut / bas) et la vue revient sur le point quand on le lâche.
« Recentrer » (action HOTAS à assigner dans hotas.html, ⟲ en gyroscope) revient pile sur le point.
Rec et Lire le suivi fonctionnent pareil : c'est la vue obtenue qui est enregistrée.

Les points viennent de `targets.json`, produit par `scripts/track_targets.py output/atelier_<clip>` (détection de
personnes YOLOX et de visages YuNet sur la vidéo 360) ; sans ce fichier, seuls skis et pente sont disponibles (calculés
depuis data.json). Tête = visage, sinon haut de la personne la plus proche ; mouvement = direction du déplacement (3D, réactive) ; skis = axe de vos skis repérés vue de dessus (sinon le déplacement), couché le long de la pente ; pente =
déplacement moyenné sur ~6 s ; regard = orientation du visage quand il est visible, sinon celle du casque (fentes
d'aération, `scripts/track_gaze.py`), interpolée entre deux passages sans saut ; personne = la personne la plus proche après le skieur, gardée 1 s quand elle disparaît.

**⫽ Lignes des skis** (bouton de la vue libre, touche G, action HOTAS « Lignes des skis ») : chaque ski a sa
ligne (orange sur le ski, jaune dans son axe vers l'avant) — les deux skis ne sont pas forcément parallèles — plus des
parallèles fines tous les mètres. Les skis viennent de `scripts/track_skis.py output/atelier_<clip>` (à lancer après
`track_targets.py`, ~5 min) : le 360 est projeté sur la neige (vue de dessus), chaque ski est suivi séparément à chaque
image (bandes étroites non-neige trouvées par segments de droite, couleur des skis apprise sur le clip, écartement
habituel des deux skis, boîtes YOLOX « skis »), puis un modèle de mouvement par ski (la spatule ne peut pas bouger de
plus de 8 cm ni tourner de plus de 10° d'une image à l'autre : une détection qui la téléporterait est ignorée ; lissage
Kalman aller-retour, sans retard).
Le sol est supposé 1,4 m sous la caméra et incliné comme la pente.
