"use strict";

/*
 * The five zones, built with a small drawing language over the tile grid (see niveaux.js).
 * x and y are tile coordinates; for characters and objects y is the row of the feet (the ground is the row below).
 * Goals (Z.goal) are what the reachability search must prove reachable, with or without an ability.
 */

function entreeSortie(Z, zi, opts) {
    // spawn at the left end, return door, sanctuary signs, exit door at the right end
    const ex = Z.w - 4;
    Z.ent({ t: 'spawn', id: 'depart', x: opts.dx, y: opts.dy });
    Z.ent({ t: 'spawn', id: 'arrivee', x: ex - 1, y: opts.ey });
    if (zi > 0) Z.ent({ t: 'porte', id: 'retour', x: opts.dx - 2, y: opts.dy, to: ZONES[zi - 1].id, spawn: 'arrivee', texte: 'Retour vers ' + ZONES[zi - 1].fr });
    Z.ent({ t: 'porte', id: 'sortie', x: ex, y: opts.ey, to: zi < 4 ? ZONES[zi + 1].id : null, spawn: 'depart', req: 'champion', texte: zi < 4 ? 'Vers ' + ZONES[zi + 1].fr : 'Le Sommet' });
    Z.goal('départ', opts.dx, opts.dy, []);
    Z.goal('porte de sortie', ex, opts.ey, []);
}

function zoneLucus() {
    const Z = new Zone('lucus', 140, 40);
    Z.th = 'foret';
    // main ground
    Z.ground(0, 27, 30);
    Z.ground(28, 34, 29);
    Z.ground(35, 48, 30);
    Z.ground(52, 62, 30);
    Z.ground(63, 66, 28);
    Z.ground(67, 77, 28);
    Z.ground(81, 92, 28);
    Z.ground(93, 139, 29);
    // gap with a floating step
    Z.plat(49, 28, 3);
    // mound with a chamber closed by a wall of shadow (light)
    Z.box(35, 27, 11, 3, TILE.SOL);
    Z.box(39, 28, 5, 2, TILE.VIDE);
    Z.ombre(35, 28, 4, 2);
    Z.goal('coffre de l’ombre (lumière)', 42, 29, ['lumiere']);
    Z.ent({ t: 'coffre', id: 'z1_ombre', x: 42, y: 29, loot: { objet: 'eau_benite', n: 2 }, req: ['lumiere'] });
    // one-way platforms in the trees
    Z.plat(14, 26, 4); Z.plat(19, 23, 4); Z.plat(25, 26, 3);
    Z.plat(66, 25, 3);
    // high pillar with a chest (double jump)
    Z.box(56, 24, 5, 2, TILE.SOL);
    // water room under the path (swimming)
    Z.box(68, 29, 24, 10, TILE.SOL);
    Z.box(70, 31, 20, 7, TILE.VIDE);
    Z.box(78, 28, 3, 3, TILE.VIDE);
    Z.lake(70, 33, 20, 5);
    Z.box(69, 33, 3, 5, TILE.SOL); Z.box(71, 33, 1, 5, TILE.VIDE);
    Z.box(70, 33, 2, 5, TILE.SOL);
    Z.box(87, 33, 4, 5, TILE.SOL);
    Z.goal('coffre du bassin (nage)', 89, 32, ['nage']);
    Z.ent({ t: 'coffre', id: 'z1_eau', x: 89, y: 32, loot: { relique: 'cordon' }, req: ['nage'] });
    Z.goal('nid du bassin (nage)', 70, 32, ['nage']);
    Z.ent({ t: 'mob', id: 'z1_nid', x: 70, y: 32, secret: true, patrol: 0, req: ['nage'] });
    // floating island with a ring (grapple)
    Z.box(103, 22, 6, 2, TILE.SOL);
    Z.ring(101, 25);
    Z.goal('île de l’anneau (grappin)', 105, 21, ['grappin']);
    Z.ent({ t: 'coffre', id: 'z1_anneau', x: 105, y: 21, loot: { objet: 'filet', n: 3 }, req: ['grappin'] });
    // pillar chest
    Z.goal("pilier (double saut)", 58, 23, ['saut2']);
    Z.ent({ t: 'coffre', id: 'z1_pilier', x: 58, y: 23, loot: { deniers: 120 }, req: ['saut2'] });
    // free chests
    Z.ent({ t: 'coffre', id: 'z1_a', x: 16, y: 25, loot: { objet: 'potion', n: 2 } });
    Z.goal('coffre a', 16, 25, []);
    Z.ent({ t: 'coffre', id: 'z1_b', x: 28, y: 28, loot: { deniers: 40 } });
    Z.goal('coffre b', 28, 28, []);
    Z.ent({ t: 'coffre', id: "z1_c", x: 67, y: 24, loot: { objet: 'cage', n: 3 } });
    Z.goal("coffre c", 67, 24, []);
    Z.ent({ t: 'coffre', id: 'z1_d', x: 86, y: 27, loot: { objet: 'baume', n: 2 } });
    Z.goal('coffre d', 86, 27, []);
    // sanctuaries, guides, signs
    Z.ent({ t: 'sanct', id: 'z1a', x: 9, y: 29 });
    Z.ent({ t: 'pnj', id: 'moguel', x: 11, y: 29 });
    Z.ent({ t: 'pnj', id: 'prof', x: 6, y: 29 });
    Z.ent({ t: 'pnj', id: 'abbe', x: 4, y: 29 });
    Z.ent({ t: 'panneau', id: 'z1_p1', x: 22, y: 29, texte: 'Le Bois Vert : les bêtes y rôdent sans méchanceté, mais elles défendent leur coin. Approchez-les pour les affronter.' });
    Z.ent({ t: 'panneau', id: 'z1_p2', x: 47, y: 29, texte: 'Les murs d’ombre ne cèdent qu’à la lumière d’un cierge de veillée. Revenez avec une lumière.' });
    Z.ent({ t: 'panneau', id: 'z1_p3', x: 76, y: 27, texte: 'Un bassin profond sous le chemin : on n’y descend qu’en sachant nager.' });
    Z.ent({ t: 'sanct', id: 'z1b', x: 97, y: 28 });
    Z.ent({ t: 'pnj', id: 'luigi', x: 100, y: 28 });
    Z.ent({ t: 'pnj', id: 'marius', x: 102, y: 28 });
    Z.goal('sanctuaire d’entrée', 9, 29, []);
    Z.goal('sanctuaire du Bois', 97, 28, []);
    // wild monsters (group index into ZONES[0].groupes)
    [[20, 29, 1], [31, 28, 2], [43, 29, 3], [57, 29, 4], [72, 27, 5], [84, 27, 6], [110, 28, 7], [120, 28, 8]].forEach(([x, y, g], i) => {
        Z.ent({ t: 'mob', id: 'z1_m' + i, x, y, g: g - 1, patrol: 3 });
    });
    // guardian arena
    Z.ent({ t: 'champion', id: 'cervarque', x: 130, y: 28 });
    Z.ent({ t: 'panneau', id: 'z1_arene', x: 119, y: 28, texte: 'Une clairière sacrée : le Grand Cerf garde la porte du Sud. Soignez-vous avant d’entrer.' });
    Z.goal('arène du Cervarque', 126, 28, []);
    Z.box(138, 0, 2, 40, TILE.SOL);
    Z.box(118, 0, 1, 20, TILE.SOL);
    entreeSortie(Z, 0, { dx: 5, dy: 29, ey: 28 });
    Z.ent({ t: 'depart_note' });
    return Z;
}

/* ---------- helpers shared by the other zones ---------- */
function zChest(Z, id, x, y, loot, req, label) {
    Z.ent({ t: 'coffre', id, x, y, loot, req: req || [] });
    Z.goal(label || ('coffre ' + id), x, y, req || []);
}
function zSanct(Z, id, x, y, label) { Z.ent({ t: 'sanct', id, x, y }); Z.goal(label || ('sanctuaire ' + id), x, y, []); }
function zMobs(Z, zi, pts) {
    const n = ZONES[zi].groupes.length;
    pts.forEach(([x, y], i) => Z.ent({ t: 'mob', id: 'z' + (zi + 1) + '_m' + i, x, y, g: i % n, patrol: 3 }));
}
function zSign(Z, id, x, y, texte) { Z.ent({ t: 'panneau', id, x, y, texte }); }
/* A mound with a chamber closed by a wall of shadow (needs the light); the chest is inside. */
function zMound(Z, x, F, w, id, loot, label) {
    Z.box(x, F - 3, w, 3, TILE.SOL);
    Z.box(x + 4, F - 2, w - 6, 2, TILE.VIDE);
    Z.ombre(x, F - 2, 4, 2);
    zChest(Z, id, x + 7, F - 1, loot, ['lumiere'], label);
}
/* A water room under the path: fall through the shaft, swim, climb on a ledge (needs swimming when the zone has not given it yet). */
function zLakeRoom(Z, xa, F, wRoom, hx, hw, id, loot, req, label) {
    Z.box(xa, F, wRoom, 11, TILE.SOL);
    Z.box(xa + 1, F + 3, wRoom - 2, 7, TILE.VIDE);
    Z.box(hx, F, hw, 3, TILE.VIDE);
    Z.lake(xa + 1, F + 5, wRoom - 2, 5);
    Z.box(xa + 1, F + 5, 3, 5, TILE.SOL);
    Z.box(xa + wRoom - 4, F + 5, 3, 5, TILE.SOL);
    zChest(Z, id, xa + wRoom - 3, F + 4, loot, req, label);
}
/* A floating island with a ring below it (needs the grapple). */
function zIsland(Z, x, y, id, loot, label) {
    Z.box(x, y, 6, 2, TILE.SOL);
    Z.ring(x - 2, y + 3);
    zChest(Z, id, x + 4, y - 1, loot, ['grappin'], label);
}
function zArena(Z, zi, floorStand, champId, wallX) {
    Z.ent({ t: 'champion', id: champId, x: 130, y: floorStand });
    zSign(Z, 'z' + (zi + 1) + '_arene', wallX + 1, floorStand, 'Le gardien de la porte attend au fond de l’arène. Soignez votre équipe avant d’entrer.');
    Z.goal('arène du gardien', 126, floorStand, []);
    Z.box(138, 0, 2, 40, TILE.SOL);
    Z.box(wallX, 0, 1, 20, TILE.SOL);
}

function zoneSpecus() {
    const Z = new Zone('specus', 140, 40);
    Z.th = 'caverne';
    Z.box(0, 0, 140, 4, TILE.SOL);
    [14, 31, 52, 68, 84, 104, 121].forEach(x => Z.box(x, 4, 2, 2, TILE.SOL));
    Z.ground(0, 39, 30);
    // a wide pit with spikes: only the double jump crosses it
    Z.box(40, 37, 7, 3, TILE.SOL); Z.piques(40, 36, 7);
    Z.ground(47, 62, 30);
    Z.ground(63, 79, 29);
    Z.ground(80, 92, 30);
    Z.ground(93, 139, 29);
    Z.goal('au-delà du gouffre (double saut)', 49, 29, ['saut2']);
    // one-way ledges (free)
    Z.plat(52, 26, 4); Z.plat(57, 23, 4);
    zChest(Z, 'z2_a', 59, 22, { objet: 'grande_potion', n: 2 });
    Z.plat(14, 26, 4); Z.plat(20, 23, 4);
    zChest(Z, 'z2_b', 22, 22, { deniers: 90 });
    // water room (swim), mound of shadow (light), island with a ring (grapple)
    zLakeRoom(Z, 65, 29, 13, 70, 3, 'z2_eau', { relique: 'chapelet' }, ['nage'], 'bassin de la caverne (nage)');
    zMound(Z, 82, 30, 11, 'z2_ombre', { objet: 'eau_benite', n: 2 }, 'chambre d’ombre (lumière)');
    zIsland(Z, 103, 22, 'z2_anneau', { objet: 'filet', n: 3 }, 'île de l’anneau (grappin)');
    zChest(Z, 'z2_c', 108, 28, { objet: 'baume', n: 2 });
    // sanctuaries, merchant, signs
    zSanct(Z, 'z2a', 9, 29, 'sanctuaire d’entrée');
    Z.ent({ t: 'pnj', id: 'moguel', x: 11, y: 29 });
    zSanct(Z, 'z2b', 97, 28, 'sanctuaire de la voûte');
    Z.ent({ t: 'pnj', id: 'clara', x: 99, y: 28 });
    zSign(Z, 'z2_p1', 36, 29, 'Un gouffre barre la galerie. Une plume de saint Michel ne servirait pas qu’aux anges : il faut un second saut.');
    zSign(Z, 'z2_p2', 63, 28, 'On entend de l’eau sous la pierre. Il faudrait savoir nager pour y descendre.');
    zMobs(Z, 1, [[18, 29], [30, 29], [51, 29], [60, 29], [76, 28], [80, 29], [96, 28], [112, 28], [122, 28]]);
    zArena(Z, 1, 28, 'basilicus', 118);
    entreeSortie(Z, 1, { dx: 5, dy: 29, ey: 28 });
    return Z;
}

function zonePalus() {
    const Z = new Zone('palus', 140, 40);
    Z.th = 'marais';
    Z.ground(0, 44, 29);
    // a long lake: only swimming crosses it
    Z.box(45, 36, 32, 4, TILE.SOL);
    Z.lake(45, 29, 32, 7);
    Z.ground(77, 100, 29);
    Z.ground(101, 139, 30);
    Z.goal('rive du grand marais (nage)', 78, 28, ['nage']);
    // a stone tower with a ring below its top (grapple)
    Z.box(25, 21, 5, 3, TILE.SOL);
    Z.ring(21, 24);
    zChest(Z, 'z3_tour', 27, 20, { relique: 'amulette_onde' }, ['grappin'], 'tour de pierre (grappin)');
    zChest(Z, 'z3_a', 38, 28, { objet: 'grande_potion', n: 2 });
    zLakeRoom(Z, 80, 29, 13, 85, 3, 'z3_eau', { objet: 'pierre_onde', n: 1 }, [], 'grotte noyée');
    zMound(Z, 90, 29, 11, 'z3_ombre', { objet: 'eau_benite', n: 2 }, 'chambre d’ombre (lumière)');
    zIsland(Z, 112, 22, "z3_anneau", { objet: 'reliquaire', n: 1 }, 'île de l’anneau (grappin)');
    zChest(Z, 'z3_b', 113, 29, { deniers: 150 });
    zSanct(Z, 'z3a', 5, 28, 'sanctuaire d’entrée');
    Z.ent({ t: 'pnj', id: 'moguel', x: 7, y: 28 });
    zSanct(Z, 'z3b', 104, 29, 'sanctuaire du marais');
    Z.ent({ t: 'pnj', id: 'abbe', x: 106, y: 29 });
    zSign(Z, 'z3_p1', 42, 28, 'Le Grand Marais : l’eau est profonde et s’étend loin. Il faut nager pour la traverser.');
    zSign(Z, 'z3_p2', 17, 28, 'Une tour de pierre, et un anneau de fer au pied de sa muraille. Un bâton de berger y trouverait son crochet.');
    zMobs(Z, 2, [[32, 28], [40, 28], [80, 28], [88, 28], [96, 28], [111, 29], [116, 29], [122, 29], [125, 29]]);
    zArena(Z, 2, 29, 'tarasca', 119);
    entreeSortie(Z, 2, { dx: 5, dy: 28, ey: 29 });
    return Z;
}

function zoneClaustrum() {
    const Z = new Zone('claustrum', 140, 40);
    Z.th = 'cloitre';
    Z.box(0, 0, 140, 3, TILE.SOL);
    Z.ground(0, 38, 30);
    // the broken bridge: sixteen tiles of spikes, with rings above (grapple)
    Z.box(39, 37, 17, 3, TILE.SOL); Z.piques(39, 36, 17);
    Z.ring(42, 23); Z.ring(50, 23);
    Z.ground(56, 90, 30);
    Z.ground(91, 139, 29);
    Z.goal('rive du pont brisé (grappin)', 57, 29, ['grappin']);
    // free ledges
    Z.plat(12, 26, 4); Z.plat(18, 23, 4);
    zChest(Z, 'z4_a', 20, 22, { objet: 'cordial', n: 2 });
    Z.plat(60, 26, 4); Z.plat(66, 23, 4);
    zChest(Z, 'z4_b', 68, 22, { deniers: 220 });
    // the walls of shadow: three chambers
    zMound(Z, 25, 30, 11, 'z4_ombre1', { relique: 'ampoule' }, 'chambre d’ombre 1 (lumière)');
    zMound(Z, 74, 30, 11, 'z4_ombre2', { objet: 'pierre_eclair', n: 1 }, 'chambre d’ombre 2 (lumière)');
    zMound(Z, 98, 29, 11, 'z4_ombre3', { objet: 'reliquaire', n: 2 }, 'chambre d’ombre 3 (lumière)');
    zChest(Z, 'z4_c', 112, 28, { objet: 'grande_potion', n: 3 });
    zSanct(Z, 'z4a', 9, 29, 'sanctuaire d’entrée');
    Z.ent({ t: 'pnj', id: 'moguel', x: 11, y: 29 });
    zSanct(Z, 'z4b', 59, 29, 'sanctuaire du cloître');
    Z.ent({ t: 'pnj', id: 'clara', x: 61, y: 29 });
    zSign(Z, 'z4_p1', 36, 29, 'Le pont du cloître est tombé. Les anneaux de la voûte attendent un grappin.');
    zSign(Z, 'z4_p2', 28, 29, 'Des murs d’ombre emmurent les cellules. Seule une veillée de cierge les dissipe.');
    zMobs(Z, 3, [[16, 29], [22, 29], [62, 29], [68, 29], [72, 29], [88, 29], [96, 28], [116, 28], [124, 28]]);
    zArena(Z, 3, 28, 'campanarius', 119);
    entreeSortie(Z, 3, { dx: 5, dy: 29, ey: 28 });
    return Z;
}

function zoneCulmen() {
    const Z = new Zone('culmen', 140, 40);
    Z.th = 'sommet';
    Z.ground(0, 30, 30);
    // 1. a spiked gap crossed by rings, then a double jump
    Z.box(31, 37, 10, 3, TILE.SOL); Z.piques(31, 36, 10);
    Z.ring(34, 24); Z.ring(40, 24);
    Z.ground(41, 82, 30);
    // 2. the wall of shadow on the path (light)
    Z.box(63, 20, 3, 10, TILE.SOL);
    Z.box(63, 22, 3, 8, TILE.VIDE);
    Z.ombre(63, 22, 3, 8);
    Z.goal('derrière le mur d’ombre (lumière)', 68, 29, ['lumiere']);
    // 3. a long swim under a low ceiling
    Z.box(83, 36, 22, 4, TILE.SOL);
    Z.lake(83, 29, 22, 7);
    Z.box(83, 0, 22, 25, TILE.SOL);
    Z.ground(105, 139, 29);
    Z.goal('après la traversée', 106, 28, []);
    // clouds of platforms
    Z.plat(8, 26, 4); Z.plat(14, 23, 4); Z.plat(20, 20, 4);
    zChest(Z, 'z5_a', 22, 19, { objet: 'cordial', n: 3 });
    Z.plat(46, 26, 4); Z.plat(52, 23, 4);
    zChest(Z, 'z5_b', 54, 22, { relique: 'croix_fer' });
    zLakeRoom(Z, 68, 30, 13, 73, 3, 'z5_eau', { relique: 'anneau_pecheur' }, [], 'grotte du sommet');
    zMound(Z, 108, 29, 11, 'z5_ombre', { relique: 'couronne_chene' }, 'chambre d’ombre (lumière)');
    zChest(Z, 'z5_c', 114, 28, { objet: 'sceau_hubert', n: 1 });
    zSanct(Z, 'z5a', 9, 29, 'sanctuaire d’entrée');
    Z.ent({ t: 'pnj', id: 'moguel', x: 11, y: 29 });
    zSanct(Z, 'z5b', 58, 29, 'sanctuaire des nues');
    Z.ent({ t: 'pnj', id: 'abbe', x: 60, y: 29 });
    zSign(Z, 'z5_p1', 29, 29, 'Le Sommet du Ciel : tout ce que vous avez appris sert ici. Deux anneaux, une ombre et une longue nage.');
    zMobs(Z, 4, [[14, 29], [24, 29], [44, 29], [56, 29], [70, 29], [78, 29], [106, 28], [122, 28], [126, 28]]);
    zArena(Z, 4, 28, 'draconis', 119);
    Z.box(63, 0, 3, 20, TILE.SOL);
    entreeSortie(Z, 4, { dx: 5, dy: 29, ey: 28 });
    return Z;
}

const ZONE_BUILDERS = { lucus: zoneLucus, specus: zoneSpecus, palus: zonePalus, claustrum: zoneClaustrum, culmen: zoneCulmen };
function construireZone(id) {
    const f = ZONE_BUILDERS[id];
    if (!f) throw new Error('Zone inconnue : ' + id);
    return f();
}
