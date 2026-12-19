"use strict";

/* "Comment jouer": bubbles for the screen in front of the player, and the controls table. */

const GUIDES = {
    monde: [
        { title: 'Explorer', text: 'Flèches ou ZQSD pour marcher, Espace pour sauter. Entrée ou E devant un coffre, un sanctuaire ou une personne.', at: '#jeu' },
        { title: 'Rencontres', text: 'Approchez une bête visible pour la défier. Les gardiens attendent au fond de chaque domaine : soignez-vous au sanctuaire avant.', at: '#jeu' },
        { title: 'Compétences', text: 'Chaque gardien vaincu donne un pouvoir : double saut, nage, grappin (G), éclat de lumière (R). Revenez sur vos pas pour ouvrir les passages fermés.', at: '#jeu' },
        { title: 'Menu', text: 'Tab (ou le bouton Menu) ouvre l’équipe, l’arbre de techniques, le sac et le bestiaire. Dépensez vos points à chaque niveau !', at: '#jeu' }
    ],
    combat: [
        { title: 'Trois contre trois', text: 'Chaque monstre agit selon sa vitesse (barre du haut) et dispose de points d’action : une technique en coûte un à trois.', at: '#jeu' },
        { title: 'Éléments', text: 'Flamme bat Sylve, Sylve bat Roc, Roc bat Éclair, Éclair bat Onde, Onde bat Flamme. Les enchaînements et les combos d’états font plus mal.', at: '#jeu' },
        { title: 'Capturer', text: 'Affaiblissez une bête sauvage, endormez-la ou étourdissez-la, puis lancez une cage (2 PA). Les chances s’affichent avant le lancer.', at: '#jeu' }
    ]
};
function guideSteps() {
    const top = Game.top;
    const inFight = top && top.B;
    return (inFight ? GUIDES.combat : GUIDES.monde).map(s => Object.assign({}, s));
}
const CONTROLS = [
    ['Se déplacer', 'Flèches / ZQSD', 'Stick gauche / croix'],
    ['Sauter (deux fois : double saut)', 'Espace / ↑', 'A'],
    ['Parler, ouvrir, entrer', 'Entrée / E', 'X'],
    ['Grappin (près d’un anneau)', 'G', 'B / gâchette droite'],
    ['Éclat de lumière', 'R', 'Y / gâchette gauche'],
    ['Menu (équipe, sac, bestiaire)', 'Tab / M', 'Select'],
    ['Valider, choisir', 'Entrée / Espace', 'A'],
    ['Retour, annuler', 'X / Retour arrière', 'B'],
    ['Accélérer les combats', 'Maintenir Entrée', 'Maintenir A'],
    ['Pause et réglages', 'Échap', 'Start']
];
