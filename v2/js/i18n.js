// v2.42 — English / French. The source stays French (index.html and the modules); in English every text the page shows is
// translated on the way in: the DOM (text nodes, title / placeholder / aria-label, watched by a MutationObserver, so chips,
// status lines and lists need no change), confirm / alert / prompt, and the canvas fillText (exact strings only).
// Dictionary: one line per text, French ⇥ English. {} = a variable part (numbers, names: translated themselves when they
// are in the dictionary). Language: localStorage atelier360v2:lang (en by default), the EN | FR switch reloads the page.
// The journal stays in French. A French text without a translation is noted in window.__i18nMiss (headless tests).
export const LANG = (() => { const q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'fr') return q; // ?lang=fr: this page only
  const nav = /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en'; // v2.46: the browser's language until EN | FR is chosen (Réglages)
  try { return localStorage.getItem('atelier360v2:lang') || nav; } catch { return nav; } })();
export const EN = LANG === 'en';
export function setLang(l) { try { localStorage.setItem('atelier360v2:lang', l); } catch {} location.reload(); }

const RAW = `
Atelier 360 · vue	Atelier 360 · view
Atelier 360 · raccord {}	Atelier 360 · transition {}
Les clips : ouvrir, renommer (C)	Clips: open, rename (C)
Viseur : au centre	Aim: centred
Viseur : au centre (REC)	Aim: centred (REC)
Viseur : sur la Cible	Aim: on the Target
Viseur : opposé à la Cible	Aim: opposite the Target
Viseur : Plan v1	Aim: v1 shot
Viseur → Cible	Aim → Target
Viseur ↔ opposé	Aim ↔ opposite
Viseur ↔ opposé de la Cible	Aim ↔ opposite the Target
Viseur ↔	Aim ↔
Viseur ↕	Aim ↕
Viseur libre (au centre)	Free Aim (centred)
Viseur recentré sur la Cible (encore 7 : libre)	Aim back on the Target (7 again: free)
Viseur recentré à l’opposé de la Cible	Aim back opposite the Target
Viseur sur la Cible · Vue libre (7 maintenu : Viseur libre)	Aim on the Target · Free view (hold 7: free Aim)
Viseur opposé à la Cible	Aim opposite the Target
Viseur suit la Cible	Aim follows the Target
Pas de Cible : choisissez un suivi (gaz 6)	No Target: choose a tracking mode (throttle 6)
Vue libre	Free view
Vue ressort	Spring view
Vue libre ↔ vue ressort	Free view ↔ spring view
Vue libre ↔ ressort	Free view ↔ spring
Vue libre : le manche déplace la vue et le Viseur, ils restent	Free view: the stick moves the view and the Aim, they stay there
Vue ressort : retour ici au neutre	Spring view: back here at neutral
Vue d’édition	Edited view
libre	free
ressort	spring
libre / ressort	free / spring
vue libre ↔ ressort	free view ↔ spring
Normale	Normal
Fisheye	Fisheye
Petite planète	Little planet
Tunnel	Tunnel
Normale {}°	Normal {}°
Fisheye {}°	Fisheye {}°
Petite planète {}°	Little planet {}°
Tunnel {}°	Tunnel {}°
{} · champ {}°	{} · field {}°
normale · champ {}°	normal · field {}°
fisheye · champ {}°	fisheye · field {}°
petite planète · champ {}°	little planet · field {}°
tunnel · champ {}°	tunnel · field {}°
Projection	Projection
projection	projection
Projection →	Projection →
Projection → {}	Projection → {}
Projection suivante	Next projection
projection suivante	next projection
Projection : normale	Projection: normal
Projection : fisheye	Projection: fisheye
Projection : petite planète	Projection: little planet
Projection : tunnel	Projection: tunnel
Relecture : la projection enregistrée est jouée telle quelle	Replay: the recorded projection is played as it is
WebGL indisponible	WebGL unavailable
Ouvrir la vidéo dans une fenêtre à part (autre écran)	Open the video in a separate window (other screen)
Revenir à un seul écran (ferme la fenêtre vidéo)	Back to one screen (closes the video window)
1 écran	1 screen
2 écrans	2 screens
Les tags des commentaires (T)	Comment tags (T)
Tags	Tags
Tags…	Tags…
Réglages	Settings
Noter un bug dans le journal (touche B) : l’instant, l’état de l’éditeur et des manettes. Maj + clic : télécharger le journal	Note a bug in the journal (key B): the moment, the state of the editor and the controllers. Shift + click: download the journal
Capteurs ou boutons	Sensors or buttons
Capteurs	Sensors
Les instruments de la vue éditée	Instruments of the edited view
Les boutons du HOTAS à l’écran (sans la manette)	The HOTAS buttons on screen (without the controller)
Boutons	Buttons
Boutons du HOTAS à l’écran	On-screen HOTAS buttons
Masquer	Hide
Instruments	Instruments
Instruments ✓	Instruments ✓
Instruments (afficher / masquer)	Instruments (show / hide)
Horizon	Horizon
Cap	Heading
Caméra	Camera
Forces G	G-forces
Assiette	Pitch
Roulis	Roll
Zoom	Zoom
arrière	back
ciel	sky
sol	ground
freine	brakes
roulis {}°	roll {}°
tangage {}°	pitch {}°
accélère	speeds up
vue {}° du déplacement	view {}° from travel
HOTAS · boutons attribués	HOTAS · assigned buttons
HOTAS · Thrustmaster T.Flight HOTAS X	HOTAS · Thrustmaster T.Flight HOTAS X
Pavé numérique	Numpad
Commentaires	Comments
Commentaire	Comment
Instruction	Instruction
Coupe	Cut
Transition	Transition
Personnes	People
Personne	Person
Plan	Shot
Ligne de la timeline	Timeline line
Image de début	Start frame
Image de fin	End frame
Mettre l’image affichée	Use the frame shown
Mettre l’image affichée comme fin du passage	Use the frame shown as the end of the passage
image actuelle	current frame
jusqu’à img	to frame
img	fr.
img {} ·	fr. {} ·
img {} / {} · reste {} · {}	fr. {} / {} · {} left · {}
img {} → {} ·	fr. {} → {} ·
img {} · {}	fr. {} · {}
img {} → {} · {}	fr. {} → {} · {}
Commentaire… #tag pour les personnes, actions…	Comment… #tag for people, actions…
Texte de l’annotation	Comment text
Supprimer	Delete
Annuler	Cancel
Enregistrer	Save
Fermer	Close
Ajouter	Add
Ouvrir	Open
Retour	Back
Trier	Sort
nom	name
+ Annoter ici	+ Comment here
Annoter ici	Comment here
Lecture simple : la vue suit le manche · Relecture : la vue joue exactement l’enregistrement	Simple playback: the view follows the stick · Replay: the view plays exactly the recording
Suivi : libre	Tracking: free
Suivi : {}	Tracking: {}
Suivi : tête	Tracking: head
Suivi : regard	Tracking: gaze
Suivi : personne	Tracking: person
Suivi : skis	Tracking: skis
Suivi : sens du mouvement	Tracking: direction of travel
Suivi : pente	Tracking: slope
Suivi suivant · maintenu : aucun suivi	Next tracking · held: no tracking
Suivi suivant · maintenu : aucun	Next tracking · held: none
suivi suivant (maintenu : aucun suivi)	next tracking (held: no tracking)
suivi · tenu : aucun	tracking · held: none
Suivi précédent	Previous tracking
Suivi libre	Free tracking
Pas de suivi « {} » sur ce segment	No « {} » tracking on this segment
{} · ◆ Cible affichée, la vue ne la suit pas (7 : le Viseur la suit)	{} · ◆ Target shown, the view does not follow it (7: the Aim follows it)
· ◆ Cible affichée, la vue ne la suit pas (7 : le Viseur la suit)	· ◆ Target shown, the view does not follow it (7: the Aim follows it)
tête	head
regard	gaze
personne	person
skis	skis
pente	slope
sens du mouvement	direction of travel
🎯 tête	🎯 head
🎯 regard	🎯 gaze
🎯 personne	🎯 person
🎯 skis	🎯 skis
🎯 libre	🎯 free
🎯 sens du mouvement	🎯 direction of travel
🎯 pente	🎯 slope
Flèches : image	Arrows: frame
Flèches : mouvement	Arrows: move
Flèches : 1 s	Arrows: 1 s
Flèches : sensibilité	Arrows: sensitivity
Flèches : mode	Arrows: mode
Flèches (selon le mode du 2)	Arrows (as set by 2)
Flèches : mouvement / 1 s / image / sensibilité	Arrows: move / 1 s / frame / sensitivity
flèches : mouvement / 1 s / image / sensibilité	arrows: move / 1 s / frame / sensitivity
Flèches : tourner / regarder	Arrows: turn / look
Flèches : ± 1 s · ↑ ↓ annotations	Arrows: ± 1 s · ↑ ↓ comments
Flèches : ± 1 image · ↑ ↓ annotations	Arrows: ± 1 frame · ↑ ↓ comments
Flèches : sensibilité · ↑ ↓ manche · → ← zoom	Arrows: sensitivity · ↑ ↓ stick · → ← zoom
Flèches (selon leur mode ; ⇧ + ← → = ± 1 s)	Arrows (as their mode; ⇧ + ← → = ± 1 s)
Flèches ← ↑ ↓ →	Arrows ← ↑ ↓ →
Fonction des flèches	Arrow function
Fonction des flèches : cliquer pour changer (= bouton 2)	Arrow function: click to change (= button 2)
Sensibilité des axes : 2 jusqu’à « Flèches : sensibilité », puis ↑ ↓ manche, → ← zoom	Axis sensitivity: 2 until « Arrows: sensitivity », then ↑ ↓ stick, → ← zoom
sens. manche ×{} · zoom ×{}	stick sens. ×{} · zoom ×{}
Sensibilité {} ×{}	Sensitivity {} ×{}
manche (cap / assiette)	stick (heading / pitch)
· ↑ ↓ manche · → ← zoom	· ↑ ↓ stick · → ← zoom
{} · ↑ ↓ manche · → ← zoom	{} · ↑ ↓ stick · → ← zoom
mode flèches	arrow mode
gaz ■ arrêt	throttle ■ stop
gaz {} ×{}	throttle {} ×{}
gaz	throttle
▶ lecture ×{}	▶ playing ×{}
Temps	Time
Mouvement	Motion
Enregistrement	Recording
Timeline : cliquer pour aller à une image, sur la bande verte pour sélectionner un passage enregistré	Timeline: click to go to a frame, on the green strip to select a recorded run
Relire	Replay
Supprimer ce passage…	Delete this run…
Désélectionner	Deselect
Réglages des manettes	Controller settings
Refaire l’attribution	Redo the assignment
Copier pour Claude	Copy for Claude
Revenir à la référence	Back to the reference
Retour à l’éditeur	Back to the editor
Refaire l’attribution · étape	Redo the assignment · step
Passer (garder l’actuelle)	Skip (keep the current one)
Terminer et enregistrer	Finish and save
Manette des gaz	Throttle
MANETTE DES GAZ	THROTTLE
Manche et socle	Stick and base
MANCHE	STICK
Manche	Stick
Cliquez une commande sur le dessin pour choisir son action. Rectangle : zone grise = zone morte autour du point de repos appris · trait = position actuelle (vert quand elle agit). La commande pressée s’allume en bleu. HOME, PRESET et MAPPING ne sont pas vus par le navigateur.	Click a control on the drawing to choose its action. Rectangle: grey area = dead zone around the learnt rest point · line = current position (green when it acts). The pressed control lights up in blue. HOME, PRESET and MAPPING are not seen by the browser.
Clavier	Keyboard
Clavier :	Keyboard:
Touches par défaut	Default keys
Cliquez une touche puis appuyez sur la nouvelle. Une touche déjà prise quitte son ancienne place. ✕ = aucune touche.	Click a key, then press the new one. A key already in use leaves its old place. ✕ = no key.
Tags des commentaires · tous les clips	Comment tags · all clips
Chercher ou nouveau tag (ex. flor, chute, virage)	Search or new tag (e.g. flor, fall, turn)
Chercher ou créer un tag	Search or create a tag
Dans un commentaire, tapez	In a comment, type
: les tags sont proposés (↑ ↓, Tab ou Entrée). Renommer ou supprimer un tag change aussi les commentaires de tous les clips (le mot reste, sans #). « Filtrer » : seuls ses commentaires sont montrés (timeline et liste).	: tags are suggested (↑ ↓, Tab or Enter). Renaming or deleting a tag also changes the comments of every clip (the word stays, without #). « Filter »: only its comments are shown (timeline and list).
Clips	Clips
Clips · dossiers output/atelier_…	Clips · folders output/atelier_…
Chercher (nom, original, tag)	Search (name, original, tag)
Chercher un clip	Search a clip
Raccord : secondes de fin du 1er clip et de début du 2nd	Transition: seconds of the end of the 1st clip and of the start of the 2nd
Raccord	Transition
Raccord…	Transition…
Raccord {} → {}	Transition {} → {}
Raccord {} → {}…	Transition {} → {}…
Raccord impossible :	Transition failed:
Raccord : fin de {} → choisissez le clip qui suit (« début ici »)	Transition: end of {} → choose the clip that follows (« start here »)
Préparation du raccord {} → {} ({} s + {} s)…	Preparing the transition {} → {} ({} s + {} s)…
{} fin {} s + {} début	{} end {} s + {} start
fin ici ✕	end here ✕
début ici	start here
Trier les clips	Sort the clips
nom d’origine	original name
durée	duration
commentaires	comments
par tag (groupés)	by tag (grouped)
Cliquez le nom pour renommer (l’identifiant reste devant) · A puis B sur deux cartes (ou glisser leurs images sur A | B) : le raccord · « + #tag » : un tag au clip (clic sur un tag du clip : le retirer) · tags du haut : ne garder que les clips qui les ont tous · « Ouvrir » enregistre ce clip puis ouvre l’autre.	Click the name to rename (the identifier stays in front) · A then B on two cards (or drag their pictures onto A | B): the transition · « + #tag »: a tag on the clip (click a clip tag: remove it) · tags at the top: keep only the clips that have them all · « Open » saves this clip, then opens the other.
La liste des clips vient du serveur du Mac (	The clip list comes from the Mac's server (
) : il ne répond pas.	): it does not answer.
Tag du clip · clic : retirer	Clip tag · click: remove
Renommer (vide = nom d’origine)	Rename (empty = original name)
Nom du clip	Clip name
Nom d’origine	Original name
+ #tag	+ #tag
Ajouter un tag au clip	Add a tag to the clip
· segment {} · à {} du fichier	· segment {} · at {} in the file
{} commentaire(s) {}	{} comment(s) {}
{} commentaire(s)	{} comment(s)
Aucun tag : « + #tag » sur une carte.	No tags: « + #tag » on a card.
Aucun clip ne correspond.	No clip matches.
Sans tag	No tag
Tags impossibles :	Tags failed:
Renommage impossible :	Rename failed:
Ouverture impossible :	Open failed:
{} s’appelle maintenant « {} »	{} is now called « {} »
{} : nom d’origine	{}: original name
Arrêtez l’enregistrement d’abord	Stop the recording first
Ouverture de {}…	Opening {}…
Ouvrez le dossier d’un segment (	Open a segment's folder (
, et si possible	, and if possible
et	and
Sur le Mac,	On the Mac,
les sert sur http://localhost:8360 : l’éditeur les ouvre alors tout seul et enregistre chaque changement dans le dossier.	serves them on http://localhost:8360: the editor then opens them by itself and saves every change in the folder.
Fichiers du segment	Segment files
Ouvrir l’éditeur avec un court segment de démonstration (10 s, rien n’est enregistré)	Open the editor with a short demo segment (10 s, nothing is saved)
▶ Aperçu	▶ Preview
Aperçu : segment de démonstration, rien n’est enregistré	Preview: demo segment, nothing is saved
Image suivante	Next frame
Image précédente	Previous frame
image suivante	next frame
image +1	frame +1
image −1	frame −1
± 1 image	± 1 frame
⚫ Viseur sur la ◆ Cible + Vue libre · maintenu : Viseur libre	⚫ Aim on the ◆ Target + Free view · held: free Aim
⚫ Viseur sur la ◆ Cible + Vue libre (maintenu : Viseur libre)	⚫ Aim on the ◆ Target + Free view (held: free Aim)
⚫ Viseur libre	⚫ Free Aim
⚫ Viseur opposé à la ◆ Cible	⚫ Aim opposite the ◆ Target
⚫ sur la ◆ + Vue libre · maintenu : Viseur libre	⚫ on the ◆ + Free view · held: free Aim
⚫ opposé à la ◆	⚫ opposite the ◆
⚫ suit la ◆	⚫ follows the ◆
⚫ opposé ◆	⚫ opposite ◆
⚫ sur ◆ · tenu : libre	⚫ on ◆ · held: free
Lecture / pause (vue au manche)	Play / pause (view on the stick)
Lecture / pause	Play / pause
lecture / pause	play / pause
Lecture	Playback
lecture	play
Relecture	Replay
Relire l’enregistrement / pause	Replay the recording / pause
Relire l’enregistrement	Replay the recording
relire l’enregistrement	replay the recording
Début de l’enregistrement (puis du précédent… puis de la séquence) ; en lecture, continue	Start of the recording (then of the previous one… then of the sequence); while playing, continues
Fin de l’enregistrement (puis du suivant… puis de la séquence) ; en lecture, continue	End of the recording (then of the next one… then of the sequence); while playing, continues
fin de l’enregistrement (puis du suivant)	end of the recording (then of the next one)
début de l’enregistrement (puis du précédent)	start of the recording (then of the previous one)
⏮ Début enreg. / préc.	⏮ Rec. start / prev.
⏭ Fin enreg. / suiv.	⏭ Rec. end / next
début ⏮	start ⏮
fin ⏭	end ⏭
Rec · arrêt → boucle	Rec · stop → loop
Rec	Rec
● Rec	● Rec
● REC	● REC
12 en Rec	12 in Rec
12 : relire le passage (hors enregistrement) · en Rec : arrêter et garder · Garder ? : garder · maintenu 2 s : annuler / supprimer le passage	12: replay the run (outside recording) · in Rec: stop and keep · Keep?: keep · held 2 s: cancel / delete the run
relire le passage · en Rec : arrêter et garder · Garder ? : garder · maintenu 2 s : annuler / supprimer	replay the run · in Rec: stop and keep · Keep?: keep · held 2 s: cancel / delete
Relire · Rec : garder · 2 s annuler / suppr.	Replay · Rec: keep · 2 s cancel / del.
Relire le passage depuis son début	Replay the run from its start
Relire le passage	Replay the run
Lignes des skis	Ski lines
Lignes des skis masquées	Ski lines hidden
lignes skis	ski lines
Tourner à gauche (maintenu)	Turn left (held)
Tourner à droite (maintenu)	Turn right (held)
Regarder plus haut (maintenu)	Look up (held)
Regarder plus bas (maintenu)	Look down (held)
Zoomer (maintenu)	Zoom in (held)
Dézoomer (maintenu)	Zoom out (held)
Tourner ←	Turn ←
Tourner →	Turn →
Regarder ↑	Look ↑
Regarder ↓	Look ↓
tourner ←	turn ←
tourner →	turn →
regarder ↑	look ↑
regarder ↓	look ↓
Zoomer	Zoom in
Dézoomer	Zoom out
zoom sens. +	zoom sens. +
zoom sens. −	zoom sens. −
manche +	stick +
manche −	stick −
sensibilité	sensitivity
mouvement	move
Horizon à plat	Level horizon
Annotation précédente	Previous comment
Annotation suivante	Next comment
Annotation préc.	Prev. comment
Annotation suiv.	Next comment
annot. préc.	prev. comm.
annot. suiv.	next comm.
🐞 Noter un bug dans le journal	🐞 Note a bug in the journal
🐞 Noter un bug	🐞 Note a bug
Poser une clé	Set a key
Supprimer la clé	Delete the key
Supprimer l’enregistrement	Delete the recording
Suivre l’enregistrement	Follow the recording
Suivre le plan	Follow the shot
Début de scène	Scene start
Fin de scène	Scene end
Échap	Esc
Espace	Space
Entrée	Enter
Suppr	Del
Position dans le temps	Position in time
Vitesse de lecture	Playback speed
Mode viser	Aim mode
Recentrer	Recentre
Note	Note
Modificateur	Modifier
Autre	Other
Rien	Nothing
Garder la prise	Keep the take
garder la prise	keep the take
Annuler la prise	Cancel the take
annuler la prise	cancel the take
Garder la prise ?	Keep the take?
Garder la prise ({} s) ?	Keep the take ({} s)?
Garder la prise ? 12 court · 12 2 s = annuler · Rec continuer	Keep the take? 12 short · 12 2 s = cancel · Rec continue
Garder la prise ? 12 garder · 12 maintenu annuler · 11 continuer	Keep the take? 12 keep · 12 held cancel · 11 continue
garder · tenu : annuler	keep · held: cancel
garder	keep
annuler	cancel
continuer	continue
arrêter et garder	stop and keep
Rien à garder : ⏎ / 12 servent après une prise	Nothing to keep: ⏎ / 12 work after a take
bouton	button
bouton {}	button {}
bouton 🐞	🐞 button
Boutons à l’écran	On-screen buttons
Boutons HOTAS à l’écran	HOTAS buttons on screen
HOTAS en pause : cliquez dans une fenêtre de l’éditeur	HOTAS paused: click in an editor window
HOTAS en pause (focus)	HOTAS paused (focus)
HOTAS connecté	HOTAS connected
HOTAS non détecté	HOTAS not detected
12 maintenu	12 held
{} maintenu	{} held
maintenu	held
axe sans effet	axis without effect
axe {}	axis {}
⚠ manche {} poussé sans effet sur la vue : noté dans le journal	⚠ stick {} pushed without effect on the view: noted in the journal
Navigateur des tags	Tag browser
Navigateur des clips	Clip browser
🐞 Noté dans le journal (	🐞 Noted in the journal (
) : dites-moi ce qui s’est passé	): tell me what happened
🐞 Noté dans le journal ({}) : dites-moi ce qui s’est passé	🐞 Noted in the journal ({}): tell me what happened
↻ Relecture de la prise (en boucle)	↻ Replaying the take (loop)
▶ RELECTURE · bougez pour réenregistrer	▶ REPLAY · move to record over it
⏸ Relecture en pause	⏸ Replay paused
▶ Lecture simple	▶ Simple playback
⏸ Pause	⏸ Pause
Pause	Pause
REC	REC
Supprimer le passage {} → {} ? lâcher = non	Delete the run {} → {}? release = no
Supprimer ce passage ? {} %	Delete this run? {} %
enregistré {} s	recorded {} s
Boucle de la prise {} → {}	Take loop {} → {}
État	State
Souris / trackpad → la vue · molette : zoom · Échap pour quitter	Mouse / trackpad → the view · scroll or pinch: zoom · Esc to leave
Souris libérée	Mouse released
{} ouvert · {} annotation(s), {} s enregistrées	{} open · {} comment(s), {} s recorded
{} ouvert · {} annotation(s), {} s enregistrées, {} clé(s) v1 gardées	{} open · {} comment(s), {} s recorded, {} v1 key(s) kept
image avance toute seule	frame moves by itself
⚠ l’image a bougé sans commande : noté dans le journal	⚠ the frame moved without a command: noted in the journal
Nouvelle version {} prête : rechargez la page (Cmd+R)	New version {} ready: reload the page (Cmd+R)
Erreur :	Error:
Pas d’annotation après	No comment after
Pas d’annotation avant	No comment before
Aucun commentaire avec ce tag.	No comment with this tag.
Aucune annotation. « + Annoter ici », N, ou double clic sur une ligne de la timeline.	No comments. « + Comment here », N, a double click or a click-drag on a timeline line.
Tous les tags (T)	All tags (T)
Ligne {}	Line {}
Il reste une ligne au moins	At least one line stays
Supprimer la ligne « {} » et ses {} commentaire(s) ?	Delete the line « {} » and its {} comment(s)?
Fin de l’enregistrement : vue libre (12 : relire, bougez + 11 : enregistrer)	End of the recording: free view (12: replay, move + 11: record)
REC : suite de la prise depuis {}	REC: take continued from {}
REC : le Viseur reste au centre ; lecture : gaz, pavé 0 ou Espace	REC: the Aim stays centred; play: throttle, numpad 0 or Space
Prise gardée	Take kept
Prise annulée	Take cancelled
Rien d’enregistré à relire	Nothing recorded to replay
▶ Relecture de l’enregistrement {} / {} ({} → {}) · bougez pour réenregistrer par-dessus	▶ Replaying recording {} / {} ({} → {}) · move to record over it
● REC par-dessus depuis {} · 11 : arrêter · 12 : arrêter et garder	● REC over it from {} · 11: stop · 12: stop and keep
▶ Relecture de l’enregistrement	▶ Replaying the recording
⏸ Relecture en pause (la vue reste sur l’enregistrement)	⏸ Replay paused (the view stays on the recording)
⏮ Début de l’enregistrement {} / {} · {} → {}	⏮ Start of recording {} / {} · {} → {}
⏭ Fin de l’enregistrement {} / {} · {} → {}	⏭ End of recording {} / {} · {} → {}
⏮ Début de la séquence	⏮ Start of the sequence
⏭ Fin de la séquence	⏭ End of the sequence
Passage {} → {} supprimé	Run {} → {} deleted
En attente de l’éditeur : ouvrez un segment dans la fenêtre des outils	Waiting for the editor: open a segment in the tools window
Ce navigateur ne relie pas les fenêtres	This browser does not link windows
Un seul écran : l’éditeur a repris la vidéo, fermez cette fenêtre (Cmd+W)	One screen: the editor took the video back, close this window (Cmd+W)
Fenêtre bloquée : autorisez les pop-up pour ce site	Window blocked: allow pop-ups for this site
⇅ inversé	⇅ inverted
· inversé	· inverted
· sens normal	· normal direction
inverser	invert
Thrustmaster T.Flight HOTAS X : manette des gaz à gauche, manche à droite, avec l’action de chaque commande	Thrustmaster T.Flight HOTAS X: throttle on the left, stick on the right, with each control's action
= 0 (une fois)	= 0 (once)
Pavé numérique : chaque touche avec son action	Numpad: every key with its action
chapeau	hat
chapeau (axe {} = {})	hat (axis {} = {})
Entrée de {}	Input of {}
Référence :	Reference:
(dans le dépôt, versionnée : votre attribution v1 réelle du 27/12).	(in the repository, versioned: your real v1 assignment of 27/12).
Modifié dans ce navigateur : {}	Changed in this browser: {}
— « Copier pour Claude » pour en faire la nouvelle référence.	— « Copy for Claude » to make it the new reference.
Aucun changement local.	No local change.
hotas.html (v1) diffère pour : {}.	hotas.html (v1) differs for: {}.
Action de la touche {}	Action of key {}
Boutons du HOTAS (tenus comme eux)	HOTAS buttons (held like them)
Actions directes	Direct actions
Éditeur	Editor
Sortir (vue souris, sélection…)	Leave (mouse view, selection…)
Changer la touche	Change the key
Changer la touche {}	Change the key {}
touche ?	key?
Aucune touche	No key
Appuyez sur la nouvelle touche · Échap : annuler	Press the new key · Esc: cancel
Le pavé numérique se règle dans son propre cadre.	The numpad is set in its own frame.
· n’ont plus de touche : {}	· no longer have a key: {}
{} n’ont plus de touche : {}	{} no longer have a key: {}
flèche	arrow
Clavier (Réglages → Clavier pour changer) :	Keyboard (Settings → Keyboard to change):
connecté · pressez une commande pour la repérer	connected · press a control to find it
{} connecté · pressez une commande pour la repérer	{} connected · press a control to find it
HOTAS non détecté : branchez-le, puis pressez un bouton	HOTAS not detected: plug it in, then press a button
Remettre toutes les touches du clavier par défaut ?	Reset every keyboard key to its default?
Revenir à l’attribution de référence (v2/hotas-binding.json) et aux touches par défaut du pavé ?	Back to the reference assignment (v2/hotas-binding.json) and the default numpad keys?
Attribution copiée : collez-la à Claude pour la garder comme référence	Assignment copied: paste it to Claude to keep it as the reference
Copiez :	Copy:
pas de serveur	no server
Enregistré dans ce navigateur (mode essai : rien envoyé au Mac)	Saved in this browser (test mode: nothing sent to the Mac)
Enregistré dans ce navigateur · {} — sans le serveur du Mac, exportez le fichier	Saved in this browser · {} — without the Mac's server, export the file
Enregistré sur le Mac : {} · {}	Saved on the Mac: {} · {}
Enregistré sur le Mac : {} (+ version datée) · {}	Saved on the Mac: {} (+ dated version) · {}
(+ version datée)	(+ dated version)
Copie sur le Mac impossible :	Copy to the Mac failed:
Copie sur le Mac impossible : {} (gardé dans ce navigateur)	Copy to the Mac failed: {} (kept in this browser)
(gardé dans ce navigateur)	(kept in this browser)
Il manque :	Missing:
Tags gardés dans ce navigateur (serveur du Mac absent)	Tags kept in this browser (no Mac server)
#{} existe déjà	#{} already exists
#{} → #{} : {} commentaire(s) ici	#{} → #{}: {} comment(s) here
#{} → #{} : {} commentaire(s) ici, {} dans les autres clips	#{} → #{}: {} comment(s) here, {} in the other clips
, {} dans les autres clips	, {} in the other clips
Supprimer le tag #{} ? Il est dans {} commentaire(s) ({}) : le « # » y est retiré, le mot reste.	Delete the tag #{}? It is in {} comment(s) ({}): the « # » is removed there, the word stays.
nouveau tag	new tag
+ nouveau	+ new
Nom du tag	Tag name
Catégorie	Category
Description	Description
Ne montrer que les commentaires avec ce tag	Show only the comments with this tag
Supprimer le tag	Delete the tag
Filtrer	Filter
Tous	All
Action	Action
Lieu	Place
autre	other
action	action
lieu	place
Aucun tag ne correspond.	No tag matches.
Aucun tag. Écrivez un nom ci-dessus puis « Ajouter », ou tapez # dans un commentaire.	No tags. Write a name above, then « Add », or type # in a comment.
Un tag : lettres, chiffres, _ ou - (sans espace)	A tag: letters, digits, _ or - (no space)
Un tag : lettres, chiffres, _ ou -	A tag: letters, digits, _ or -
{} ici · {} ailleurs	{} here · {} elsewhere
Clic : ligne courante (N y annote) · double clic : renommer	Click: current line (N comments there) · double click: rename
Supprimer cette ligne	Delete this line
Ajouter une ligne de commentaires	Add a comment line
Passage enregistré img {} → {} ({} → {})	Recorded run fr. {} → {} ({} → {})
Rien d’enregistré ici	Nothing recorded here
Supprimer le passage enregistré img {} → {} ({} images) ?	Delete the recorded run fr. {} → {} ({} frames)?
{} img	{} fr.
pavé	numpad
pavé {}	numpad {}
Cliquez une fois dans la page pour autoriser la lecture	Click once in the page to allow playback
Lecture impossible :	Playback failed:
⚠ La vidéo est partie toute seule : arrêtée, noté dans le journal	⚠ The video started by itself: stopped, noted in the journal
TOURNER la vue : pousse-la dans le sens qui doit tourner vers la DROITE	TURN the view: push it in the direction that should turn to the RIGHT
LEVER / BAISSER le regard : pousse-la dans le sens qui doit faire regarder plus HAUT	RAISE / LOWER the gaze: push it in the direction that should look UP
PENCHER l’horizon : pousse-la dans le sens qui doit pencher vers la DROITE	TILT the horizon: push it in the direction that should tilt to the RIGHT
ZOOMER : bouge-la dans le sens qui doit RAPPROCHER (zoomer)	ZOOM: move it in the direction that should bring CLOSER (zoom in)
changer de PROJECTION : bouge-la dans le sens qui va vers la PETITE PLANÈTE	change PROJECTION: move it in the direction that goes to the LITTLE PLANET
la LECTURE (vitesse) : pousse-la dans le sens qui doit faire AVANCER la vidéo	PLAYBACK (speed): push it in the direction that should move the video FORWARD
DROITE	RIGHT
GAUCHE	LEFT
HAUT	UP
BAS	DOWN
(rien pour l’instant)	(nothing yet)
Bouge la commande qui sert à {}.	Move the control used to {}.
Bouge la commande dessinée en bleu (action : {}).	Move the control drawn in blue (action: {}).
Pousse le chapeau (la petite croix en haut du manche) vers le	Push the hat (the small cross on top of the stick) to the
et garde-le.	and hold it.
Appuie sur le bouton qui doit faire :	Press the button that should do:
{} · {} axes · {} boutons	{} · {} axes · {} buttons
Aucune manette vue par Chrome : branche-la et appuie sur un bouton.	No controller seen by Chrome: plug it in and press a button.
Lâche tout…	Let go of everything…
⚠ {} est déjà pris (étape « {} ») : utilise une autre commande, ou « Retour ».	⚠ {} is already taken (step « {} »): use another control, or « Back ».
Rien ne bouge ? Si la LED à côté de HOME est rouge (mode 4 axes : torsion et bascule partagent un axe), appuie sur HOME pour la passer au vert, puis recommence. Sinon « Passer ».	Nothing moves? If the LED next to HOME is red (4-axis mode: twist and rocker share an axis), press HOME to turn it green, then start again. Otherwise « Skip ».
Attribution enregistrée ({} commandes)	Assignment saved ({} controls)
Attribution copiée : colle-la à Claude pour en faire la référence	Assignment copied: paste it to Claude to make it the reference
Attribution inchangée	Assignment unchanged
Visite guidée de l’éditeur	Guided tour of the editor
Langue	Language
HOTAS {} : {}	HOTAS {}: {}
Action de {}	Action of {}
Annuler le raccord	Cancel the transition
Ouvrir la fin du clip choisi suivie du début de celui‑ci	Open the end of the chosen clip followed by the start of this one
Raccord : la fin de ce clip suivie du début d’un autre, pour ajuster la continuité du mouvement	Transition: the end of this clip followed by the start of another, to match the movement across the cut
(dans le dépôt, versionnée : votre attribution v1 réelle du 27/12). Aucun changement local.	(in the repository, versioned: your real v1 assignment of 27/12). No local change.
noter un bug	note a bug
sortir (vue souris, sélection…)	leave (mouse view, selection…)
{} → {}	{} → {}
{} → {} · n’ont plus de touche : {}	{} → {} · no longer have a key: {}
＋ Nouvelle ligne…	＋ New line…
Nom de la nouvelle ligne	Name of the new line
↗ Flèche	↗ Arrow
◯ Cercle	◯ Circle
✕ dessins	✕ drawings
Dessiner une flèche sur la vue (glisser), attachée à ce commentaire	Draw an arrow on the view (drag), attached to this comment
Dessiner un cercle sur la vue (glisser d’un bord au bord opposé) · clic sur un dessin : le choisir (⌫ efface, glisser le déplace ou le modifie)	Draw a circle on the view (drag from one edge to the opposite edge) · click a drawing to pick it (⌫ deletes it, dragging moves or reshapes it)
Effacer les dessins de ce commentaire	Clear this comment's drawings
{} dessin(s)	{} drawing(s)
· {} dessin(s)	· {} drawing(s)
Flèche : glissez sur la vue, de la base vers la pointe	Arrow: drag on the view, from the base to the tip
Cercle : glissez sur la vue, d’un bord au bord opposé	Circle: drag on the view, from one edge to the opposite edge
Commenter…	Comment…
Un commentaire sur ce passage enregistré	A comment on this recorded run
Modifier ▸	Change ▸
Modifier ▾	Change ▾
Modifier	Edit
Champ, projection ou suivi pour tout le passage	Field, projection or tracking for the whole run
Tout le passage	Whole run
champ	field
Champ en degrés	Field in degrees
Appliquer	Apply
Suivi	Tracking
chaque réglage ne change que lui	each setting changes only itself
champ {}°	field {}°
suivi {}	tracking {}
Passage img {} → {} : {} ({} images) — ⌘Z / Ctrl+Z : annuler	Run fr. {} → {}: {} ({} frames) — ⌘Z / Ctrl+Z: undo
Détails	Details
img {} → {} · {} · ligne :	fr. {} → {} · {} · line:
img {} · {} · ligne :	fr. {} · {} · line:
Commentaire supprimé	Comment deleted
Commentaire vide : rien enregistré	Empty comment: nothing saved
⤓ Revue	⤓ Review
Reprendre vos commentaires de la revue (review.py) sur les rendus de ce clip	Bring in your review.py comments on this clip's renders
Revue indisponible : {}	Review not available: {}
{} / {} nouveaux	{} / {} new
Importer	Import
Aucun commentaire de revue sur les rendus de ce clip.	No review comments on this clip's renders.
import de la revue	review import
{} commentaire(s) de la revue sur la ligne « {} »	{} review comment(s) on the line “{}”
Rien à annuler	Nothing to undo
fin	end
Annulé : {}	Undone: {}
commentaire	comment
suppression du commentaire	deleted comment
déplacement du commentaire	moved comment
nouvelle ligne	new line
nom de la ligne	line name
suppression de la ligne	deleted line
modification du passage	run change
suppression du passage	deleted run
Dessin supprimé	Drawing deleted
Montrer les lignes Temps et Mouvement	Show the Time and Motion rows
Cacher les lignes Temps et Mouvement	Hide the Time and Motion rows
Molette : perspective (double tap : zoom)	Wheel: perspective (double tap: zoom)
Molette : zoom (double tap : perspective)	Wheel: zoom (double tap: perspective)
Commentaire enregistré à {}	Comment saved at {}
Commentaire enregistré à {} · {}	Comment saved at {} · {}
Couleur du tag	Tag colour
Couleur de la catégorie	Category colour
Filtre	Filter
twist	twist
bascule	rocker
hat ↑	hat ↑
hat →	hat →
hat ↓	hat ↓
hat ←	hat ←
Outils	Tools
Réglages : manettes, clavier, langue	Settings: controllers, keyboard, language
Clair / sombre	Light / dark
Signaler un bug : note l’instant et l’état de l’éditeur et des manettes dans le journal, pour Claude (touche B) · Maj + clic : télécharger le journal	Report a bug: notes the moment and the state of the editor and the controllers in the log, for Claude (key B) · Shift + click: download the log
Les clips : ouvrir, renommer, tagger, raccorder (C : tous les clips)	Clips: open, rename, tag, join as a transition (C: all the clips)
Tous…	All…
Tous les clips, triés et filtrés par tag (C)	All the clips, sorted and filtered by tag (C)
Enregistrements	Recordings
Lancer / arrêter l’enregistrement (= Rec du HOTAS)	Start / stop recording (= the HOTAS Rec)
● Enregistrer	● Record
■ Arrêter	■ Stop
▶ Relire	▶ Replay
Supprimer…	Delete…
Tout le passage · appliqué tout de suite	Whole run · applied at once
projection…	projection…
suivi…	tracking…
Le ⚫ Viseur · clic : sur la ◆ Cible (= 7) ; encore : Viseur libre	The ⚫ Aim · click: onto the ◆ Target (= 7); again: free Aim
Projection et champ · clic : projection suivante (= 5, double clic sur la vue)	Projection and field of view · click: next projection (= 5, double click on the view)
Vue libre ↔ vue ressort (= 3)	Free view ↔ spring view (= 3)
Le suivi 🎯 · clic : suivi suivant (= 6) · clic droit : aucun	Tracking 🎯 · click: next tracking (= 6) · right click: none
clic : Viseur libre	click: free Aim
Sensibilité des axes · clic : les flèches la règlent (↑ ↓ manche, → ← zoom) ; encore : les flèches reviennent à l’image	Axis sensitivity · click: the arrows set it (↑ ↓ stick, → ← zoom); again: the arrows step frames again
Lecture / pause (Espace) · Lecture simple : la vue suit le manche · Relecture : la vue joue exactement l’enregistrement	Play / pause (Space) · Simple playback: the view follows the stick · Replay: the view plays the recording exactly
Rien d’enregistré. « ● Enregistrer » (ou Rec du HOTAS), puis avancez la vidéo.	Nothing recorded. « ● Record » (or the HOTAS Rec), then move the video forward.
Thème : celui du système	Theme: the system's
Thème : clair	Theme: light
Thème : sombre	Theme: dark
clic : changer	click: change
vitesse ×{}	speed ×{}
· vue déplacée de {}° en moyenne	· view moved by {}° on average
Passage img {} → {} : {} — aucune image changée (la cible n’est pas connue sur ce passage)	Run fr. {} → {}: {} — no frame changed (the target is not known on this run)
nom…	name…
Glisser sur A ou B du raccord	Drag onto A or B of the transition
Fichier d’origine et temps de la coupe dans ce fichier	Original file and where the cut is in it
Raccord : ce clip en A (sa fin)	Transition: this clip as A (its end)
Raccord : ce clip en B (son début)	Transition: this clip as B (its start)
A sur une carte, ou glisser	A on a card, or drag
B sur une carte, ou glisser	B on a card, or drag
Secondes de fin de A et de début de B	Seconds of the end of A and the start of B
A et B : deux clips différents	A and B: two different clips
Raccord : fin de {} → choisissez B (le clip qui suit)	Transition: end of {} → pick B (the clip after)
Raccord : début de {} → choisissez A (le clip d’avant)	Transition: start of {} → pick A (the clip before)
début	start
ouvert	open
Clip	Clip
La liste des clips vient du serveur du Mac (scripts/serve_atelier.py).	The clip list comes from the Mac's server (scripts/serve_atelier.py).
Les boutons du HOTAS à l’écran (sans la manette) · surlignés quand leur fonction est engagée	The HOTAS buttons on screen (without the controller) · lit while their function is engaged
`;
const D = new Map(), PATS = [];
for (const l of RAW.split('\n')) {
  const i = l.indexOf('\t'); if (i < 1) continue;
  const fr = l.slice(0, i).trim(), en = l.slice(i + 1).trim();
  if (!fr.includes('{}')) { D.set(fr, en); continue; }
  const rx = new RegExp('^' + fr.split('{}').map(s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join(fr.includes('·') ? '(.+?)' : '([^·]+?)') + '$'); // a part never swallows a « · » the text does not have
  PATS.push([rx, en, fr.replace(/\{\}/g, '').length]);
}
PATS.sort((a, b) => b[2] - a[2]); // the most literal text first
const num = s => s.replace(/(\d),(\d)/g, '$1.$2');
const memo = new Map(); let depth = 0;
// one text → English (exact, then the patterns; their variable parts translated when they are known words)
export function tr(s, pats = true) {
  if (!EN || !s) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2].replace(/\s+/g, ' ');
  if (!core) return s;
  const k = (pats ? 'p' : 'x') + core; let r = memo.get(k);
  if (r === undefined) {
    r = D.get(core) ?? null;
    if (r == null && pats && depth < 3) { depth++; try {
      for (const [rx, en] of PATS) { const x = rx.exec(core); if (!x) continue; let j = 1; r = en.replace(/\{\}/g, () => { const v = x[j++]; return D.get(v) ?? (/[A-Za-zÀ-ÿ]{2}/.test(v) ? tr(v) : num(v)); }); break; }
      // a line of parts joined by « · » (status line, lists): each part on its own
      if (r == null && core.includes(' · ')) { const P = core.split(' · '), T = P.map(x => tr(x)); if (T.some((x, j) => x !== P[j])) r = T.join(' · '); }
    } finally { depth--; } }
    if (r == null && pats && /^-?\d+,\d+( s| %)?$/.test(core)) r = num(core);
    if (memo.size > 5000) memo.clear(); memo.set(k, r);
  }
  return r == null ? s : m[1] + r + m[3];
}
// in the code: t('Texte français') (or with values: t('Suivi : {}', name))
export const t = (fr, ...v) => { const s = v.length ? fr.replace(/\{\}/g, () => String(v.shift())) : fr; return tr(s); };

const FR = /[àâçéèêëîïôûùüœÀÉÈÊÇ’«»]|\b(le|la|les|des|du|une|et|ou|sur|dans|pour|avec|sans|pas|vue|clé|suivi|ligne|enregistr\w*|lecture|réglages|annuler|garder|fermer|ajouter|supprimer|aucun\w*|touche\w*|bouton\w*|manche|maintenu|libre|ressort|viseur|cible|gaz|flèches?|pavé|clavier|souris|relire|relecture|prise|raccord)\b/i;
const miss = window.__i18nMiss = new Set();
const ATTR = ['title', 'placeholder', 'aria-label'];
const skip = el => !el || el.closest?.('script,style,textarea,[contenteditable],[translate="no"],code');
function node(n) {
  if (n.nodeType === 3) { const p = n.parentElement; if (skip(p)) return; const v = n.nodeValue, r = tr(v); if (r !== v) n.nodeValue = r; else if (FR.test(v)) miss.add(v.trim()); return; }
  if (n.nodeType !== 1 || skip(n)) return;
  for (const a of ATTR) { const v = n.getAttribute(a); if (v) { const r = tr(v); if (r !== v) n.setAttribute(a, r); else if (FR.test(v)) miss.add(v.trim()); } }
  for (const c of n.childNodes) node(c);
}
export function apply(root = document.documentElement) {
  if (!EN) return;
  document.documentElement.lang = 'en'; node(root);
  new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'characterData') node(m.target);
    else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v) { const r = tr(v); if (r !== v) m.target.setAttribute(m.attributeName, r); } }
    else for (const n of m.addedNodes) node(n);
  } }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
if (EN) { // dialogs and canvas text
  for (const f of ['confirm', 'alert']) { const o = window[f].bind(window); window[f] = (msg, ...a) => o(tr(String(msg ?? '')), ...a); }
  const op = window.prompt.bind(window); window.prompt = (msg, d) => op(tr(String(msg ?? '')), d);
  const ft = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { return ft.call(this, typeof s === 'string' ? tr(s, false) : s, ...a); };
}
