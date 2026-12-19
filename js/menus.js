"use strict";

/* Menus: title, team, monster detail, skill tree, bag, bestiary, shop, travel, starter choice. */

const SCREEN_BG = (c, t, th) => { drawBackground(c, th || 'foret', t * 30, 0, t, VW, VH); c.fillStyle = 'rgba(8,12,8,.62)'; c.fillRect(0, 0, VW, VH); };
const ELEM_NOM = (id) => (ELEMENTS[id] || ELEMENTS.neutre).nom;
const relicName = (id) => id ? RELIQUES[id].nom : 'Aucune';

/* Scrolling helper: returns the first visible row so that idx stays visible. */
function scrollTop(idx, rows, total) { return clamp(idx - Math.floor(rows / 2), 0, Math.max(0, total - rows)); }

/* ---------- Title ---------- */
function TitleScene() {
    const S = { t: 0, i: 0, items: [], isTitle: true };
    function build() {
        const saved = loadGame();
        S.items = [];
        if (saved) S.items.push({ label: 'Continuer', sub: 'N' + Math.max(0, ...G.mons.map(m => m.lvl), 1) + ' · ' + formatTime(G.play), fn: () => Story.resume() });
        S.items.push({ label: saved ? 'Nouvelle partie' : 'Commencer', fn: () => { if (saved) { Salle.confirm('Effacer la partie en cours et recommencer ?').then(ok => { if (ok) Story.newGame(); }); } else Story.newGame(); } });
        S.items.push({ label: 'Réglages', fn: () => Salle.open() });
        if (saved) S.items.push({ label: 'Bestiaire', fn: () => Game.push(BestiaryScene()) });
        S.items.push({ label: 'Salle de jeux', sub: 'retour au portail', fn: () => Salle.goPortal() });
        S.i = 0;
    }
    S.enter = function () { build(); audio.music('titre'); };
    S.resume = function () { build(); audio.music('titre'); };
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) {
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, S.items.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') { audio.sfx('valide'); S.items[S.i].fn(); }
    };
    S.draw = function (c) {
        drawBackground(c, 'foret', S.t * 40, 0, S.t, VW, VH);
        c.fillStyle = 'rgba(6,14,8,.45)'; c.fillRect(0, 0, VW, VH);
        // a monastery on a hill
        c.fillStyle = '#1c3a26'; c.beginPath(); c.moveTo(0, 470); c.quadraticCurveTo(480, 360, 960, 470); c.lineTo(960, 540); c.lineTo(0, 540); c.fill();
        rect(c, 410, 392, 140, 54, '#cfc4a4'); poly(c, [400, 392, 480, 340, 560, 392], '#8a4a2a'); rect(c, 470, 300, 20, 60, '#d8cdae'); poly(c, [466, 300, 480, 272, 494, 300], '#8a4a2a'); rect(c, 478, 258, 4, 16, '#e8c040'); rect(c, 472, 264, 16, 3, '#e8c040');
        rect(c, 466, 412, 28, 34, '#4a3220'); circ(c, 440, 410, 5, '#ffd86a'); circ(c, 520, 410, 5, '#ffd86a');
        const glow = 0.5 + Math.sin(S.t * 2) * 0.2; circ(c, 480, 420, 60, 'rgba(255,225,120,' + (0.1 * glow) + ')');
        // creatures wandering on the hill
        ['glandin', 'braisillon', 'gouttelin', 'faonet', 'tortuette'].forEach((id, i) => drawMon(c, id, 120 + i * 175 + Math.sin(S.t + i) * 8, 500 - (i % 2) * 12, 54, { t: S.t, seed: i, dir: i % 2 ? -1 : 1 }));
        UI.text(c, 'VIVARIUM SANCTUM', VW / 2, 120, { size: 58, bold: true, align: 'center', col: '#f6e7a3' });
        UI.text(c, 'Silva Mirabilis', VW / 2, 164, { size: 28, align: 'center', col: '#dfe9c0' });
        UI.text(c, MOTTO, VW / 2, 198, { size: 16, align: 'center', col: '#c9d8a0' });
        S.items.forEach((it, k) => UI.button(c, it.label, VW / 2 - 130, 232 + k * 46, 260, 38, { sel: k === S.i, sub: it.sub, fn: () => { S.i = k; audio.sfx('valide'); it.fn(); } }));
        UI.text(c, 'Jeu de fan non officiel · ' + (typeof GAME_VERSION !== 'undefined' ? 'v' + GAME_VERSION : ''), VW / 2, VH - 12, { size: 11, align: 'center', col: 'rgba(230,224,200,.7)' });
    };
    return S;
}

/* ---------- Story pages (intro and ending) ---------- */
function StoryScene(pages, then, bgTheme) {
    const S = { t: 0, i: 0, shown: 0 };
    S.update = function (dt) { S.t += dt; const n = pages[S.i].length; if (S.shown < n) S.shown = Math.min(n, S.shown + dt * 60); };
    S.next = function () {
        if (S.shown < pages[S.i].length) { S.shown = pages[S.i].length; return; }
        audio.sfx('curseur');
        if (S.i < pages.length - 1) { S.i++; S.shown = 0; } else then();
    };
    S.act = function (a) { if (a === 'ok') S.next(); else if (a === 'back') { S.i = pages.length - 1; S.shown = pages[S.i].length; } };
    S.click = function () { S.next(); };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, bgTheme);
        const w = 760, x = (VW - w) / 2, y = 150;
        UI.panel(c, x, y, w, 240);
        UI.para(c, pages[S.i].slice(0, Math.floor(S.shown)), x + 36, y + 56, w - 72, { size: 21, lh: 31 });
        UI.text(c, (S.i + 1) + ' / ' + pages.length, x + w - 20, y + 226, { size: 12, align: 'right', col: '#a89c78' });
        UI.text(c, 'Entrée pour continuer', VW / 2, VH - 24, { size: 13, align: 'center', col: '#a89c78' });
        UI.hit(0, 0, VW, VH, () => S.next());
    };
    return S;
}

/* ---------- Starter choice with Professeur Quercus ---------- */
function StarterScene() {
    const choices = [['glandin', 'Glandin', 'Un chêne en herbe, solide et têtu.'], ['braisillon', 'Braisillon', 'Un renardeau de braise, vif et malin.'], ['gouttelin', 'Gouttelin', 'Une loutre d’eau claire, douce et agile.']];
    const S = { t: 0, i: 0, transparent: false };
    S.update = function (dt) { S.t += dt; };
    S.pick = function (k) {
        audio.sfx('valide');
        const [id, nom] = choices[k];
        Game.push(Choice('Prendre ' + nom + ' ?', [
            { label: 'Oui, c’est mon compagnon', fn: () => {
                const m = giveMonster(id, 5, { auto: true }); m.pts = 2;
                G.flags.starter = true; G.started = true; persist();
                audio.sfx('niveau');
                Game.pop();
                Game.push(Dialogue('Professeur Quercus', ['Excellent choix ! ' + nom + ' saura vous suivre partout.', 'Dans les menus (Tab), vous dépenserez des points de technique pour lui apprendre de nouveaux tours. Allez, le Bois Vert vous attend !'], { then: () => { Salle.firstGuide('main'); } }));
            } },
            { label: 'Non, regarder encore', fn: () => { } }
        ], { text: choices[k][2] }));
    };
    S.act = function (a) {
        if (a === 'left' || a === 'up') { S.i = (S.i + 2) % 3; audio.sfx('curseur'); }
        else if (a === 'right' || a === 'down') { S.i = (S.i + 1) % 3; audio.sfx('curseur'); }
        else if (a === 'ok') S.pick(S.i);
    };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, 'foret');
        UI.text(c, 'Votre premier compagnon', VW / 2, 70, { size: 34, bold: true, align: 'center', col: '#f6e7a3' });
        UI.text(c, 'Le Professeur Quercus tend trois cages d’osier. Choisissez.', VW / 2, 104, { size: 16, align: 'center', col: '#dfe9c0' });
        drawPerson(c, 'prof', 110, 330, 1, S.t);
        choices.forEach(([id, nom, desc], k) => {
            const x = 190 + k * 250, y = 140, w = 230, h = 300, sel = k === S.i;
            UI.panel(c, x, y, w, h, { stroke: sel ? '#f1d37a' : '#6a6a50' });
            drawMon(c, id, x + w / 2, y + 170, 110, { t: S.t, seed: k });
            UI.text(c, nom, x + w / 2, y + 206, { size: 22, bold: true, align: 'center', col: sel ? '#f6e7a3' : '#efe6cc' });
            UI.elemChip(c, MONSTERS[id].el, x + w / 2 - 30, y + 214);
            UI.text(c, ELEM_NOM(MONSTERS[id].el), x + w / 2 - 14, y + 226, { size: 14, col: ELEMENTS[MONSTERS[id].el].col });
            UI.para(c, desc, x + 16, y + 256, w - 32, { size: 13, col: '#d8d0b4' });
            UI.hit(x, y, w, h, () => { S.i = k; S.pick(k); });
        });
    };
    return S;
}

/* ---------- Main menu ---------- */
function MainMenu() {
    const S = { i: 0, transparent: true };
    const items = [
        { label: 'Équipe', fn: () => Game.push(TeamScene()) },
        { label: 'Sac', fn: () => Game.push(BagScene()) },
        { label: 'Bestiaire', fn: () => Game.push(BestiaryScene()), sub: caughtCount() + '/' + Object.keys(MONSTERS).length },
        { label: 'Compétences', fn: () => Game.push(AbilityScene()) },
        { label: 'Réglages', fn: () => Salle.open() },
        { label: 'Fermer', fn: () => Game.pop() }
    ];
    S.act = function (a) {
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, items.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') { audio.sfx('valide'); items[S.i].fn(); }
        else if (a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); }
    };
    S.draw = function (c) {
        UI.hit(0, 0, VW, VH, () => Game.pop());
        c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, VW, VH);
        UI.panel(c, 40, 40, 280, 40 + items.length * 48);
        UI.text(c, 'Menu', 60, 76, { size: 22, bold: true, col: '#f1d37a' });
        items.forEach((it, k) => UI.button(c, it.label, 56, 96 + k * 48, 248, 40, { sel: k === S.i, sub: it.sub, fn: () => { S.i = k; audio.sfx('valide'); it.fn(); } }));
        UI.panel(c, 340, 40, 580, 260);
        UI.text(c, ZONES[World.zi].nom, 364, 76, { size: 20, bold: true });
        UI.text(c, ZONES[World.zi].fr, 364, 98, { size: 14, col: '#c9bf9a' });
        const rows = [['Deniers', String(G.deniers)], ['Temps de jeu', formatTime(G.play)], ['Gardiens vaincus', Object.keys(G.champs).length + ' / 5'], ['Compétences', nbComps() + ' / 4'], ['Monstres', G.mons.length + ' (capturés : ' + caughtCount() + '/' + Object.keys(MONSTERS).length + ')'], ['Combats', String(G.stats.battles)], ['Dernier sanctuaire', ZONES[ZONE_INDEX[G.last.zone]].nom]];
        rows.forEach((r, k) => { UI.text(c, r[0], 364, 134 + k * 30, { size: 15, col: '#c9bf9a' }); UI.text(c, r[1], 900, 134 + k * 30, { size: 15, align: 'right' }); });
        UI.hit(40, 40, 280, 40 + items.length * 48, () => { });
        UI.hit(340, 40, 580, 260, () => { });
        items.forEach((it, k) => UI.hit(56, 96 + k * 48, 248, 40, () => { S.i = k; audio.sfx('valide'); it.fn(); }));
    };
    return S;
}

/* ---------- A pop-up list of monsters to pick one ---------- */
function PickMonster(title, list, cb, info) {
    const S = { i: 0, transparent: true };
    S.act = function (a) {
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, list.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') { audio.sfx('valide'); pick(S.i); }
        else if (a === 'back') { audio.sfx('retour'); Game.pop(); }
    };
    function pick(k) { if (!list[k]) return; Game.pop(); cb(list[k]); }
    S.draw = function (c) {
        UI.hit(0, 0, VW, VH, () => Game.pop());
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, VW, VH);
        const w = 520, rows = Math.min(7, list.length), h = 70 + rows * 52, x = (VW - w) / 2, y = (VH - h) / 2;
        UI.panel(c, x, y, w, h); UI.hit(x, y, w, h, () => { });
        UI.text(c, title, VW / 2, y + 36, { size: 20, bold: true, align: 'center', col: '#f1d37a' });
        const top = scrollTop(S.i, rows, list.length);
        list.slice(top, top + rows).forEach((m, k) => {
            const gi = top + k, st = computeStats(m), f = hpOf(m) / st.pv, by = y + 52 + k * 52;
            UI.button(c, '', x + 20, by, w - 40, 46, { sel: gi === S.i, fn: () => { S.i = gi; audio.sfx('valide'); pick(gi); } });
            drawMonIcon(c, m.sp, x + 26, by + 3, 40, {});
            UI.text(c, specOf(m.sp).nom, x + 76, by + 20, { size: 16, bold: true });
            UI.text(c, 'N' + m.lvl + '  ' + hpOf(m) + '/' + st.pv + ' PV', x + 76, by + 38, { size: 12, col: '#c9bf9a' });
            UI.bar(c, x + w - 150, by + 16, 100, 8, f, UI.hpColor(f));
            if (info) UI.text(c, info(m), x + w - 150, by + 38, { size: 11, col: '#e8d8a0' });
        });
    };
    return S;
}

/* ---------- Team and monster detail ---------- */
function monsterList() { return G.team.map(monByUid).filter(Boolean).concat(reserveMons()); }
function statLine(c, label, v, x, y, base) {
    UI.text(c, label, x, y, { size: 14, col: '#c9bf9a' }); UI.text(c, String(v), x + 150, y, { size: 14, align: 'right' });
}
function TeamScene() {
    const S = { i: 0, t: 0 };
    S.update = function (dt) { S.t += dt; };
    function mon() { return monsterList()[S.i]; }
    function actions() {
        const m = mon(); if (!m) return;
        const inTeam = G.team.includes(m.uid);
        const opts = [];
        opts.push({ label: 'Arbre de techniques', sub: m.pts ? m.pts + ' pt' : '', fn: () => Game.push(TreeScene(m)) });
        opts.push({ label: 'Relique tenue', sub: m.relic ? '' : 'aucune', fn: () => Game.push(RelicScene(m)) });
        if (inTeam) {
            opts.push({ label: 'Mettre en réserve', disabled: G.team.length <= 1, fn: () => { G.team = G.team.filter(u => u !== m.uid); S.i = 0; persist(); } });
            const ti = G.team.indexOf(m.uid);
            if (ti > 0) opts.push({ label: 'Passer devant', fn: () => { const a = G.team; [a[ti - 1], a[ti]] = [a[ti], a[ti - 1]]; S.i = ti - 1; persist(); } });
            if (ti < G.team.length - 1) opts.push({ label: 'Reculer d’un rang', fn: () => { const a = G.team; [a[ti + 1], a[ti]] = [a[ti], a[ti + 1]]; S.i = ti + 1; persist(); } });
        } else {
            if (G.team.length < 3) opts.push({ label: 'Ajouter à l’équipe', fn: () => { G.team.push(m.uid); S.i = G.team.length - 1; persist(); } });
            else opts.push({ label: 'Remplacer un équipier…', fn: () => Game.push(PickMonster('Qui laisse sa place ?', teamMons(), (o) => { const k = G.team.indexOf(o.uid); G.team[k] = m.uid; S.i = k; persist(); })) });
        }
        const evo = evolutionPossible(m, G.inv);
        const sp = specOf(m.sp);
        if (sp.evo) opts.push({ label: 'Évoluer', disabled: !evo, sub: evo ? '' : evolutionText(sp.evo).replace('Évolue ', ''), fn: () => { if (evo && evo.type === 'objet') { G.inv[evo.item]--; } Game.push(EvolutionScene(m)); } });
        opts.push({ label: 'Fermer', fn: () => { } });
        Game.push(Choice(specOf(m.sp).nom, opts, { cancel: true }));
    }
    S.act = function (a) {
        const list = monsterList();
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, list.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') { audio.sfx('valide'); actions(); }
        else if (a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); }
    };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, ZONES[World.zi].th);
        const list = monsterList();
        if (S.i >= list.length) S.i = Math.max(0, list.length - 1);
        UI.panel(c, 20, 20, 330, 500); UI.hit(20, 20, 330, 500, () => { });
        UI.text(c, 'Compagnons (' + list.length + ')', 40, 54, { size: 20, bold: true, col: '#f1d37a' });
        const rows = 8, top = scrollTop(S.i, rows, list.length);
        list.slice(top, top + rows).forEach((m, k) => {
            const gi = top + k, y = 70 + k * 54, st = computeStats(m), f = hpOf(m) / st.pv, ti = G.team.indexOf(m.uid);
            UI.button(c, '', 32, y, 306, 48, { sel: gi === S.i, fn: () => { if (S.i === gi) { audio.sfx('valide'); actions(); } else { S.i = gi; audio.sfx('curseur'); } } });
            drawMonIcon(c, m.sp, 38, y + 4, 40, {});
            UI.text(c, specOf(m.sp).nom, 88, y + 20, { size: 15, bold: true });
            UI.text(c, 'N' + m.lvl + (m.pts ? '  ◆' + m.pts : ''), 88, y + 38, { size: 12, col: m.pts ? '#f1d37a' : '#c9bf9a' });
            UI.bar(c, 220, y + 14, 80, 7, f, UI.hpColor(f));
            if (ti >= 0) UI.text(c, '★' + (ti + 1), 324, y + 20, { size: 13, align: 'right', col: '#f1d37a' });
        });
        if (list.length > rows) UI.text(c, (S.i + 1) + '/' + list.length, 336, 512, { size: 11, align: 'right', col: '#a89c78' });
        const m = list[S.i];
        if (!m) return;
        drawMonDetail(c, m, 366, 20, 574, 500, S.t);
        UI.button(c, 'Actions', 790, 470, 130, 36, { size: 15, fn: () => { audio.sfx('valide'); actions(); } });
        UI.button(c, 'Retour', 650, 470, 130, 36, { size: 15, fn: () => { audio.sfx('retour'); Game.pop(); } });
    };
    return S;
}
function drawMonDetail(c, m, x, y, w, h, t) {
    const sp = specOf(m.sp), st = computeStats(m), el = ELEMENTS[sp.el];
    UI.panel(c, x, y, w, h); UI.hit(x, y, w, h, () => { });
    c.save(); c.beginPath(); c.rect(x + 6, y + 6, 200, 170); c.clip();
    const g = c.createLinearGradient(x, y, x, y + 176); g.addColorStop(0, el.col + '44'); g.addColorStop(1, el.dark + '88'); c.fillStyle = g; c.fillRect(x + 6, y + 6, 200, 170);
    drawMon(c, m.sp, x + 106, y + 160, 118, { t });
    c.restore();
    UI.text(c, sp.nom, x + 222, y + 40, { size: 26, bold: true });
    UI.elemChip(c, sp.el, x + 222, y + 52); UI.text(c, el.nom + ' · ' + ROLES[sp.role].nom, x + 240, y + 64, { size: 14, col: el.col });
    UI.text(c, RARETES[sp.rar || 0].nom + ' · stade ' + (sp.stade || 1) + ' · niveau ' + m.lvl, x + 222, y + 88, { size: 13, col: RARETES[sp.rar || 0].col });
    const need = m.lvl >= LEVEL_CAP ? 1 : xpNeeded(m.lvl);
    UI.text(c, 'Expérience', x + 222, y + 112, { size: 12, col: '#c9bf9a' }); UI.bar(c, x + 300, y + 104, 240, 8, m.lvl >= LEVEL_CAP ? 1 : m.xp / need, '#7ab8f0');
    UI.text(c, 'Lien', x + 222, y + 132, { size: 12, col: '#c9bf9a' }); UI.bar(c, x + 300, y + 124, 240, 8, (m.lien || 0) / 100, '#e0788a');
    UI.text(c, 'Points de technique : ' + m.pts, x + 222, y + 156, { size: 13, col: m.pts ? '#f1d37a' : '#c9bf9a' });
    UI.para(c, sp.desc || '', x + 22, y + 200, w - 44, { size: 13, col: '#d8d0b4' });
    // stats
    const f = hpOf(m) / st.pv;
    UI.text(c, 'PV ' + hpOf(m) + ' / ' + st.pv, x + 24, y + 262, { size: 14 }); UI.bar(c, x + 24, y + 270, 150, 7, f, UI.hpColor(f));
    statLine(c, 'Attaque', st.atq, x + 24, y + 304); statLine(c, 'Défense', st.def, x + 24, y + 326); statLine(c, 'Magie', st.mag, x + 24, y + 348); statLine(c, 'Vitesse', st.vit, x + 24, y + 370);
    UI.text(c, 'Relique : ' + relicName(m.relic), x + 24, y + 402, { size: 13, col: '#e8d8a0' });
    if (m.relic) UI.para(c, RELIQUES[m.relic].desc, x + 24, y + 420, 200, { size: 11, col: '#c9bf9a', lh: 13 });
    UI.text(c, specOf(m.sp).evo ? evolutionText(sp.evo) : 'Forme finale', x + 24, y + 470, { size: 12, col: '#a8d0a0' });
    // techniques
    UI.text(c, 'Techniques', x + 270, y + 262, { size: 14, bold: true, col: '#f1d37a' });
    monsterTechs(m).forEach((id, k) => { const t = TECHS[id]; if (k > 8) return; UI.elemChip(c, t.el, x + 270, y + 270 + k * 20); UI.text(c, t.nom, x + 286, y + 282 + k * 20, { size: 13 }); UI.text(c, t.pa + ' PA', x + w - 28, y + 282 + k * 20, { size: 12, align: 'right', col: '#c9bf9a' }); });
    const ps = Object.keys(monsterPassives(m));
    if (ps.length) UI.text(c, 'Passifs : ' + ps.map(k => PASSIFS[k].nom).join(', '), x + 270, y + 466, { size: 11, col: '#a8d0a0' });
}

/* ---------- Skill tree ---------- */
function TreeScene(m) {
    const S = { b: 0, n: 0, t: 0, transparent: false };
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) {
        const tree = treeOf(m.sp);
        if (a === 'left') { S.b = (S.b + 2) % 3; audio.sfx('curseur'); }
        else if (a === 'right') { S.b = (S.b + 1) % 3; audio.sfx('curseur'); }
        else if (a === 'up') { S.n = Math.max(0, S.n - 1); audio.sfx('curseur'); }
        else if (a === 'down') { S.n = Math.min(5, S.n + 1); audio.sfx('curseur'); }
        else if (a === 'ok') buy(tree[S.b].nodes[S.n]);
        else if (a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); }
    };
    function buy(node) {
        if (buyNode(m, node)) { audio.sfx('niveau'); G.mons.forEach(x => { if (x === m) { const s = computeStats(m); if (m.hp !== null && m.hp > s.pv) m.hp = s.pv; } }); persist(); UI.toast(node.nom + ' appris !'); }
        else { audio.sfx('erreur'); UI.toast(nodeBlock(m, node)); }
    }
    S.draw = function (c) {
        SCREEN_BG(c, S.t, ZONES[World.zi].th);
        const tree = treeOf(m.sp), sp = specOf(m.sp);
        UI.text(c, 'Arbre de techniques : ' + sp.nom, 40, 48, { size: 26, bold: true, col: '#f6e7a3' });
        UI.text(c, 'Points disponibles : ' + m.pts, VW - 40, 48, { size: 20, bold: true, align: 'right', col: m.pts ? '#f1d37a' : '#c9bf9a' });
        tree.forEach((br, b) => {
            const x = 40 + b * 300, y = 70;
            UI.panel(c, x, y, 280, 372, { stroke: b === S.b ? '#f1d37a' : '#6a6a50' });
            UI.text(c, br.nom, x + 140, y + 30, { size: 18, bold: true, align: 'center', col: '#f1d37a' });
            br.nodes.forEach((nd, n) => {
                const ny = y + 44 + n * 53, learned = m.nodes.includes(nd.id), blocked = nodeBlock(m, nd), can = !learned && !blocked;
                const sel = b === S.b && n === S.n;
                if (n > 0) line(c, x + 140, ny - 7, x + 140, ny, learned ? '#7fd36b' : '#555', 3);
                c.fillStyle = learned ? 'rgba(70,120,50,.9)' : can ? 'rgba(130,110,40,.9)' : 'rgba(40,40,36,.9)';
                c.beginPath(); c.roundRect ? c.roundRect(x + 14, ny, 252, 44, 6) : c.rect(x + 14, ny, 252, 44); c.fill();
                c.strokeStyle = sel ? '#fff4b0' : learned ? '#9be08a' : can ? '#e8c040' : '#555'; c.lineWidth = sel ? 3 : 1.5; c.stroke();
                if (nd.kind === 'T') star(c, x + 32, ny + 22, 9, '#ffd85a'); else UI.text(c, nd.kind === 'S' ? '▲' : '◆', x + 30, ny + 28, { size: 18, col: nd.kind === 'S' ? '#9ad0ff' : '#e0a0ff' });
                UI.text(c, nd.nom, x + 50, ny + 20, { size: 14, bold: learned || can, col: learned || can ? '#efe6cc' : '#8a8a78' });
                UI.text(c, learned ? 'appris' : nd.cost + ' pt' + (nd.cost > 1 ? 's' : ''), x + 50, ny + 37, { size: 11, col: learned ? '#9be08a' : '#c9bf9a' });
                UI.hit(x + 14, ny, 252, 44, () => { if (S.b === b && S.n === n) buy(nd); else { S.b = b; S.n = n; audio.sfx('curseur'); } });
            });
        });
        const nd = tree[S.b].nodes[S.n], why = nodeBlock(m, nd);
        UI.panel(c, 40, 452, 880, 70);
        UI.text(c, nd.nom, 60, 482, { size: 18, bold: true });
        UI.text(c, nd.desc, 60, 506, { size: 13, col: '#d8d0b4' });
        UI.text(c, why || 'Entrée pour apprendre (' + nd.cost + ' pt)', 900, 482, { size: 14, align: 'right', col: why ? '#e0a0a0' : '#9be08a' });
        UI.button(c, 'Retour', 560, 24, 110, 30, { size: 13, fn: () => { audio.sfx('retour'); Game.pop(); } });
    };
    return S;
}

/* ---------- Held relics ---------- */
function RelicScene(m) {
    const S = { i: 0, transparent: true };
    function items() {
        const l = [{ id: null, label: 'Ne rien tenir' }];
        Object.keys(G.relics).forEach(id => { if (G.relics[id] > 0) l.push({ id, label: RELIQUES[id].nom, sub: '×' + G.relics[id], desc: RELIQUES[id].desc }); });
        return l;
    }
    function equip(it) {
        if (m.relic) G.relics[m.relic] = (G.relics[m.relic] || 0) + 1;
        m.relic = null;
        if (it.id) { G.relics[it.id]--; m.relic = it.id; }
        const s = computeStats(m); if (m.hp !== null && m.hp > s.pv) m.hp = s.pv;
        audio.sfx('valide'); persist(); Game.pop();
    }
    S.act = function (a) {
        const l = items();
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, l.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') equip(l[S.i]);
        else if (a === 'back') { audio.sfx('retour'); Game.pop(); }
    };
    S.draw = function (c) {
        UI.hit(0, 0, VW, VH, () => Game.pop());
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, VW, VH);
        const l = items(), rows = Math.min(8, l.length), w = 520, h = 100 + rows * 44, x = (VW - w) / 2, y = (VH - h) / 2;
        UI.panel(c, x, y, w, h); UI.hit(x, y, w, h, () => { });
        UI.text(c, 'Relique de ' + specOf(m.sp).nom, VW / 2, y + 34, { size: 20, bold: true, align: 'center', col: '#f1d37a' });
        UI.text(c, 'Actuelle : ' + relicName(m.relic), VW / 2, y + 58, { size: 13, align: 'center', col: '#c9bf9a' });
        const top = scrollTop(S.i, rows, l.length);
        l.slice(top, top + rows).forEach((it, k) => UI.button(c, it.label, x + 24, y + 70 + k * 44, w - 48, 38, { sel: top + k === S.i, sub: it.sub, size: 15, fn: () => { S.i = top + k; equip(it); } }));
        if (l[S.i] && l[S.i].desc) UI.text(c, l[S.i].desc, VW / 2, y + h - 14, { size: 13, align: 'center', col: '#d8d0b4' });
    };
    return S;
}

/* ---------- Bag ---------- */
function usableOutside(it) { return it.soin || it.relève || it.lien || it.pierre; }
function BagScene() {
    const S = { i: 0, t: 0 };
    function items() {
        const l = [];
        Object.keys(OBJETS).forEach(id => { if (G.inv[id] > 0) l.push({ it: OBJETS[id], n: G.inv[id] }); });
        Object.keys(G.relics).forEach(id => { if (G.relics[id] > 0) l.push({ rel: RELIQUES[id], n: G.relics[id] }); });
        return l;
    }
    function use(e) {
        const it = e.it; if (!it || !usableOutside(it)) { audio.sfx('erreur'); return; }
        if (it.pierre) {
            const cands = G.mons.filter(m => { const ev = specOf(m.sp).evo; return ev && ev.type === 'objet' && ev.item === it.id; });
            if (!cands.length) { audio.sfx('erreur'); UI.toast('Aucun de vos monstres ne réagit à cette pierre.'); return; }
            Game.push(PickMonster('Faire évoluer', cands, (m) => { G.inv[it.id]--; Game.push(EvolutionScene(m)); }, (m) => evolutionText(specOf(m.sp).evo).replace('Évolue avec : ', '')));
            return;
        }
        const list = it.relève ? G.mons.filter(m => hpOf(m) <= 0) : G.mons.filter(m => hpOf(m) > 0 && (it.lien || hpOf(m) < computeStats(m).pv));
        if (!list.length) { audio.sfx('erreur'); UI.toast('Cela n’aurait aucun effet.'); return; }
        Game.push(PickMonster('Utiliser : ' + it.nom, list, (m) => {
            const st = computeStats(m);
            if (it.relève) m.hp = Math.max(1, Math.floor(st.pv * it.relève)); else if (it.soin) m.hp = Math.min(st.pv, hpOf(m) + it.soin);
            if (it.lien) m.lien = Math.min(100, (m.lien || 0) + it.lien);
            G.inv[it.id]--; audio.sfx('heal'); persist();
        }));
    }
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) {
        const l = items();
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, l.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok' && l[S.i]) { audio.sfx('valide'); use(l[S.i]); }
        else if (a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); }
    };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, ZONES[World.zi].th);
        const l = items();
        if (S.i >= l.length) S.i = Math.max(0, l.length - 1);
        UI.panel(c, 120, 30, 720, 480); UI.hit(120, 30, 720, 480, () => { });
        UI.text(c, 'Sac', 150, 70, { size: 26, bold: true, col: '#f6e7a3' });
        UI.text(c, G.deniers + ' deniers', 810, 70, { size: 18, bold: true, align: 'right', col: '#f1d37a' });
        const rows = 9, top = scrollTop(S.i, rows, l.length);
        if (!l.length) UI.text(c, 'Votre sac est vide.', VW / 2, 200, { size: 18, align: 'center', col: '#c9bf9a' });
        l.slice(top, top + rows).forEach((e, k) => {
            const nm = e.it ? e.it.nom : e.rel.nom + ' (relique)';
            UI.button(c, nm, 150, 90 + k * 40, 660, 34, { sel: top + k === S.i, sub: '×' + e.n, size: 15, align: 'left', fn: () => { if (S.i === top + k) { audio.sfx('valide'); use(e); } else { S.i = top + k; audio.sfx('curseur'); } } });
        });
        const e = l[S.i];
        if (e) UI.text(c, (e.it ? e.it.desc : e.rel.desc) + (e.it && usableOutside(e.it) ? '  (Entrée pour utiliser)' : ''), 150, 480, { size: 14, col: '#d8d0b4' });
        UI.button(c, 'Retour', 700, 468, 110, 30, { size: 13, fn: () => { audio.sfx('retour'); Game.pop(); } });
    };
    return S;
}

/* ---------- Abilities ---------- */
function AbilityScene() {
    const S = { t: 0 };
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) { if (a === 'ok' || a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); } };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, ZONES[World.zi].th);
        UI.hit(0, 0, VW, VH, () => Game.pop());
        UI.panel(c, 100, 50, 760, 440);
        UI.text(c, 'Compétences de déplacement', VW / 2, 96, { size: 26, bold: true, align: 'center', col: '#f6e7a3' });
        COMP_IDS.forEach((id, k) => {
            const cp = COMPETENCES[id], on = G.comps[id], y = 130 + k * 84;
            UI.panel(c, 130, y, 700, 72, { stroke: on ? '#f1d37a' : '#555' });
            UI.text(c, cp.nom, 154, y + 28, { size: 20, bold: true, col: on ? '#f1d37a' : '#7d7d6a' });
            UI.text(c, on ? cp.objet + ' · touche : ' + cp.touche : 'Pas encore obtenue', 154, y + 50, { size: 13, col: on ? '#d8c98a' : '#6a6a5a' });
            UI.text(c, cp.desc, 806, y + 40, { size: 14, align: 'right', col: on ? '#efe6cc' : '#6a6a5a' });
        });
    };
    return S;
}

/* ---------- Bestiary ---------- */
function bestiaryIds() { return Object.keys(MONSTERS); }
function whereIs(id) {
    const out = [];
    ZONES.forEach(z => { const all = z.groupes.concat(z.secret ? [z.secret] : []); if (all.some(g => g.some(e => e[0] === id))) out.push(z.nom); });
    return out;
}
function BestiaryScene() {
    const S = { i: 0, t: 0 };
    const ids = bestiaryIds().concat(Object.keys(GARDIENS));
    const cols = 10;
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) {
        if (a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); return; }
        if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { S.i = UI.nav(a, S.i, ids.length, cols); audio.sfx('curseur'); }
    };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, 'foret');
        UI.text(c, 'Bestiaire', 40, 52, { size: 28, bold: true, col: '#f6e7a3' });
        UI.text(c, caughtCount() + ' capturés · ' + seenCount() + ' vus sur ' + Object.keys(MONSTERS).length, 940, 52, { size: 16, align: 'right', col: '#c9bf9a' });
        const cell = 58;
        ids.forEach((id, k) => {
            const x = 30 + (k % cols) * (cell + 4), y = 70 + Math.floor(k / cols) * (cell + 4), st = G.seen[id] || (GARDIENS[id] && G.champs[id] ? 2 : 0);
            if (st) drawMonIcon(c, id, x, y, cell, { sel: k === S.i, alpha: st === 1 ? 0.45 : 1, t: S.t });
            else { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y, cell, cell); c.strokeStyle = k === S.i ? '#f1d37a' : 'rgba(255,255,255,.15)'; c.lineWidth = k === S.i ? 2 : 1; c.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1); UI.text(c, '?', x + cell / 2, y + 38, { size: 24, align: 'center', col: '#5a5a4a' }); }
            UI.hit(x, y, cell, cell, () => { S.i = k; audio.sfx('curseur'); });
        });
        // detail
        const id = ids[S.i], sp = specOf(id), st = G.seen[id] || (GARDIENS[id] && G.champs[id] ? 2 : 0);
        const x = 650, y = 70, w = 300, h = 440;
        UI.panel(c, x, y, w, h); UI.hit(x, y, w, h, () => { });
        c.save(); c.beginPath(); c.rect(x + 8, y + 8, w - 16, 190); c.clip();
        const el = ELEMENTS[sp.el]; const g = c.createLinearGradient(x, y, x, y + 198); g.addColorStop(0, el.col + '44'); g.addColorStop(1, el.dark + '88'); c.fillStyle = g; c.fillRect(x + 8, y + 8, w - 16, 190);
        if (st) drawMon(c, id, x + w / 2, y + 180, sp.boss ? 150 : 112, { t: S.t, alpha: st === 1 ? 0.35 : 1 });
        else UI.text(c, '?', x + w / 2, y + 130, { size: 80, align: 'center', col: '#4a4a3c' });
        c.restore();
        UI.text(c, st === 2 ? sp.nom : st === 1 ? sp.nom + ' (aperçu)' : '???', x + 18, y + 226, { size: 20, bold: true });
        if (st) {
            UI.text(c, el.nom + ' · ' + ROLES[sp.role].nom + (sp.boss ? ' · Gardien' : ''), x + 18, y + 248, { size: 13, col: el.col });
            if (st === 2) {
                UI.para(c, sp.desc || '', x + 18, y + 274, w - 36, { size: 13, col: '#d8d0b4' });
                if (!sp.boss) {
                    UI.text(c, RARETES[sp.rar || 0].nom, x + 18, y + 370, { size: 13, col: RARETES[sp.rar || 0].col });
                    UI.text(c, sp.evo ? evolutionText(sp.evo) : 'Forme finale', x + 18, y + 392, { size: 12, col: '#a8d0a0' });
                    const wh = whereIs(id);
                    UI.para(c, wh.length ? 'On le croise : ' + wh.join(', ') : 'On ne le trouve que par évolution.', x + 18, y + 414, w - 36, { size: 12, col: '#c9bf9a', lh: 14 });
                }
            } else UI.text(c, 'Capturez-le pour en savoir plus.', x + 18, y + 276, { size: 13, col: '#a89c78' });
        } else UI.text(c, 'Pas encore rencontré.', x + 18, y + 252, { size: 13, col: '#a89c78' });
        UI.button(c, 'Retour', 30, 490, 110, 32, { size: 14, fn: () => { audio.sfx('retour'); Game.pop(); } });
    };
    return S;
}

/* ---------- Shop (Frère Moguel) ---------- */
function ShopScene() {
    const S = { i: 0, tab: 0, t: 0 };
    const zone = ZONES[World.zi];
    function buyList() { return zone.stock.map(id => OBJETS[id] ? { it: OBJETS[id], price: OBJETS[id].prix, kind: 'item' } : { it: RELIQUES[id], price: RELIQUES[id].prix, kind: 'relic' }); }
    function sellList() {
        const l = [];
        Object.keys(OBJETS).forEach(id => { if (G.inv[id] > 0 && OBJETS[id].prix > 0 && !OBJETS[id].capture) l.push({ it: OBJETS[id], price: Math.floor(OBJETS[id].prix * 0.4), kind: 'item', n: G.inv[id] }); });
        Object.keys(G.relics).forEach(id => { if (G.relics[id] > 0 && RELIQUES[id].prix > 0) l.push({ it: RELIQUES[id], price: Math.floor(RELIQUES[id].prix * 0.4), kind: 'relic', n: G.relics[id] }); });
        return l;
    }
    const list = () => S.tab === 0 ? buyList() : sellList();
    function go(e) {
        if (!e) return;
        if (S.tab === 0) {
            if (G.deniers < e.price) { audio.sfx('erreur'); UI.toast('Pas assez de deniers.'); return; }
            G.deniers -= e.price; if (e.kind === 'item') giveItem(e.it.id, 1); else G.relics[e.it.id] = (G.relics[e.it.id] || 0) + 1;
            audio.sfx('achat'); persist();
        } else {
            G.deniers += e.price; if (e.kind === 'item') G.inv[e.it.id]--; else G.relics[e.it.id]--;
            audio.sfx('achat'); persist();
        }
    }
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) {
        const l = list();
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, l.length, 1); audio.sfx('curseur'); }
        else if (a === 'left' || a === 'right' || a === 'tabL' || a === 'tabR') { S.tab = 1 - S.tab; S.i = 0; audio.sfx('curseur'); }
        else if (a === 'ok') go(l[S.i]);
        else if (a === 'back' || a === 'menu') { audio.sfx('retour'); Game.pop(); }
    };
    S.draw = function (c) {
        SCREEN_BG(c, S.t, zone.th);
        const l = list();
        if (S.i >= l.length) S.i = Math.max(0, l.length - 1);
        UI.panel(c, 120, 30, 720, 480); UI.hit(120, 30, 720, 480, () => { });
        drawMoguel(c, 190, 120, S.t);
        UI.text(c, 'Frère Moguel, marchand ambulant', 230, 70, { size: 22, bold: true, col: '#f6e7a3' });
        UI.text(c, G.deniers + ' deniers', 810, 70, { size: 18, bold: true, align: 'right', col: '#f1d37a' });
        ['Acheter', 'Vendre'].forEach((nm, k) => UI.button(c, nm, 230 + k * 140, 84, 130, 32, { sel: S.tab === k, size: 15, fn: () => { S.tab = k; S.i = 0; audio.sfx('curseur'); } }));
        const rows = 8, top = scrollTop(S.i, rows, l.length);
        if (!l.length) UI.text(c, 'Rien à vendre pour l’instant.', VW / 2, 260, { size: 17, align: 'center', col: '#c9bf9a' });
        l.slice(top, top + rows).forEach((e, k) => UI.button(c, e.it.nom + (e.n ? ' (×' + e.n + ')' : e.kind === 'item' && G.inv[e.it.id] ? ' (vous en avez ' + G.inv[e.it.id] + ')' : ''), 150, 130 + k * 40, 660, 34, { sel: top + k === S.i, sub: e.price + ' d', size: 15, align: 'left', disabled: S.tab === 0 && G.deniers < e.price, fn: () => { if (S.i === top + k) go(e); else { S.i = top + k; audio.sfx('curseur'); } } }));
        const e = l[S.i];
        if (e) UI.text(c, e.it.desc, 150, 480, { size: 14, col: '#d8d0b4' });
        UI.button(c, 'Quitter', 720, 466, 100, 30, { size: 13, fn: () => { audio.sfx('retour'); Game.pop(); } });
    };
    return S;
}

/* ---------- Sanctuary: rest, then manage or travel ---------- */
function SanctuaryMenu(e) {
    const sanctuaries = [];
    ZONES.forEach((z, zi) => {
        const Z = (zi === World.zi) ? World.Z : construireZone(z.id);
        Z.ents.filter(x => x.t === 'sanct').forEach((s, k) => { if (G.sanct[s.id]) sanctuaries.push({ id: s.id, zone: z.id, zn: z.nom, x: s.x, y: s.y, k }); });
    });
    const opts = [
        { label: 'Gérer l’équipe', fn: () => Game.push(TeamScene()) },
        { label: 'Sac', fn: () => Game.push(BagScene()) },
        { label: 'Voyager', disabled: sanctuaries.length < 2, sub: sanctuaries.length < 2 ? 'un seul connu' : '', fn: () => Game.push(TravelScene(sanctuaries)) },
        { label: 'Continuer', fn: () => { } }
    ];
    return Choice('Sanctuaire', opts, { text: 'Vos compagnons sont soignés et la partie est sauvegardée.' });
}
function TravelScene(list) {
    const S = { i: 0, transparent: true };
    function go(s) {
        audio.sfx('porte');
        Game.pop();
        World.load(s.zone, null, { x: s.x, y: s.y }); G.last = { zone: s.zone, x: s.x, y: s.y }; World.savePos(); persist();
    }
    S.act = function (a) {
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, list.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') go(list[S.i]);
        else if (a === 'back') { audio.sfx('retour'); Game.pop(); }
    };
    S.draw = function (c) {
        UI.hit(0, 0, VW, VH, () => Game.pop());
        c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, VW, VH);
        const rows = Math.min(8, list.length), w = 520, h = 80 + rows * 46, x = (VW - w) / 2, y = (VH - h) / 2;
        UI.panel(c, x, y, w, h); UI.hit(x, y, w, h, () => { });
        UI.text(c, 'Voyager de sanctuaire en sanctuaire', VW / 2, y + 38, { size: 20, bold: true, align: 'center', col: '#f1d37a' });
        const top = scrollTop(S.i, rows, list.length);
        list.slice(top, top + rows).forEach((s, k) => UI.button(c, s.zn, x + 24, y + 56 + k * 46, w - 48, 38, { sel: top + k === S.i, sub: s.k === 0 ? 'entrée' : 'profondeurs', size: 15, fn: () => { S.i = top + k; go(s); } }));
    };
    return S;
}
