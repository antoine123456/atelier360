# Atelier 360

Éditeur de revue pour des plans tirés d'une vidéo 360 (Insta360) : le plan monté et la vidéo 360 d'origine défilent
ensemble, image par image. On y dessine des flèches et des notes, on marque des scènes à couper, et on dirige une
**vue libre** (cap, assiette, roulis, champ, projection plat → planète) avec des **clés de caméra**. Entre deux clés,
la cible se déplace sur la sphère et la vue la suit (« suivre la cible »).

**En ligne : https://antoine123456.github.io/atelier360/**

**Nouvelle version (peau neuve) : https://antoine123456.github.io/atelier360/v2/** — à essayer avant qu'elle remplace celle-ci.

## Version 2 (`v2/`)

Réécriture complète, en petits modules (`v2/js/` : `store` fichiers et enregistrement, `view` vue WebGL, `video`, `controls` HOTAS + pavé + clavier,
`stick` vue libre / ressort, `track` suivis 🎯, `rec` Rec / boucle / relecture, `timeline`, `notes` annotations, `instruments`, `screens` deux écrans,
`settings` réglages des manettes). Thème clair / sombre automatique (celui du système).

- **Une seule vidéo** : la vue d'édition (le 360 stabilisé et remis à niveau). Plus de Plan v1 / 360 brut à l'écran, plus de flèches sur les vidéos,
  plus de clés à poser ni d'itérations ; les clés, scènes et notes déjà dans les fichiers sont gardées telles quelles (le rendu s'en sert toujours).
- **v2.02 (27/12)** : ⚫ Viseur et ◆ Cible creux comme en v1 ; instruments et annotations à gauche de la vidéo ; bouton « image actuelle »
  dans le formulaire d'annotation ; stabilisation de la prévisualisation remise comme en v1 (la vidéo reste rendue, minuscule, pour que
  `requestVideoFrameCallback` donne la rotation de l'image affichée) ; **l'attribution du HOTAS est celle de `v2/hotas-binding.json`** (dans le dépôt : l'attribution v1 réelle ;
  un changement fait dans les réglages v2 reste un écart local montré en orange, « Copier pour Claude » pour en faire la référence) ;
  **ST** = début du passage enregistré courant, appui suivant le précédent… et lecture (même sans enregistrement) ; **8** = début du suivant et lecture
  (lecture / pause : pavé 0, Espace, gaz) ; **12 maintenu 2 s** dans un passage enregistré le supprime (sinon il annule la prise demandée) ;
  le 2ᵉ écran est une extension de l'éditeur (il n'ouvre aucun fichier) ; schémas du HOTAS X et du pavé numérique. Ce qui a marché : `REFERENCE.md`.
- **Barre du haut** : v2.02, clip, ⚫ Viseur, projection et champ, vue libre / ressort, **REC** (point rouge + durée) puis la question
  « Garder la prise ? » (12 court / ⏎ garder · 12 maintenu 2 s avec barre de progression / ⌫ annuler · 11 continuer depuis la fin).
- **Pastilles discrètes** dans les coins de la vidéo : image et temps, suivi, mode des flèches, gaz / lecture ; les changements de mode passent en bref au centre.
- **Instruments** (horizon, cap, caméra, forces G) de la vue éditée, masquables (bouton ou I).
- **Timeline** : temps, mouvement, enregistrement (clic sur la bande verte = sélectionner le passage : Relire / Supprimer… avec confirmation), annotations.
- **Annotations** (« + Annoter ici », N, ou double-clic sur la ligne Annotations) : Instruction, Coupe (img a → b), Transition, Texte ; glisser pour déplacer.
  Enregistrées dans `notes` : `{target:'timeline', kind: instruction|cut|transition|text, frame, frame2?, text}` ; `render_atelier.py` les liste.
- **Deux écrans** : « 2 écrans » ouvre la vidéo seule dans une fenêtre (sur l'autre écran si Chrome le permet), qui reçoit tout de l'éditeur ; cet écran-ci garde la ligne d'état,
  les instruments, les annotations, le schéma du HOTAS et du pavé avec leurs actions, et la timeline.
- **Réglages** : le schéma du HOTAS X (gaz à gauche, manche à droite, socle SE ST 11 12) et celui du pavé numérique, l'action écrite à côté de chaque commande
  (la commande pressée s'allume ; clic = sa liste), une liste d'actions par commande, « inverser » pour les axes, et un petit rectangle par axe qui montre
  l'entrée en direct (zone morte grise autour du point de repos, trait vert quand l'axe agit). Gardé dans ce navigateur (`atelier360v2:hotas`, `atelier360v2:numpad`).
- **Gâchette** : un appui = une image, maintenu = répète ; relâcher arrête toujours. Un pas image met les gaz en pause jusqu'à ce qu'on les bouge ;
  cran d'arrêt des gaz ±20 %. Les gaz en avant lisent la vidéo à cette vitesse (fluide), en arrière image par image.
- Enregistrement : même fichier qu'avant (`atelier360_<clip>.json` via le serveur du Mac, versions datées), `editor: "v2.02 <build>"`.
- Clavier : Espace lecture · ← → image (Maj : 1 s) · ↑ ↓ assiette · ⏎ garder · ⌫ annuler · R Rec · E relire · Début / Fin = passage enregistré précédent / suivant ·
  P projection · S suivi · L libre / ressort · G lignes des skis · N annoter · I instruments · Suppr = supprimer le passage sélectionné.

Page autonome, sans serveur ni compte : rien n'est envoyé, tout reste dans le navigateur (localStorage).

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
ligne. **Deux écrans** : dès que la fenêtre de la vue est ouverte (🖥 2ᵉ écran), cet écran-ci ne garde que les
instruments (en grand, 2 × 2), les réglages et la timeline ; la vidéo est sur l'autre écran. Fermer la fenêtre de la vue
remet la disposition à un écran (après ~3 s).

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
Le numéro `BUILD` de index.html est mis à jour à chaque commit par le hook `.git/hooks/pre-commit` ; il s'affiche en bas à
droite de l'écran (`vAAAA.MM.JJ-HHMM`, aussi en plein écran) pour vérifier quelle version est ouverte.

## Noms

- **⚫ Viseur** (rond noir) : où le plan regarde ; enregistré dans les clés ; en Rec, et dès que le HOTAS ou la radio pilote (vue libre / ressort), il reste au centre (sauf mode viser, 12 et Tête 4) ; sans manette et sans rien d'enregistré (ni clé ni suivi), il suit le Plan v1 (le plan pré-traité).
- **◆ Cible** (losange vert) : le point suivi par les modes 🎯 (tête, mouvement, skis, pente, regard, personne).
- **Enregistrement** : la vue pilotée image par image (Rec), lissée ; « suivre l'enregistrement » / socle SE la relit.
  Sur la timeline c'est la bande verte : un clic sélectionne le passage enregistré (cadre blanc), Suppr / ⌫ l'efface, SE le relit.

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
| Gâchette (bouton 0) | image suivante (répété si maintenu) ; un pas image met les gaz en pause jusqu'à ce qu'on les bouge (des gaz laissés un peu hors du cran du milieu ne font plus défiler image par image) ; cran d'arrêt des gaz élargi (±20 %) |
| Pouce (« 2 » du schéma) | mode des flèches, en boucle, affiché en gros au changement : **mouvement** (← → tourner, ↑ ↓ haut / bas) → **saut 1 s** (← → −1 s / +1 s) → **saut image** (← → image par image) ; dans les deux modes de saut, ↑ ↓ vont de clé en clé |
| Chapeau, mode temps | ↑ ↓ : +1 s / −1 s · ← → : clé précédente / suivante |
| Chapeau, mode mouvement | ← → : tourner · ↑ ↓ : regarder plus haut / plus bas |
| Gaz 6 | 🎯 suivi suivant (tête → mouvement → skis → pente → regard → personne) ; le cycle repasse par « libre » |
| Gaz 7 | ⚫ Viseur suit la ◆ Cible (on / off) — depuis le 27/12 (avant : poser une clé, toujours sur Entrée du pavé numérique) |
| Gaz 8 | lecture / pause libre : quitte « suivre le plan » et « suivre l'enregistrement », le manche pilote la vue |
| Gaz 5 | projection suivante : plat → fisheye → planète → tunnel (touche P) |
| Socle 11 | ● Rec : lancer / arrêter l'enregistrement du suivi (le ⚫ Viseur reste au centre ; « ● REC » en gros sur la vue) ; à l'arrêt : « Garder l'enregistrement ? » — la prise se relit en boucle (vue sur le suivi) ; Entrée garde, ⌫ (retour arrière) annule la prise, Rec à nouveau revient à sa dernière image (avec sa vue) pour la continuer |
| Socle 12 | après un Rec : appui court = garder la prise, maintenu 2 s (barre de progression) = l'annuler ; ne supprime jamais un enregistrement gardé |
| (2 écrans) | une ligne d'état en haut des réglages reprend les messages affichés sur la vidéo (REC, modes, manette, temps) |
| Tête 3 | **vue libre** ↔ **vue ressort** (le ⚫ Viseur reste au centre de la vue dans les deux, dès que le HOTAS ou la radio pilote) : vue libre = le manche et la rotation (zoom) déplacent la vue et le Viseur, ils restent où on les laisse (en suivi et en relecture, comme décalage autour du point / de l'enregistrement) ; vue ressort = la vue et le Viseur reviennent toujours là où le mode ressort a été activé (en suivi / relecture : ce même décalage autour du point ; choisir un suivi, lancer une relecture ou la lecture libre remet ce point de retour à la position du moment) |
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
| Manche gauche ↕ (gaz, axe 1) | vitesse de lecture : bas = arrêt, plus haut = avance plus vite (pas de cran au milieu) |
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
