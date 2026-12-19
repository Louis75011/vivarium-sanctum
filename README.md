# Vivarium Sanctum : Silva Mirabilis

Seizième jeu de la [salle de jeux](https://salle-de-jeux-louis.vercel.app). Une aventure en plateformes à explorer façon metroidvania, avec des monstres à capturer, des combats en équipe de trois contre trois, des évolutions et un arbre de techniques. Un joueur.

Jouer en ligne : <https://vivarium-sanctum.vercel.app>

Jeu de fan non officiel, fait pour le plaisir, sans lien avec Monster Sanctuary ni ses éditeurs. Les quarante monstres, les lieux et les noms sont originaux ; les dessins sont tracés par le code et la musique et les bruitages sont synthétisés. Le jeu ne contient aucune image ni aucun son repris d'un autre jeu.

## Ce que contient le jeu

- **Cinq domaines** à traverser : le Bois Vert, la Caverne Profonde, le Marais Enfoui, le Cloître en Ruine, le Sommet du Ciel. Chacun a son gardien, ses coffres, ses sanctuaires (soin, sauvegarde, voyage) et ses raccourcis.
- **Quatre compétences de déplacement**, une par gardien : double saut, nage, grappin, éclat de lumière. Elles ouvrent des passages déjà croisés : le retour en arrière est utile.
- **Quarante monstres** de cinq éléments (sylve, flamme, onde, roc, éclair), avec raretés et évolutions à deux paliers (niveau, objet ou lien).
- **Combat 3 contre 3** au tour par tour : file d'initiative, points d'action, enchaînements, états, éléments. Capture par affaiblissement puis cage, fuite, permutation, accélération en maintenant Entrée.
- **Arbre de techniques à trois branches** par monstre, reliques tenues, boutique de deniers, bestiaire.
- **Un fil conducteur** : un récit d'entrée, l'abbé de passage, le Professeur Quercus, un choix de compagnon, cinq gardiens, la Gardienne finale et un écran de fin. Compter une heure à une heure et demie pour la première traversée.

La difficulté (facile, normal, difficile) se choisit dans le menu Pause.

## Commandes

| Action | Clavier et souris | Manette |
|---|---|---|
| Se déplacer | Flèches ou ZQSD | Stick ou croix |
| Sauter (deux fois : double saut) | Espace ou haut | A |
| Parler, ouvrir, entrer | Entrée ou E | X |
| Grappin (près d'un anneau) | G | B ou gâchette droite |
| Éclat de lumière | R | Y ou gâchette gauche |
| Menu (équipe, sac, bestiaire) | Tab ou M | Select |
| Valider, choisir | Entrée ou Espace | A |
| Retour | X ou Retour arrière | B |
| Accélérer les combats | Maintenir Entrée | Maintenir A |
| Pause et réglages | Échap | Start |

Le jeu lit la position physique des touches : ZQSD sur un clavier AZERTY, WASD sur un clavier QWERTY. Sur téléphone et tablette, une croix glissante et quatre boutons (saut, agir, grappin, éclat) apparaissent dans le monde ; les menus et les combats se jouent au toucher.

## Sauvegarde

Tout reste dans le navigateur (`localStorage`), rien n'est envoyé.

| Clé | Contenu |
|---|---|
| `arcade_vivarium_sanctum_save` | la partie : équipe, réserve, collection, progression |
| `arcade_vivarium_sanctum_son` | son coupé |
| `salle_reglages_vivarium-sanctum`, `salle_records_vivarium-sanctum`, `salle_guide_vivarium-sanctum` | réglages, records et bulles d'aide du socle commun |

Deux façons de transporter sa partie : le menu Pause, « Sauvegarde » (code à copier, ou fichier à exporter et importer).

## Organisation

```
index.html            page unique, canvas 960 x 540 adapté à l'écran
css/style.css         cadre, boutons tactiles
js/socle.js           menu Pause commun aux jeux de la salle (copie, ne pas modifier ici)
js/intro.js           introduction commune (copie)
js/tactile.js         croix et boutons à l'écran (copie)
js/donnees.js         monstres, techniques, objets, reliques, domaines
js/moteur.js          règles : niveaux, arbre, évolutions, combat (sans DOM)
js/niveaux.js         physique du héros
js/zones.js           les cinq domaines, tracés par le code
js/sauvegarde.js      état de la partie et sauvegarde
js/audio.js           musique (cinq thèmes et plus) et bruitages synthétisés
js/dessin.js          monstres, personnages, décors
js/entrees.js         clavier, manette, souris, toucher
js/ui.js              pile de scènes, boutons, dialogues
js/monde.js js/combat.js js/menus.js js/recit.js js/aide.js js/extras.js
sw.js  manifest.webmanifest  icons/   application installable, hors ligne
outils/               contrôles et captures (voir plus bas)
```

JavaScript sans compilation : ouvrir `index.html` derrière un petit serveur statique suffit (`python3 -m http.server`).

## Contrôles

Depuis ce dossier, sous WSL, avec Playwright (navigateur invisible et sans son) :

```bash
node outils/controle.mjs          # tout : syntaxe, données, accessibilité, parties simulées, manette, téléphone
node outils/valider_donnees.mjs   # monstres, techniques, évolutions
node outils/accessibilite.mjs lucus   # chaque zone et chaque raccourci selon les compétences acquises
node outils/simuler.mjs 40 normal # combats simulés contre tous les gardiens
node outils/captures.mjs          # les neuf photos (puis bash outils/vers_portail.sh)
node outils/banniere.mjs          # img/partage.jpg
```

## Déploiement

Site statique, aucun build : projet Vercel importé depuis ce dépôt, preset « Other », répertoire racine. `vercel.json` règle les en-têtes et le cache du service worker. À chaque changement de fichier, monter la version dans `sw.js` (et `GAME_VERSION` dans `js/extras.js`).

## Licence

MIT, voir `LICENSE`.
