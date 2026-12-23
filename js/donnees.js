"use strict";

/*
 * Data of Vivarium Sanctum: elements, statuses, techniques, monsters, items, relics, zones.
 * No DOM here: the file is also loaded by the Node checks (outils/).
 */

const GAME_ID = 'vivarium-sanctum';
const MOTTO = 'Omnis creatura Dei bona';
const LEVEL_CAP = 30;
const PA_PAR_TOUR = 3;
const PA_MAX = 4;

/* ---------- Elements: a pentagon. Each one beats the next. ---------- */
const ELEMENTS = {
    flamme: { nom: 'Flamme', col: '#f26a2e', dark: '#8c2a0b', bat: 'sylve' },
    sylve: { nom: 'Sylve', col: '#58b94a', dark: '#256b24', bat: 'roc' },
    roc: { nom: 'Roc', col: '#b68a55', dark: '#5e4121', bat: 'eclair' },
    eclair: { nom: 'Éclair', col: '#f2d338', dark: '#8a7208', bat: 'onde' },
    onde: { nom: 'Onde', col: '#3da3ea', dark: '#175a92', bat: 'flamme' },
    neutre: { nom: 'Neutre', col: '#c8c2b4', dark: '#6b6556', bat: null }
};
const ELEM_IDS = ['flamme', 'sylve', 'roc', 'eclair', 'onde'];

function elemMult(att, def) {
    if (!att || att === 'neutre' || !def || def === 'neutre') return 1;
    if (ELEMENTS[att].bat === def) return 1.5;
    if (ELEMENTS[def].bat === att) return 0.67;
    return 1;
}

/* ---------- Statuses ---------- */
const STATUTS = {
    brulure: { nom: 'Brûlure', tr: 3, dot: 0.06, neg: true, col: '#f26a2e', ab: 'BRU' },
    poison: { nom: 'Poison', tr: 4, dot: 0.07, neg: true, col: '#9a5ad0', ab: 'POI' },
    mouille: { nom: 'Trempé', tr: 3, neg: true, col: '#3da3ea', ab: 'TRE' },
    enracine: { nom: 'Enraciné', tr: 3, neg: true, col: '#58b94a', ab: 'ENR', vit: 0.7 },
    etourdi: { nom: 'Étourdi', tr: 1, neg: true, col: '#f2d338', ab: 'ETO', skip: true },
    sommeil: { nom: 'Sommeil', tr: 2, neg: true, col: '#8ea0d8', ab: 'SOM', skip: true },
    aveugle: { nom: 'Aveuglé', tr: 3, neg: true, col: '#777', ab: 'AVE', miss: 0.4 },
    marque: { nom: 'Marqué', tr: 3, neg: true, col: '#e33', ab: 'MAR', recu: 1.25 },
    affaibli: { nom: 'Affaibli', tr: 3, neg: true, col: '#c88', ab: 'ATQ-', atq: 0.75 },
    fragile: { nom: 'Fragile', tr: 3, neg: true, col: '#c9a', ab: 'DEF-', def: 0.75 },
    lenteur: { nom: 'Ralenti', tr: 3, neg: true, col: '#789', ab: 'VIT-', vit: 0.7 },
    fureur: { nom: 'Fureur', tr: 3, neg: false, col: '#f55', ab: 'ATQ+', atq: 1.35 },
    armure: { nom: 'Armure', tr: 3, neg: false, col: '#8ab', ab: 'DEF+', def: 1.4 },
    hate: { nom: 'Hâte', tr: 3, neg: false, col: '#6ee', ab: 'VIT+', vit: 1.4 },
    regen: { nom: 'Régénération', tr: 3, neg: false, col: '#6d6', ab: 'REG', hot: 0.08 },
    bouclier: { nom: 'Bouclier', tr: 3, neg: false, col: '#fff', ab: 'BOU' }
};

/* Reactions: [element of the hit, status found on the target] -> bonus, status removed, status given. */
const COMBOS = [
    { el: 'eclair', st: 'mouille', nom: 'Électrochoc', mult: 1.5, donne: 'etourdi', trD: 1 },
    { el: 'flamme', st: 'enracine', nom: 'Embrasement', mult: 1.5, donne: 'brulure', trD: 3 },
    { el: 'roc', st: 'enracine', nom: 'Éboulis racinaire', mult: 1.4, donne: 'etourdi', trD: 1 },
    { el: 'onde', st: 'brulure', nom: 'Vapeur', mult: 1.25, donne: 'aveugle', trD: 2 },
    { el: 'flamme', st: 'poison', nom: 'Détonation de spores', mult: 1.35, donne: null }
];

/* ---------- Techniques ---------- */
const TECHS = {};
function T(id, nom, el, pa, pw, cat, cb, pt, extra) {
    TECHS[id] = Object.assign({ id, nom, el, pa, pw, cat, cb, pt, fx: [], soin: 0, drain: 0, desc: '' }, extra || {});
}

/* Neutral techniques (cat: p physical, m magical, s support. cb: e one foe, E all foes, a one ally, A all allies, s self. pt: c melee, d ranged). */
T('charge', 'Charge', 'neutre', 1, 30, 'p', 'e', 'c', { desc: 'Une charge simple.' });
T('tourbillon', 'Coup tournoyant', 'neutre', 3, 46, 'p', 'E', 'c', { desc: 'Frappe tous les ennemis au corps à corps.' });
T('hurlement', 'Hurlement', 'neutre', 1, 0, 's', 'E', 'd', { fx: [{ st: 'affaibli', ch: 0.85, tr: 3 }], desc: 'Affaiblit l’attaque de tous les ennemis.' });
T('garde', 'Garde', 'neutre', 1, 0, 's', 's', 'd', { fx: [{ st: 'armure', ch: 1, tr: 3, soi: true }], desc: 'Se met en garde : défense accrue.' });
T('ralliement', 'Cri de ralliement', 'neutre', 2, 0, 's', 'A', 'd', { fx: [{ st: 'fureur', ch: 1, tr: 2 }], desc: 'Attaque accrue pour toute l’équipe.' });
T('souffle_beni', 'Souffle béni', 'neutre', 2, 0, 's', 'A', 'd', { soin: 0.22, desc: 'Soigne toute l’équipe.' });
T('somnifere', 'Fléchette endormante', 'neutre', 2, 14, 'p', 'e', 'd', { fx: [{ st: 'sommeil', ch: 0.75, tr: 2 }], desc: 'Peut endormir la cible.' });
T('marque', 'Marque du chasseur', 'neutre', 1, 0, 's', 'e', 'd', { fx: [{ st: 'marque', ch: 1, tr: 3 }], desc: 'La cible subit plus de dégâts.' });
T('vampirisme', 'Morsure vorace', 'neutre', 2, 44, 'p', 'e', 'c', { drain: 0.5, desc: 'Rend la moitié des dégâts en PV.' });
T('aveuglement', 'Poussière', 'neutre', 1, 0, 's', 'e', 'd', { fx: [{ st: 'aveugle', ch: 0.9, tr: 3 }], desc: 'La cible rate souvent ses coups.' });
T('benediction', 'Bénédiction', 'neutre', 2, 0, 's', 'a', 'd', { fx: [{ st: 'bouclier', ch: 1, tr: 3, val: 0.24 }], desc: 'Un bouclier absorbe les prochains dégâts.' });
T('aube', 'Grâce de l’aube', 'neutre', 3, 0, 's', 'A', 'd', { soin: 0.35, purge: true, desc: 'Soigne l’équipe et ôte les états néfastes.' });
T('fragilisation', 'Brèche', 'neutre', 1, 0, 's', 'e', 'c', { fx: [{ st: 'fragile', ch: 0.9, tr: 3 }], desc: 'Réduit la défense de la cible.' });
T('lenteur', 'Entrave', 'neutre', 1, 0, 's', 'e', 'd', { fx: [{ st: 'lenteur', ch: 0.9, tr: 3 }], desc: 'Ralentit la cible.' });

/* Element techniques: five per element (e1 to e5) and one signature per family. */
const ELEM_TECH_DEF = {
    flamme: [
        ['Braise', 1, 30, 'm', 'e', 'd', [{ st: 'brulure', ch: 0.2, tr: 3 }]],
        ['Morsure ardente', 2, 52, 'p', 'e', 'c', [{ st: 'brulure', ch: 0.3, tr: 3 }]],
        ['Souffle de forge', 3, 48, 'm', 'E', 'd', [{ st: 'brulure', ch: 0.35, tr: 3 }]],
        ['Fournaise', 3, 90, 'm', 'e', 'd', [{ st: 'brulure', ch: 0.6, tr: 3 }]],
        ['Rage du brasier', 2, 0, 's', 's', 'd', [{ st: 'fureur', ch: 1, tr: 3, soi: true }]]
    ],
    onde: [
        ['Gouttelette', 1, 30, 'm', 'e', 'd', [{ st: 'mouille', ch: 0.35, tr: 3 }]],
        ['Jet pressurisé', 2, 54, 'p', 'e', 'd', [{ st: 'mouille', ch: 0.35, tr: 3 }]],
        ['Marée haute', 3, 48, 'm', 'E', 'd', [{ st: 'mouille', ch: 0.5, tr: 3 }]],
        ['Raz de marée', 3, 90, 'm', 'e', 'd', [{ st: 'mouille', ch: 0.7, tr: 3 }]],
        ['Onde apaisante', 2, 0, 's', 'a', 'd', [], { soin: 0.45 }]
    ],
    sylve: [
        ['Épine', 1, 30, 'm', 'e', 'd', [{ st: 'poison', ch: 0.25, tr: 4 }]],
        ['Coup de ronce', 2, 52, 'p', 'e', 'c', [{ st: 'enracine', ch: 0.35, tr: 3 }]],
        ['Spores', 3, 46, 'm', 'E', 'd', [{ st: 'poison', ch: 0.45, tr: 4 }]],
        ['Racines étrangleuses', 3, 88, 'm', 'e', 'd', [{ st: 'enracine', ch: 0.65, tr: 3 }]],
        ['Floraison', 2, 0, 's', 'a', 'd', [{ st: 'regen', ch: 1, tr: 3 }], { soin: 0.2 }]
    ],
    roc: [
        ['Caillou', 1, 30, 'p', 'e', 'd', []],
        ['Coup de bélier', 2, 56, 'p', 'e', 'c', [{ st: 'etourdi', ch: 0.18, tr: 1 }]],
        ['Éboulement', 3, 50, 'p', 'E', 'd', [{ st: 'fragile', ch: 0.3, tr: 3 }]],
        ['Écrasement', 3, 92, 'p', 'e', 'c', [{ st: 'etourdi', ch: 0.35, tr: 1 }]],
        ['Cuirasse de pierre', 2, 0, 's', 'a', 'd', [{ st: 'armure', ch: 1, tr: 3 }]]
    ],
    eclair: [
        ['Étincelle', 1, 30, 'm', 'e', 'd', []],
        ['Griffe voltaïque', 2, 52, 'p', 'e', 'c', [{ st: 'etourdi', ch: 0.15, tr: 1 }]],
        ['Chaîne d’éclairs', 3, 50, 'm', 'E', 'd', [{ st: 'aveugle', ch: 0.3, tr: 2 }]],
        ['Foudre', 3, 92, 'm', 'e', 'd', [{ st: 'etourdi', ch: 0.3, tr: 1 }]],
        ['Cadence', 2, 0, 's', 'a', 'd', [{ st: 'hate', ch: 1, tr: 3 }]]
    ]
};
ELEM_IDS.forEach(el => {
    ELEM_TECH_DEF[el].forEach((d, i) => {
        const extra = d[7] || {};
        extra.fx = d[6];
        if (d[2] === 0) extra.desc = extra.desc || ({ flamme: 'Attaque accrue.', onde: 'Soigne un allié.', sylve: 'Soigne un allié et le régénère.', roc: 'Défense accrue pour un allié.', eclair: 'Vitesse accrue pour un allié.' }[el]);
        else extra.desc = extra.desc || ('Technique de ' + ELEMENTS[el].nom.toLowerCase() + '.');
        T(el + '_' + (i + 1), d[0], el, d[1], d[2], d[3], d[4], d[5], extra);
    });
});

/* Signatures (one per family, reached at the end of the first branch) and the techniques of the guardians. */
T('sig_glandin', 'Ronde des glands', 'sylve', 3, 100, 'p', 'e', 'c', { fx: [{ st: 'enracine', ch: 0.5, tr: 3 }], desc: 'Une boule de piquants qui fonce.' });
T('sig_fongelet', 'Nuée de spores', 'sylve', 3, 70, 'm', 'E', 'd', { fx: [{ st: 'sommeil', ch: 0.4, tr: 2 }, { st: 'poison', ch: 0.6, tr: 4 }], desc: 'Endort et empoisonne tout le monde.' });
T('sig_faonet', 'Chant de l’aurore', 'sylve', 3, 0, 's', 'A', 'd', { soin: 0.3, fx: [{ st: 'regen', ch: 1, tr: 3 }], desc: 'Soigne et régénère toute l’équipe.' });
T('sig_braisillon', 'Queue de comète', 'flamme', 3, 104, 'm', 'e', 'd', { fx: [{ st: 'brulure', ch: 0.7, tr: 3 }], desc: 'Une traînée de feu fond sur la cible.' });
T('sig_cendrelet', 'Pluie de cendres', 'flamme', 3, 62, 'm', 'E', 'd', { fx: [{ st: 'aveugle', ch: 0.6, tr: 2 }, { st: 'brulure', ch: 0.4, tr: 3 }], desc: 'Cendres brûlantes sur tous les ennemis.' });
T('sig_scarabrase', 'Boulet de charbon', 'flamme', 3, 98, 'p', 'e', 'c', { fx: [{ st: 'fragile', ch: 0.6, tr: 3 }], desc: 'Un boulet incandescent.' });
T('sig_gouttelin', 'Danse des cascades', 'onde', 3, 100, 'm', 'e', 'd', { fx: [{ st: 'mouille', ch: 1, tr: 3 }], desc: 'Trempe toujours la cible.' });
T('sig_carpillon', 'Bond de la carpe', 'onde', 3, 100, 'p', 'e', 'c', { fx: [{ st: 'lenteur', ch: 0.6, tr: 3 }], desc: 'Un bond puissant qui ralentit.' });
T('sig_tortuette', 'Carapace d’écume', 'onde', 3, 0, 's', 'A', 'd', { fx: [{ st: 'bouclier', ch: 1, tr: 3, val: 0.2 }, { st: 'armure', ch: 1, tr: 3 }], desc: 'Bouclier et armure pour toute l’équipe.' });
T('sig_cailloutin', 'Avalanche', 'roc', 3, 66, 'p', 'E', 'd', { fx: [{ st: 'etourdi', ch: 0.25, tr: 1 }], desc: 'Une avalanche sur tous les ennemis.' });
T('sig_stalacbat', 'Cri des voûtes', 'roc', 3, 96, 'm', 'e', 'd', { fx: [{ st: 'sommeil', ch: 0.5, tr: 2 }], drain: 0.4, desc: 'Un cri qui endort et nourrit.' });
T('sig_taupinard', 'Galerie souterraine', 'roc', 3, 100, 'p', 'e', 'c', { fx: [{ st: 'etourdi', ch: 0.4, tr: 1 }], desc: 'Surgit du sol sous la cible.' });
T('sig_chatelec', 'Orage de poche', 'eclair', 3, 100, 'm', 'e', 'd', { fx: [{ st: 'etourdi', ch: 0.35, tr: 1 }], desc: 'Un petit orage sur une cible.' });
T('sig_luciolin', 'Nuit étoilée', 'eclair', 3, 56, 'm', 'E', 'd', { fx: [{ st: 'aveugle', ch: 0.8, tr: 3 }], desc: 'Aveugle tous les ennemis.' });
T('sig_hululecte', 'Œil de la tempête', 'eclair', 3, 100, 'm', 'e', 'd', { fx: [{ st: 'marque', ch: 1, tr: 3 }], desc: 'Marque la cible et la foudroie.' });
/* Guardians */
T('g_cervarque', 'Ramure de la Sylve', 'sylve', 3, 70, 'p', 'E', 'c', { fx: [{ st: 'enracine', ch: 0.5, tr: 3 }], desc: 'Ramure fouettante.' });
T('g_basilicus', 'Regard de pierre', 'roc', 3, 80, 'm', 'e', 'd', { fx: [{ st: 'etourdi', ch: 0.6, tr: 1 }], desc: 'Son regard fige la cible.' });
T('g_tarasca', 'Piétinement des eaux', 'onde', 3, 66, 'p', 'E', 'c', { fx: [{ st: 'mouille', ch: 0.8, tr: 3 }], desc: 'Un raz de boue.' });
T('g_campanarius', 'Grand carillon', 'eclair', 3, 62, 'm', 'E', 'd', { fx: [{ st: 'etourdi', ch: 0.4, tr: 1 }], desc: 'Le carillon étourdit.' });
T('g_draconis', 'Souffle du sommet', 'flamme', 3, 76, 'm', 'E', 'd', { fx: [{ st: 'brulure', ch: 0.8, tr: 3 }], desc: 'Un souffle de feu.' });
T('g_seraphe', 'Lumière des six ailes', 'eclair', 3, 74, 'm', 'E', 'd', { fx: [{ st: 'fragile', ch: 0.7, tr: 3 }], desc: 'Six ailes de lumière.' });
T('g_seraphe_2', 'Prière de la Gardienne', 'neutre', 3, 0, 's', 'A', 'd', { soin: 0.08, fx: [{ st: 'fureur', ch: 1, tr: 3 }], desc: 'Soigne un peu et enflamme les siens.' });

/* ---------- Roles and trees ---------- */
const ROLES = {
    assaut: { nom: 'Assaillant', w: [1.0, 1.25, 0.95, 0.7, 1.1] },
    mage: { nom: 'Mage', w: [0.9, 0.7, 0.85, 1.35, 1.2] },
    soigneur: { nom: 'Soigneur', w: [1.15, 0.7, 1.0, 1.3, 0.85] },
    gardien: { nom: 'Gardien', w: [1.3, 0.95, 1.35, 0.7, 0.7] },
    rapide: { nom: 'Rapide', w: [0.85, 1.05, 0.8, 0.85, 1.45] },
    statuts: { nom: 'Fléau', w: [1.0, 0.85, 0.95, 1.2, 1.0] },
    soutien: { nom: 'Soutien', w: [1.1, 0.8, 1.05, 1.1, 0.95] },
    equilibre: { nom: 'Équilibré', w: [1, 1, 1, 1, 1] }
};
const STAT_IDS = ['pv', 'atq', 'def', 'mag', 'vit'];
const STAT_NOMS = { pv: 'PV', atq: 'Attaque', def: 'Défense', mag: 'Magie', vit: 'Vitesse' };

/* Nodes: T:role (e1..e5 of the element, or a neutral id), S:stat (+7%), P:passive. */
const TREE_TEMPLATES = {
    assaut: [
        ['Frappe', ['T:e2', 'S:atq', 'T:tourbillon', 'T:e4', 'S:atq', 'T:sig']],
        ['Vigueur', ['S:pv', 'T:garde', 'S:def', 'P:vif', 'S:pv', 'P:resEl']],
        ['Ruse', ['T:hurlement', 'T:marque', 'S:vit', 'T:e3', 'T:aveuglement', 'P:crit']]
    ],
    mage: [
        ['Sortilège', ['T:e2', 'S:mag', 'T:e3', 'T:e4', 'S:mag', 'T:sig']],
        ['Savoir', ['S:pv', 'T:marque', 'S:vit', 'T:somnifere', 'S:mag', 'T:e5']],
        ['Égide', ['T:garde', 'S:def', 'T:benediction', 'S:pv', 'P:resEl', 'P:stab']]
    ],
    soigneur: [
        ['Soin', ['T:e5', 'S:mag', 'T:souffle_beni', 'T:benediction', 'S:mag', 'T:sig']],
        ['Appui', ['T:ralliement', 'S:pv', 'T:garde', 'T:e2', 'S:def', 'T:aube']],
        ['Fléau', ['T:e2', 'T:somnifere', 'S:vit', 'T:e3', 'T:e4', 'P:regen']]
    ],
    gardien: [
        ['Rempart', ['T:garde', 'S:def', 'T:benediction', 'S:pv', 'T:e5', 'T:sig']],
        ['Riposte', ['T:e2', 'S:atq', 'T:hurlement', 'T:e3', 'T:tourbillon', 'P:resEl']],
        ['Bastion', ['S:pv', 'S:def', 'T:ralliement', 'S:pv', 'T:e4', 'P:regen']]
    ],
    rapide: [
        ['Foudre', ['T:e2', 'S:vit', 'T:e3', 'P:vif', 'T:e4', 'T:sig']],
        ['Griffe', ['S:atq', 'T:vampirisme', 'T:tourbillon', 'S:atq', 'T:marque', 'P:crit']],
        ['Esquive', ['T:aveuglement', 'S:def', 'T:somnifere', 'S:pv', 'T:lenteur', 'S:vit']]
    ],
    statuts: [
        ['Fléaux', ['T:e2', 'T:somnifere', 'T:marque', 'T:e3', 'T:aveuglement', 'T:sig']],
        ['Corruption', ['S:mag', 'S:vit', 'T:hurlement', 'S:mag', 'T:vampirisme', 'P:stab']],
        ['Survie', ['S:pv', 'T:garde', 'S:def', 'S:pv', 'T:e4', 'P:regen']]
    ],
    soutien: [
        ['Ralliement', ['T:ralliement', 'T:e5', 'T:souffle_beni', 'S:mag', 'T:aube', 'T:sig']],
        ['Tactique', ['T:marque', 'T:hurlement', 'S:vit', 'T:e2', 'T:somnifere', 'T:e3']],
        ['Épreuve', ['S:pv', 'S:def', 'T:garde', 'T:e4', 'S:atq', 'P:vif']]
    ],
    equilibre: [
        ['Mixte', ['T:e2', 'S:atq', 'T:e3', 'T:e4', 'S:mag', 'T:sig']],
        ['Défense', ['S:pv', 'T:garde', 'S:def', 'T:benediction', 'P:resEl', 'S:pv']],
        ['Tactique', ['T:hurlement', 'T:marque', 'S:vit', 'T:ralliement', 'T:vampirisme', 'P:vif']]
    ]
};
const TIER_COST = [1, 1, 2, 2, 3, 3];
const PASSIFS = {
    vif: { nom: 'Vif', desc: 'Agit plus tôt dans la file.' },
    resEl: { nom: 'Peau d’épreuve', desc: 'Moins de dégâts de l’élément qui le domine.' },
    crit: { nom: 'Œil du chasseur', desc: 'Plus de coups critiques.' },
    stab: { nom: 'Maîtrise', desc: 'Ses techniques de son élément frappent plus fort.' },
    regen: { nom: 'Vigueur tranquille', desc: 'Récupère un peu de PV à chaque tour.' }
};

/* ---------- Monsters ---------- */
const RARETES = [
    { nom: 'Commun', col: '#d8d2c2', mult: 1.0 },
    { nom: 'Peu commun', col: '#7fd36b', mult: 1.04 },
    { nom: 'Rare', col: '#58a8ff', mult: 1.09 },
    { nom: 'Légendaire', col: '#ffb43a', mult: 1.16 }
];
const STADE_UNITE = [0, 52, 68, 86];

const MONSTERS = {};
const FAMILLES = {};
/* M(id, nom, element, family, stage, role, rarity, evolution, line, description) */
function M(id, nom, el, fam, stade, role, rar, evo, sig, desc) {
    const r = ROLES[role];
    const u = STADE_UNITE[stade] * RARETES[rar].mult;
    const base = {};
    STAT_IDS.forEach((s, i) => { base[s] = Math.round(u * r.w[i] + (s === 'pv' ? 12 : 0)); });
    MONSTERS[id] = { id, nom, el, fam, stade, role, rar, base, evo: evo || null, sig: sig || null, desc, maxStade: stade };
    (FAMILLES[fam] = FAMILLES[fam] || []).push(id);
}
const EV_N = (vers, n) => ({ vers, type: 'niveau', n });
const EV_O = (vers, item) => ({ vers, type: 'objet', item });
const EV_L = (vers, n) => ({ vers, type: 'lien', n });

M('glandin', 'Glandin', 'sylve', 'glandin', 1, 'assaut', 0, EV_N('herisylve', 14), 'sig_glandin', 'Un hérisson coiffé d’un gland. Il roule en boule dès qu’on le surprend.');
M('herisylve', 'Hérisylve', 'sylve', 'glandin', 2, 'assaut', 0, EV_O('chenarque', 'pierre_sylve'), 'sig_glandin', 'Ses piquants sont devenus des rameaux où poussent des champignons.');
M('chenarque', 'Chênarque', 'sylve', 'glandin', 3, 'assaut', 1, null, 'sig_glandin', 'Un vieux chêne sur quatre pattes. Les oiseaux nichent dans sa crinière.');
M('fongelet', 'Fongelet', 'sylve', 'fongelet', 1, 'statuts', 0, EV_N('spormite', 12), 'sig_fongelet', 'Un petit champignon curieux. Il sème des spores quand il rit.');
M('spormite', 'Spormite', 'sylve', 'fongelet', 2, 'statuts', 0, EV_L('amanitor', 55), 'sig_fongelet', 'Son chapeau s’est élargi ; il endort ceux qui s’approchent trop.');
M('amanitor', 'Amanitor', 'sylve', 'fongelet', 3, 'statuts', 1, null, 'sig_fongelet', 'Chapeau rouge, pois blancs : ne le mangez surtout pas.');
M('faonet', 'Faonet', 'sylve', 'faonet', 1, 'soigneur', 0, EV_L('cerfolier', 45), 'sig_faonet', 'Un faon aux flancs tachetés de lumière. Il guérit d’un souffle.');
M('cerfolier', 'Cerfolier', 'sylve', 'faonet', 2, 'soigneur', 1, null, 'sig_faonet', 'Sa ramure fleurit au printemps et fait pousser l’herbe sous ses pas.');

M('braisillon', 'Braisillon', 'flamme', 'braisillon', 1, 'mage', 0, EV_N('ignares', 14), 'sig_braisillon', 'Un renardeau dont la queue brille comme une braise.');
M('ignares', 'Ignarès', 'flamme', 'braisillon', 2, 'mage', 0, EV_O('pyrovulpe', 'pierre_flamme'), 'sig_braisillon', 'Il court plus vite que la flamme qu’il traîne derrière lui.');
M('pyrovulpe', 'Pyrovulpe', 'flamme', 'braisillon', 3, 'mage', 1, null, 'sig_braisillon', 'Sa crinière de feu éclaire le soir les chemins de montagne.');
M('cendrelet', 'Cendrelet', 'flamme', 'cendrelet', 1, 'soutien', 0, EV_N('pyrolin', 15), 'sig_cendrelet', 'Un poussin de cendre. Tout ce qu’il couve devient tiède.');
M('pyrolin', 'Pyrolin', 'flamme', 'cendrelet', 2, 'soutien', 1, EV_L('cendrophenix', 70), 'sig_cendrelet', 'Ses plumes rougeoient ; il se pose sur le doigt de ceux qu’il aime.');
M('cendrophenix', 'Cendrophénix', 'flamme', 'cendrelet', 3, 'soutien', 2, null, 'sig_cendrelet', 'Il renaît de ses cendres chaque printemps, dit-on au monastère.');
M('scarabrase', 'Scarabrase', 'flamme', 'scarabrase', 1, 'gardien', 0, EV_N('magmacarabe', 20), 'sig_scarabrase', 'Un scarabée à carapace de braise ; il roule des boulets de charbon.');
M('magmacarabe', 'Magmacarabe', 'flamme', 'scarabrase', 2, 'gardien', 1, null, 'sig_scarabrase', 'Sa cuirasse fond et se reforme sans cesse : rien ne l’entame.');

M('gouttelin', 'Gouttelin', 'onde', 'gouttelin', 1, 'equilibre', 0, EV_N('loutrion', 14), 'sig_gouttelin', 'Une loutre faite d’eau claire. Elle joue avec les ruisseaux.');
M('loutrion', 'Loutrion', 'onde', 'gouttelin', 2, 'equilibre', 0, EV_O('ondarque', 'pierre_onde'), 'sig_gouttelin', 'Il pêche sans filet : l’eau lui obéit.');
M('ondarque', 'Ondarque', 'onde', 'gouttelin', 3, 'equilibre', 1, null, 'sig_gouttelin', 'Maître des mares, il règne sur les rives et les marais.');
M('carpillon', 'Carpillon', 'onde', 'carpillon', 1, 'rapide', 0, EV_N('brochard', 15), 'sig_carpillon', 'Une carpe dorée qui saute les cascades.');
M('brochard', 'Brochard', 'onde', 'carpillon', 2, 'rapide', 1, EV_L('abyssor', 65), 'sig_carpillon', 'Un brochet aux dents fines, féroce mais loyal.');
M('abyssor', 'Abyssor', 'onde', 'carpillon', 3, 'rapide', 2, null, 'sig_carpillon', 'Un grand poisson des gouffres. Ses yeux voient dans le noir.');
M('tortuette', 'Tortuette', 'onde', 'tortuette', 1, 'gardien', 0, EV_N('cuirassine', 19), 'sig_tortuette', 'Une tortue qui porte sa maison, avec un brin de mousse.');
M('cuirassine', 'Cuirassine', 'onde', 'tortuette', 2, 'gardien', 1, null, 'sig_tortuette', 'Sa carapace est un petit rempart couvert de lichen.');

M('cailloutin', 'Cailloutin', 'roc', 'cailloutin', 1, 'gardien', 0, EV_N('galetor', 14), 'sig_cailloutin', 'Un caillou qui marche. Personne ne sait qui l’a réveillé.');
M('galetor', 'Galetor', 'roc', 'cailloutin', 2, 'gardien', 0, EV_O('colossor', 'pierre_roc'), 'sig_cailloutin', 'Un golem de galets, patient comme la rivière qui l’a poli.');
M('colossor', 'Colossor', 'roc', 'cailloutin', 3, 'gardien', 1, null, 'sig_cailloutin', 'Une montagne qui avance. Les éboulis la suivent.');
M('stalacbat', 'Stalacbat', 'roc', 'stalacbat', 1, 'rapide', 0, EV_N('gargouillon', 15), 'sig_stalacbat', 'Une chauve-souris des profondeurs, suspendue aux voûtes.');
M('gargouillon', 'Gargouillon', 'roc', 'stalacbat', 2, 'rapide', 1, EV_L('gargouillard', 60), 'sig_stalacbat', 'Il garde les gouttières du cloître. Sa pierre est tiède.');
M('gargouillard', 'Gargouillard', 'roc', 'stalacbat', 3, 'rapide', 2, null, 'sig_stalacbat', 'Grande gargouille de pierre, aile ouverte sur le vide.');
M('taupinard', 'Taupinard', 'roc', 'taupinard', 1, 'assaut', 0, EV_N('tertreur', 17), 'sig_taupinard', 'Une taupe qui creuse des galeries de l’aube au soir.');
M('tertreur', 'Tertreur', 'roc', 'taupinard', 2, 'assaut', 1, null, 'sig_taupinard', 'Il soulève des collines en dormant.');

M('chatelec', 'Chatélec', 'eclair', 'chatelec', 1, 'rapide', 0, EV_N('felivolt', 14), 'sig_chatelec', 'Un chaton électrique : son poil crépite quand on le caresse.');
M('felivolt', 'Félivolt', 'eclair', 'chatelec', 2, 'rapide', 0, EV_L('pantorage', 60), 'sig_chatelec', 'Il bondit d’un éclair à l’autre.');
M('pantorage', 'Pantorage', 'eclair', 'chatelec', 3, 'rapide', 2, null, 'sig_chatelec', 'Une panthère d’orage dont le grondement fait trembler les vitraux.');
M('luciolin', 'Luciolin', 'eclair', 'luciolin', 1, 'soutien', 0, EV_N('phosphale', 13), 'sig_luciolin', 'Une luciole qui éclaire les chemins de la forêt.');
M('phosphale', 'Phosphale', 'eclair', 'luciolin', 2, 'soutien', 1, EV_O('lucernaire', 'pierre_eclair'), 'sig_luciolin', 'Sa lueur guide les voyageurs égarés.');
M('lucernaire', 'Lucernaire', 'eclair', 'luciolin', 3, 'soutien', 2, null, 'sig_luciolin', 'Il s’allume au soir, comme les lampes de l’office.');
M('hululecte', 'Hululecte', 'eclair', 'hululecte', 1, 'mage', 1, EV_N('strixfoudre', 19), 'sig_hululecte', 'Une chouette qui lit les orages dans le ciel.');
M('strixfoudre', 'Strixfoudre', 'eclair', 'hululecte', 2, 'mage', 2, null, 'sig_hululecte', 'Ses ailes claquent comme le tonnerre.');

Object.values(FAMILLES).forEach(ids => { const mx = Math.max(...ids.map(i => MONSTERS[i].stade)); ids.forEach(i => { MONSTERS[i].maxStade = mx; }); });
const TOTAL_ESPECES = Object.keys(MONSTERS).length;

/* Guardians (not catchable): champion of each zone, then the final Guardian. k scales the stats of a last-stage monster. */
function bossBase(role, k) {
    const w = ROLES[role].w, b = {};
    STAT_IDS.forEach((s, i) => { b[s] = Math.round(STADE_UNITE[3] * w[i] * k + (s === 'pv' ? 12 : 0)); });
    b.pv = Math.round(b.pv * 1.5);
    return b;
}
const GARDIENS = {};
function defGardien(id, nom, el, role, k, techs, desc, extra) { GARDIENS[id] = Object.assign({ id, nom, el, role, stade: 3, boss: true, base: bossBase(role, k), techs, desc }, extra || {}); }
defGardien('cervarque', 'Cervarque', 'sylve', 'gardien', 0.78, ['charge', 'sylve_2', 'sylve_4', 'g_cervarque', 'sylve_5', 'garde'], 'Le Grand Cerf de la Sylve, gardien du Bois Vert.');
defGardien('basilicus', 'Basilicus', 'roc', 'mage', 1.1, ['charge', 'roc_2', 'roc_4', 'g_basilicus', 'roc_5', 'aveuglement'], 'Le Basilic des profondeurs, qui veille sur la pierre.');
defGardien('tarasca', 'Tarasca', 'onde', 'assaut', 0.93, ['charge', 'onde_2', 'onde_4', 'g_tarasca', 'vampirisme', 'onde_5'], 'La Tarasque du Marais, vieille comme les légendes du Sud.');
defGardien('campanarius', 'Campanarius', 'eclair', 'mage', 1.02, ['charge', 'eclair_3', 'eclair_4', 'g_campanarius', 'eclair_5', 'marque'], 'Le Carillonneur, cloche vivante du Cloître en Ruine.');
defGardien('draconis', 'Draconis', 'flamme', 'assaut', 1.1, ['charge', 'flamme_2', 'flamme_4', 'g_draconis', 'flamme_5', 'tourbillon'], 'Le Dragon du Sommet, dernier des grands gardiens.');
defGardien('seraphe', 'Séraphe', 'eclair', 'mage', 0.9, ['charge', 'eclair_4', 'sylve_3', 'onde_3', 'g_seraphe', 'g_seraphe_2', 'hurlement'], 'La Gardienne du Sanctuaire, six ailes de lumière.', { final: true });

/* ---------- Items ---------- */
const OBJETS = {
    potion: { id: 'potion', nom: 'Potion de soin', prix: 30, soin: 60, desc: 'Rend 60 PV.' },
    grande_potion: { id: 'grande_potion', nom: 'Grande potion', prix: 80, soin: 160, desc: 'Rend 160 PV.' },
    cordial: { id: 'cordial', nom: 'Cordial', prix: 220, soin: 9999, desc: 'Rend tous les PV.' },
    baume: { id: 'baume', nom: 'Baume', prix: 25, purge: true, desc: 'Ôte les états néfastes.' },
    eau_benite: { id: 'eau_benite', nom: 'Eau bénite', prix: 120, relève: 0.5, desc: 'Relève un monstre tombé avec la moitié de ses PV.' },
    friandise: { id: 'friandise', nom: 'Friandise', prix: 20, lien: 10, soin: 10, desc: 'Un régal : renforce le lien.' },
    cage: { id: 'cage', nom: 'Cage d’osier', prix: 20, capture: 1.0, desc: 'Pour capturer un monstre affaibli.' },
    filet: { id: 'filet', nom: 'Filet béni', prix: 60, capture: 1.7, desc: 'Capture plus sûre.' },
    reliquaire: { id: 'reliquaire', nom: 'Reliquaire d’argent', prix: 160, capture: 2.8, desc: 'Capture très sûre.' },
    sceau_hubert: { id: 'sceau_hubert', nom: 'Sceau de saint Hubert', prix: 0, capture: 99, desc: 'Capture à coup sûr (une fois).' },
    pierre_sylve: { id: 'pierre_sylve', nom: 'Pierre de sève', prix: 140, pierre: 'sylve', desc: 'Fait évoluer certains monstres de Sylve.' },
    pierre_flamme: { id: 'pierre_flamme', nom: 'Pierre de braise', prix: 140, pierre: 'flamme', desc: 'Fait évoluer certains monstres de Flamme.' },
    pierre_onde: { id: 'pierre_onde', nom: 'Pierre de source', prix: 140, pierre: 'onde', desc: 'Fait évoluer certains monstres d’Onde.' },
    pierre_roc: { id: 'pierre_roc', nom: 'Pierre de granit', prix: 140, pierre: 'roc', desc: 'Fait évoluer certains monstres de Roc.' },
    pierre_eclair: { id: 'pierre_eclair', nom: 'Pierre d’orage', prix: 140, pierre: 'eclair', desc: 'Fait évoluer certains monstres d’Éclair.' }
};

/* Held items: one per monster. */
const RELIQUES = {
    medaille: { id: 'medaille', nom: 'Médaille de Sainte-Cécile', rar: 0, prix: 160, stat: ['atq', 0.08], desc: '+8 % d’attaque.' },
    scapulaire: { id: 'scapulaire', nom: 'Scapulaire brun', rar: 0, prix: 160, stat: ['def', 0.08], desc: '+8 % de défense.' },
    chapelet: { id: 'chapelet', nom: 'Chapelet de buis', rar: 0, prix: 160, stat: ['mag', 0.08], desc: '+8 % de magie.' },
    sandales: { id: 'sandales', nom: 'Sandales de pèlerin', rar: 0, prix: 160, stat: ['vit', 0.08], desc: '+8 % de vitesse.' },
    cordon: { id: 'cordon', nom: 'Cordon de bure', rar: 1, prix: 260, stat: ['pv', 0.1], desc: '+10 % de PV.' },
    ampoule: { id: 'ampoule', nom: 'Ampoule d’huile sainte', rar: 1, prix: 300, soinTour: 0.05, desc: 'Rend 5 % des PV à chaque tour.' },
    amulette_flamme: { id: 'amulette_flamme', nom: 'Amulette de braise', rar: 2, prix: 0, boost: 'flamme', desc: '+18 % aux techniques de Flamme.' },
    amulette_onde: { id: 'amulette_onde', nom: 'Amulette de source', rar: 2, prix: 0, boost: 'onde', desc: '+18 % aux techniques d’Onde.' },
    amulette_sylve: { id: 'amulette_sylve', nom: 'Amulette de feuillage', rar: 2, prix: 0, boost: 'sylve', desc: '+18 % aux techniques de Sylve.' },
    amulette_roc: { id: 'amulette_roc', nom: 'Amulette de granit', rar: 2, prix: 0, boost: 'roc', desc: '+18 % aux techniques de Roc.' },
    amulette_eclair: { id: 'amulette_eclair', nom: 'Amulette d’orage', rar: 2, prix: 0, boost: 'eclair', desc: '+18 % aux techniques d’Éclair.' },
    reliquaire_vie: { id: 'reliquaire_vie', nom: 'Reliquaire de vie', rar: 2, prix: 0, drain: 0.1, desc: 'Rend 10 % des dégâts infligés en PV.' },
    croix_fer: { id: 'croix_fer', nom: 'Croix de fer', rar: 3, prix: 0, survie: true, desc: 'Une fois par combat, survit à un coup fatal avec 1 PV.' },
    anneau_pecheur: { id: 'anneau_pecheur', nom: 'Anneau du Pêcheur', rar: 3, prix: 0, immun: true, desc: 'Protège des états néfastes.' },
    couronne_chene: { id: 'couronne_chene', nom: 'Couronne de chêne', rar: 2, prix: 0, xp: 1.25, desc: '+25 % d’expérience.' }
};

/* ---------- Zones: texts, level ranges, shops, groups of wild monsters ---------- */
const COMPETENCES = {
    saut2: { id: 'saut2', nom: 'Double saut', objet: 'Plume de saint Michel', touche: 'Espace deux fois', desc: 'Un second saut en l’air.' },
    nage: { id: 'nage', nom: 'Nage', objet: 'Médaille de saint Brendan', touche: 'automatique dans l’eau', desc: 'Nager dans les eaux profondes.' },
    grappin: { id: 'grappin', nom: 'Grappin', objet: 'Houlette du Bon Pasteur', touche: 'G', desc: 'S’accroche aux anneaux du décor.' },
    lumiere: { id: 'lumiere', nom: 'Éclat de lumière', objet: 'Cierge de la Veillée', touche: 'R', desc: 'Dissipe les murs d’ombre.' }
};
const COMP_IDS = ['saut2', 'nage', 'grappin', 'lumiere'];

const ZONES = [
    {
        id: 'lucus', nom: 'Lucus Viridis', fr: 'Le Bois Vert', th: 'foret', niv: [2, 8], champion: 'cervarque', champNiv: 9, gardes: ['glandin', 'faonet'], comp: 'saut2',
        stock: ['potion', 'baume', 'cage', 'friandise', 'medaille', 'scapulaire'],
        groupes: [
            [['glandin', 2, 4]], [['fongelet', 3, 4], ['glandin', 2, 3]], [['faonet', 3, 5], ['glandin', 3, 4]], [['chatelec', 4, 6], ['fongelet', 3, 5]], [['luciolin', 4, 6], ['fongelet', 4, 5], ['faonet', 4, 5]],
            [['glandin', 5, 7], ['chatelec', 5, 7]], [['hululecte', 6, 8], ['luciolin', 5, 6]], [['herisylve', 7, 9], ['fongelet', 6, 8]]
        ],
        secret: [['gouttelin', 5, 7], ['carpillon', 5, 7]]
    },
    {
        id: 'specus', nom: 'Specus Profundus', fr: 'La Caverne Profonde', th: 'caverne', niv: [8, 14], champion: 'basilicus', champNiv: 15, gardes: ['cailloutin', 'stalacbat'], comp: 'nage',
        stock: ['potion', 'grande_potion', 'baume', 'cage', 'filet', 'friandise', 'sandales', 'chapelet'],
        groupes: [
            [['cailloutin', 8, 10], ['stalacbat', 8, 10]], [['stalacbat', 8, 11], ['taupinard', 8, 10]], [['taupinard', 9, 11], ['cailloutin', 9, 10], ['scarabrase', 8, 10]], [['scarabrase', 9, 12], ['braisillon', 9, 11]], [['braisillon', 9, 12], ['stalacbat', 9, 11]],
            [['galetor', 12, 14], ['stalacbat', 11, 13]], [['gargouillon', 12, 14], ['taupinard', 11, 13]], [['tertreur', 13, 15], ['cailloutin', 11, 13]], [['cendrelet', 10, 12], ['scarabrase', 10, 12]]
        ],
        secret: [['cendrelet', 10, 12], ['stalacbat', 11, 12]]
    },
    {
        id: 'palus', nom: 'Palus Sepulta', fr: 'Le Marais Enfoui', th: 'marais', niv: [13, 19], champion: 'tarasca', champNiv: 20, gardes: ['loutrion', 'tortuette'], comp: 'grappin',
        stock: ['potion', 'grande_potion', 'baume', 'eau_benite', 'filet', 'friandise', 'cordon', 'pierre_onde', 'pierre_sylve'],
        groupes: [
            [['gouttelin', 13, 15], ['carpillon', 13, 15]], [['carpillon', 13, 16], ['tortuette', 13, 15]], [['tortuette', 14, 17], ['gouttelin', 13, 15], ['fongelet', 13, 15]], [['loutrion', 15, 17], ['carpillon', 14, 16]], [['spormite', 15, 17], ['faonet', 14, 16]],
            [['brochard', 16, 19], ['gouttelin', 14, 16]], [['cuirassine', 17, 19], ['tortuette', 15, 17]], [['ignares', 16, 18], ['carpillon', 15, 17]], [['cerfolier', 17, 19], ['spormite', 16, 18]]
        ],
        secret: [['abyssor', 18, 20], ['amanitor', 18, 20]]
    },
    {
        id: 'claustrum', nom: 'Claustrum Ruinae', fr: 'Le Cloître en Ruine', th: 'cloitre', niv: [18, 23], champion: 'campanarius', champNiv: 24, gardes: ['gargouillon', 'phosphale'], comp: 'lumiere',
        stock: ['grande_potion', 'cordial', 'baume', 'eau_benite', 'filet', 'reliquaire', 'friandise', 'ampoule', 'pierre_roc', 'pierre_eclair', 'pierre_flamme'],
        groupes: [
            [['felivolt', 18, 21], ['phosphale', 18, 20]], [['phosphale', 18, 21], ['hululecte', 18, 20]], [['gargouillon', 19, 22], ['stalacbat', 18, 20]], [['strixfoudre', 20, 23], ['felivolt', 19, 21]], [['pyrolin', 19, 21], ['hululecte', 18, 20], ['luciolin', 18, 20]],
            [['gargouillard', 21, 23], ['phosphale', 19, 21]], [['galetor', 20, 22], ['felivolt', 20, 22]], [['lucernaire', 21, 23], ['gargouillon', 20, 22]], [['pantorage', 22, 24], ['strixfoudre', 20, 22]]
        ],
        secret: [['lucernaire', 22, 24], ['gargouillard', 22, 24]]
    },
    {
        id: 'culmen', nom: 'Culmen Caeli', fr: 'Le Sommet du Ciel', th: 'sommet', niv: [22, 28], champion: 'draconis', champNiv: 28, gardes: ['pyrovulpe', 'colossor'], comp: null,
        stock: ['grande_potion', 'cordial', 'baume', 'eau_benite', 'reliquaire', 'filet', 'friandise', 'ampoule', 'cordon', 'pierre_sylve', 'pierre_flamme', 'pierre_onde', 'pierre_roc', 'pierre_eclair'],
        groupes: [
            [['pyrovulpe', 22, 25], ['colossor', 22, 24]], [['chenarque', 23, 25], ['cendrophenix', 22, 24]], [['colossor', 23, 26], ['strixfoudre', 22, 24]], [['cendrophenix', 24, 26], ['magmacarabe', 22, 24]], [['ondarque', 23, 26], ['amanitor', 22, 24]],
            [['pantorage', 24, 27], ['gargouillard', 22, 25]], [['abyssor', 24, 27], ['cuirassine', 22, 24]], [['magmacarabe', 22, 25], ['tertreur', 22, 25]], [['cuirassine', 23, 26], ['strixfoudre', 23, 26], ['lucernaire', 22, 24]]
        ],
        secret: [['cendrophenix', 26, 28], ['colossor', 26, 28]]
    }
];
const ZONE_INDEX = {};
ZONES.forEach((z, i) => { ZONE_INDEX[z.id] = i; z.idx = i; });
const GARDIENNE_NIV = 30;

/* Difficulty: wild and guardian level shift, stat factor of the foes, capture bonus. */
const DIFFICULTES = {
    facile: { niv: -1, stat: 0.9, capture: 1.25, deniers: 1.2 },
    normal: { niv: 0, stat: 1.0, capture: 1.0, deniers: 1.0 },
    difficile: { niv: 1, stat: 1.1, capture: 0.8, deniers: 0.9 }
};

/* ---------- Story texts and dialogues ---------- */
const TEXTES = {
    intro: [
        'Au cœur de la Silva Mirabilis, la forêt des merveilles, veille depuis mille ans le Vivarium Sanctum : un monastère-refuge où des moines ont toujours donné abri à toutes les bêtes.',
        'Cet hiver, un étrange accablement a gagné les gardiens des cinq domaines, du Bois Vert jusqu’au Sommet du Ciel. Les bêtes se troublent, les chemins se ferment, la Gardienne du Sanctuaire ne répond plus.',
        'Vous êtes la nouvelle gardienne du Vivarium, ou son nouveau gardien, tout juste entré en novice. L’abbé Benoît vous envoie auprès du Professeur Quercus : on ne part pas sans un compagnon.'
    ],
    fin: [
        'La lumière des six ailes retombe doucement. La Gardienne se penche, lasse et apaisée : l’accablement s’en va comme la brume au soleil.',
        'Les cinq gardiens se réveillent, les chemins se rouvrent, les bêtes retrouvent leur paix. Du Bois Vert au Sommet du Ciel, les cloches du Vivarium sonnent à toute volée.',
        'L’abbé Benoît vous attendait à la porte : « Omnis creatura Dei bona : toute créature de Dieu est bonne, mon enfant, il suffit de la comprendre. Le bestiaire reste à compléter : la forêt est à vous. »'
    ]
};
