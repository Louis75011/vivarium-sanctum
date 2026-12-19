"use strict";

/* The world: the platform scene where the hero explores the five zones, meets monsters and opens the way with abilities. */

const World = {
    Z: null, zid: 'lucus', zi: 0, ents: [], p: null, camX: 0, camY: 0, t: 0, lastSafe: null, safeT: 0,
    banner: null, fx: [], invuln: 0, fade: 0, near: null, champAsked: {}, deathCool: 0, _prevVy: 0, flash: 0
};

const pxOf = (e) => ({ x: (e.x + 0.5) * TS, y: (e.y + 1) * TS });
const heroFeet = () => World.p.y + HH;

function mobGroup(e) {
    const z = ZONES[World.zi];
    return e.secret ? z.secret : z.groupes[e.g % z.groupes.length];
}

World.load = function (id, spawnId, at) {
    const Z = construireZone(id);
    World.Z = Z; World.zid = id; World.zi = ZONE_INDEX[id];
    (G.cut[id] || []).forEach(i => { Z.cut[i] = 1; });
    const dead = G.dead[id] || {};
    World.ents = Z.ents.filter(e => e.t !== 'depart_note' && !(e.t === 'mob' && dead[e.id])).map(e => Object.assign({}, e));
    World.ents.forEach(e => {
        if (e.t === 'mob') { const g = mobGroup(e); e.sp = g[0][0]; e.px = (e.x + 0.5) * TS; e.py = (e.y + 1) * TS; e.hx = e.px; e.dir = 1; e.alert = 0; e.phase = Math.random() * 6; e.patrolPx = (e.patrol || 3) * TS; }
        if (e.t === 'champion') { e.px = (e.x + 0.5) * TS; e.py = (e.y + 1) * TS; e.beaten = !!G.champs[e.id]; }
    });
    let sx, sy;
    if (at) { sx = at.x; sy = at.y; }
    else { const s = Z.ents.find(e => e.t === 'spawn' && e.id === (spawnId || 'depart')) || Z.ents.find(e => e.t === 'spawn'); sx = s.x; sy = s.y; }
    World.p = newBody((sx + 0.5) * TS, (sy + 1) * TS - HH);
    World.p.face = 1;
    World.lastSafe = { x: World.p.x, y: World.p.y };
    World.camX = World.p.x - VW / 2; World.camY = World.p.y - VH * 0.55; World.clampCam(true);
    World.fx = []; World.champAsked = {}; World.fade = 1; World.invuln = 1.2;
    const z = ZONES[World.zi];
    World.banner = { t: 3.4, s1: z.nom, s2: z.fr + ' (niveaux ' + z.niv[0] + ' à ' + z.niv[1] + ')' };
    G.zone = id; markZoneVisited(id);
    audio.music(World.musicFor());
};
function markZoneVisited(id) { G.flags['z_' + id] = true; }
World.musicFor = function () { return ZONES[World.zi].th === 'foret' ? 'foret' : ZONES[World.zi].th; };
World.clampCam = function (snap) {
    const tx = Math.max(0, Math.min(World.Z.w * TS - VW, World.p.x - VW / 2));
    const ty = Math.max(0, Math.min(World.Z.h * TS - VH, World.p.y - VH * 0.55));
    if (snap) { World.camX = tx; World.camY = ty; }
    else { World.camX += (tx - World.camX) * 0.14; World.camY += (ty - World.camY) * 0.1; }
};
World.savePos = function () { G.px = Math.floor(World.p.x / TS); G.py = Math.floor((heroFeet() - 1) / TS); G.zone = World.zid; };
World.go = function (id, spawnId) { World.load(id, spawnId); World.savePos(); persist(); };
World.puff = function (x, y, col, n, spd) {
    for (let i = 0; i < (n || 10); i++) { const a = Math.random() * 6.283, v = (spd || 60) * (0.4 + Math.random()); World.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.5 + Math.random() * 0.4, col: col || '#f1d37a', r: 2 + Math.random() * 2 }); }
};

/* ---------- Abilities ---------- */
World.useLight = function () {
    const Z = World.Z, cx = World.p.x / TS, cy = World.p.y / TS;
    World.fx.push({ ring: true, x: World.p.x, y: World.p.y, life: 0.7, r: 0 });
    audio.sfx('lumiere');
    let n = 0;
    for (let y = Math.floor(cy - 6); y <= Math.ceil(cy + 6); y++) for (let x = Math.floor(cx - 6); x <= Math.ceil(cx + 6); x++) {
        if (Z.get(x, y) !== TILE.OMBRE || Z.cut[y * Z.w + x]) continue;
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > 6) continue;
        Z.cut[y * Z.w + x] = 1; (G.cut[World.zid] = G.cut[World.zid] || []).push(y * Z.w + x); n++;
        World.puff((x + 0.5) * TS, (y + 0.5) * TS, '#c9a8ff', 3, 50);
    }
    if (n) { UI.toast('La lumière dissipe l’ombre.'); persist(); }
};

/* ---------- Update ---------- */
World.update = function (dt) {
    dt = Math.min(dt, 1 / 20);
    World.t += dt; G.play += dt;
    if (World.invuln > 0) World.invuln -= dt;
    if (World.fade > 0) World.fade = Math.max(0, World.fade - dt * 2.2);
    if (World.banner) { World.banner.t -= dt; if (World.banner.t <= 0) World.banner = null; }
    const p = World.p, Z = World.Z, ab = G.comps;
    const dx = (Inp.held('right') ? 1 : 0) - (Inp.held('left') ? 1 : 0);
    const inp = { dx, dy: Inp.held('down') ? 1 : (Inp.held('up') && p.swim ? -1 : 0), jump: Inp.justPressed('jump'), held: Inp.held('jump'), grapple: Inp.justPressed('grapple') && ab.grappin };
    if (inp.grapple && !p.pull && !p.hang && ringInReach(Z, p)) audio.sfx('grappin');
    if (Inp.justPressed('light') && ab.lumiere) World.useLight();
    const wasSwim = p.swim, wasDJ = p.dj, wasGround = p.onGround || p.coyote > 0, wasHang = !!p.hang, prevVy = p.vy;
    let rem = dt, first = true;
    while (rem > 1e-6) {
        const h = Math.min(rem, 1 / 60);
        stepBody(Z, p, first ? inp : { dx, dy: inp.dy, jump: false, held: inp.held, grapple: false }, ab, h);
        first = false; rem -= h;
        if (p.dead) break;
    }
    if (inp.jump) { if (p.dj && !wasDJ) audio.sfx('saut2'); else if (wasGround && p.vy < -300) audio.sfx('saut'); else if (wasSwim && p.vy < -300) audio.sfx('eau'); }
    if (p.landed && prevVy > 420) audio.sfx('atterrit');
    if (p.swim && !wasSwim) { audio.sfx('eau'); World.puff(p.x, p.y, '#bfe6ff', 8, 70); }
    if (p.hang && !wasHang) World.puff(p.x, p.y, '#f1d37a', 6, 50);
    if (p.onGround && !p.swim) { World.safeT += dt; if (World.safeT > 0.35 && !p.hang) { World.lastSafe = { x: p.x, y: p.y }; } } else World.safeT = 0;
    if (p.dead) World.die(p.dead);
    // fx
    World.fx.forEach(f => { f.life -= dt; if (f.ring) { f.r += dt * 520; return; } f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; });
    World.fx = World.fx.filter(f => f.life > 0);
    World.updateMobs(dt);
    World.checkContacts();
    World.pickNear();
    World.clampCam(false);
};

World.die = function (why) {
    const p = World.p;
    const msg = { noyade: 'L’eau est trop profonde : il faudrait savoir nager.', pointes: 'Aïe, les pointes !', chute: 'Vous tombez, mais le chemin vous ramène en lieu sûr.' }[why] || 'Hop !';
    audio.sfx(why === 'noyade' ? 'eau' : 'pointes');
    UI.toast(msg);
    G.stats.falls++;
    p.dead = null; p.vx = p.vy = 0; p.swim = false; p.hang = null; p.pull = null;
    p.x = World.lastSafe.x; p.y = World.lastSafe.y; p.onGround = false;
    World.fade = 0.8; World.invuln = 1.2;
};

World.groundAhead = function (x, feetY, dir) {
    const Z = World.Z, tx = Math.floor((x + dir * 14) / TS), ty = Math.floor((feetY + 2) / TS);
    const below = Z.get(tx, ty);
    const front = Z.solidFull(tx, ty - 1);
    return !front && (below === TILE.SOL || below === TILE.PLAT);
};
World.updateMobs = function (dt) {
    const p = World.p, fy = heroFeet();
    World.ents.forEach(e => {
        if (e.t !== 'mob') return;
        const near = Math.abs(p.x - e.px) < 5.5 * TS && Math.abs(fy - e.py) < 56 && !p.swim && World.invuln <= 0;
        e.alert = near ? Math.min(1, e.alert + dt * 4) : Math.max(0, e.alert - dt);
        let dir = e.dir, speed = 30;
        if (near && e.alert > 0.5) { dir = p.x > e.px ? 1 : -1; speed = 64; }
        else if (Math.abs(e.px - e.hx) > e.patrolPx) dir = e.px > e.hx ? -1 : 1;
        if (!World.groundAhead(e.px, e.py, dir)) { dir = -dir; if (near) speed = 0; }
        e.dir = dir;
        if (speed && World.groundAhead(e.px, e.py, dir)) e.px += dir * speed * dt;
        e.phase += dt;
        if (near && e.alert > 0.45 && !e.warned) { e.warned = true; audio.sfx('alerte'); }
        if (!near) e.warned = false;
    });
};
World.checkContacts = function () {
    if (World.invuln > 0 || !G.flags.starter || !teamAlive()) return;
    const p = World.p, fy = heroFeet();
    for (const e of World.ents) {
        if (e.t !== 'mob') continue;
        if (Math.abs(p.x - e.px) < 24 && Math.abs(fy - e.py) < 30) { World.startWild(e); return; }
    }
    // the champion comes to meet the hero
    for (const e of World.ents) {
        if (e.t !== 'champion' || e.beaten) continue;
        const d = Math.abs(p.x - e.px);
        if (d > 330) World.champAsked[e.id] = false;
        if (d < 170 && !World.champAsked[e.id] && Math.abs(fy - e.py) < 70) { World.champAsked[e.id] = true; World.challenge(e); return; }
    }
};
World.pickNear = function () {
    const p = World.p, fy = heroFeet();
    let best = null, bd = 1e9;
    World.ents.forEach(e => {
        if (!['coffre', 'sanct', 'pnj', 'panneau', 'porte'].includes(e.t)) return;
        if (e.t === 'coffre' && G.opened[e.id]) return;
        const q = pxOf(e);
        const dxx = Math.abs(p.x - q.x), dyy = Math.abs(fy - q.y);
        if (dxx < 34 && dyy < 46 && dxx + dyy < bd) { best = e; bd = dxx + dyy; }
    });
    World.near = best;
};

/* ---------- Actions ---------- */
World.act = function (a) {
    if (a === 'menu') { audio.sfx('valide'); Game.push(MainMenu()); return; }
    if (a === 'act' && World.near) World.interact(World.near);
};
World.interact = function (e) {
    switch (e.t) {
        case 'coffre': World.openChest(e); break;
        case 'sanct': World.rest(e); break;
        case 'pnj': npcTalk(e); break;
        case 'panneau': speak('Panneau', e.texte); break;
        case 'porte': World.useDoor(e); break;
    }
};
World.openChest = function (e) {
    G.opened[e.id] = true; audio.sfx('coffre');
    const q = pxOf(e); World.puff(q.x, q.y - 14, '#ffe27a', 14, 90);
    const l = e.loot || {};
    let msg;
    if (l.deniers) { G.deniers += l.deniers; msg = l.deniers + ' deniers'; }
    else if (l.objet) { giveItem(l.objet, l.n || 1); msg = (l.n || 1) + ' × ' + OBJETS[l.objet].nom; }
    else if (l.relique) { G.relics[l.relique] = (G.relics[l.relique] || 0) + 1; msg = RELIQUES[l.relique].nom; }
    UI.toast('Coffre : ' + msg + ' !');
    persist();
};
World.rest = function (e) {
    audio.sfx('sanct');
    healAll();
    G.last = { zone: World.zid, x: e.x, y: e.y }; G.sanct[e.id] = true; G.dead[World.zid] = {};
    World.respawnMobs();
    World.savePos(); persist();
    const q = pxOf(e); World.puff(q.x, q.y - 30, '#fff0a8', 18, 70);
    UI.toast('Votre équipe est rétablie. Partie sauvegardée.');
    Game.push(SanctuaryMenu(e));
};
World.respawnMobs = function () {
    const dead = G.dead[World.zid] || {};
    const have = new Set(World.ents.filter(e => e.t === 'mob').map(e => e.id));
    World.Z.ents.forEach(e => {
        if (e.t !== 'mob' || have.has(e.id) || dead[e.id]) return;
        const m = Object.assign({}, e), g = mobGroup(m);
        m.sp = g[0][0]; m.px = (m.x + 0.5) * TS; m.py = (m.y + 1) * TS; m.hx = m.px; m.dir = 1; m.alert = 0; m.phase = 0; m.patrolPx = (m.patrol || 3) * TS;
        World.ents.push(m);
    });
};
World.useDoor = function (e) {
    if (e.id === 'sortie' && !G.champs[ZONES[World.zi].champion]) { audio.sfx('erreur'); speak('Porte scellée', 'La porte reste close : le gardien de ce domaine veille encore au fond de l’arène.'); return; }
    audio.sfx('porte');
    if (e.id === 'sortie' && World.zi === 4) { Story.finalChallenge(); return; }
    if (!e.to) return;
    World.go(e.to, e.spawn);
};

/* ---------- Battles ---------- */
function monsterFor(spId, lvl) {
    const m = newMonster(spId, clamp(lvl, 1, LEVEL_CAP), { auto: true });
    m.hp = null;
    return m;
}
World.startWild = function (e) {
    const dm = DIFFICULTES[Salle.difficulty()] || DIFFICULTES.normal;
    const foes = mobGroup(e).map(([sp, a, b]) => monsterFor(sp, a + Math.floor(Math.random() * (b - a + 1)) + dm.niv));
    foes.forEach(m => markSeen(m.sp));
    audio.sfx('alerte');
    Combat.start({
        foes, wild: true, boss: false, zone: World.zi, label: e.secret ? 'Une créature rare !' : 'Des bêtes sauvages !',
        done(res) {
            if (res.over === 'win') { G.dead[World.zid] = G.dead[World.zid] || {}; G.dead[World.zid][e.id] = true; World.ents = World.ents.filter(x => x !== e); }
            else if (res.over === 'fuite') World.invuln = 2.2;
            World.afterBattle(res);
        }
    });
};
World.challenge = function (e) {
    Story.championIntro(e, () => {
        const z = ZONES[World.zi], dm = DIFFICULTES[Salle.difficulty()] || DIFFICULTES.normal;
        const lvl = z.champNiv + dm.niv;
        const foes = [{ sp: e.id, lvl, nodes: [], relic: null, hp: null, pts: 0, lien: 0, uid: 'boss' }];
        z.gardes.forEach(id => { foes.push(monsterFor(id, lvl - 3)); });
        foes.forEach(m => markSeen(m.sp));
        Combat.start({
            foes, wild: false, boss: true, zone: World.zi, label: specOf(e.id).nom, bossId: e.id,
            done(res) {
                if (res.over === 'win') { e.beaten = true; G.champs[e.id] = true; Story.championOutro(e, z); }
                else World.invuln = 3;
                World.afterBattle(res);
            }
        });
    });
};
World.afterBattle = function (res) {
    if (res.over === 'lose') World.wipe();
    persist();
};
/* The whole team fell: back to the last sanctuary, a few deniers lost. */
World.wipe = function () {
    const loss = Math.floor(G.deniers * 0.1);
    G.deniers -= loss; healAll();
    const l = G.last;
    World.load(l.zone, null, { x: l.x, y: l.y });
    World.savePos();
    UI.toast('Vous vous réveillez au dernier sanctuaire' + (loss ? ' (−' + loss + ' deniers)' : '') + '.');
    persist();
};

/* ---------- Drawing ---------- */
World.draw = function (c) {
    const Z = World.Z, th = ZONES[World.zi].th, t = World.t, cx = Math.round(World.camX), cy = Math.round(World.camY);
    drawBackground(c, th, cx, cy, t, VW, VH);
    // water drawn behind the hero, solid tiles first
    drawTiles(c, Z, cx, cy, th, t, VW, VH);
    const X = (v) => v - cx, Y = (v) => v - cy;
    World.ents.forEach(e => {
        const q = e.t === 'mob' ? { x: e.px, y: e.py } : e.t === 'champion' ? { x: e.px, y: e.py } : pxOf(e);
        const sx = X(q.x), sy = Y(q.y);
        if (sx < -120 || sx > VW + 120 || sy < -150 || sy > VH + 150) return;
        switch (e.t) {
            case 'coffre': drawChest(c, sx, sy, !!G.opened[e.id], t); break;
            case 'sanct': drawSanct(c, sx, sy, t, !!G.sanct[e.id]); break;
            case 'panneau': drawSign(c, sx, sy); break;
            case 'porte': drawDoor(c, sx, sy, e.id !== 'sortie' || !!G.champs[ZONES[World.zi].champion], t); break;
            case 'pnj': if (e.id === 'moguel') drawMoguel(c, sx, sy, t); else drawPerson(c, e.id, sx, sy, Math.sign(World.p.x - q.x) || 1, t); break;
            case 'mob': {
                const sec = e.secret;
                if (sec) ell(c, sx, sy - 14, 26 + Math.sin(t * 4) * 3, 22, 'rgba(255,230,120,.2)');
                drawMon(c, e.sp, sx, sy, 38, { dir: e.dir, t, seed: e.phase });
                if (e.alert > 0.45) UI.text(c, '!', sx, sy - 56, { size: 22, bold: true, align: 'center', col: '#ff6a4a' });
                break;
            }
            case 'champion':
                if (!e.beaten) { ell(c, sx, sy - 40, 70, 54, 'rgba(255,220,120,' + (0.1 + Math.sin(t * 2) * 0.04) + ')'); drawMon(c, e.id, sx, sy, 92, { dir: -1, t }); }
                break;
        }
    });
    // rings that are lit when the hero hangs on them
    const p = World.p;
    // hero
    const ringT = p.pull ? p.pull : null;
    if (ringT) line(c, X(p.x), Y(p.y), X(ringT.x), Y(ringT.y), '#e8d8a0', 2);
    else if (p.hang) line(c, X(p.x), Y(p.y), X(p.hang.x), Y(p.hang.y), '#e8d8a0', 2);
    const blink = World.invuln > 0 && Math.floor(t * 14) % 2 === 0 && World.invuln < 1.2 ? 0.45 : 1;
    const moving = Math.abs(p.vx) > 5 && p.onGround;
    c.save();
    if (p.swim) { c.beginPath(); c.rect(X(p.x) - 30, Y(p.y) - 40, 60, 40 + 4); c.clip(); }
    drawPerson(c, 'hero', X(p.x), Y(heroFeet()), p.face, t, { run: moving, alpha: p.swim ? 0.85 : blink });
    c.restore();
    if (p.swim) { c.fillStyle = 'rgba(80,150,220,.28)'; c.fillRect(X(p.x) - 14, Y(p.y) - 6, 28, 22); }
    // effects
    World.fx.forEach(f => {
        if (f.ring) { c.strokeStyle = 'rgba(255,240,170,' + Math.max(0, f.life * 1.4) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(X(f.x), Y(f.y), f.r, 0, 6.3); c.stroke(); return; }
        c.globalAlpha = Math.max(0, Math.min(1, f.life * 2)); circ(c, X(f.x), Y(f.y), f.r, f.col); c.globalAlpha = 1;
    });
    // prompt
    if (World.near && !World.paused) {
        const e = World.near, q = pxOf(e), label = { coffre: 'Ouvrir', sanct: 'Se reposer', pnj: 'Parler', panneau: 'Lire', porte: 'Entrer' }[e.t];
        const px = X(q.x), py = Y(q.y) - (e.t === 'sanct' ? 56 : e.t === 'porte' ? 62 : 48);
        c.font = UI.font(14, true);
        const txt = (Inp.padActive ? 'X' : 'E') + ' : ' + label, w = c.measureText(txt).width + 18;
        UI.panel(c, px - w / 2, py - 15, w, 24, { stroke: '#f1d37a' });
        UI.text(c, txt, px, py + 2, { size: 14, bold: true, align: 'center' });
    }
    World.drawHud(c);
    if (World.fade > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, World.fade) + ')'; c.fillRect(0, 0, VW, VH); }
};
World.drawHud = function (c) {
    // team
    const team = teamMons();
    team.forEach((m, i) => {
        const x = 12 + i * 112, y = 10, st = computeStats(m), f = hpOf(m) / st.pv;
        UI.panel(c, x, y, 106, 50, { top: 'rgba(20,30,18,.82)', bot: 'rgba(10,16,10,.84)' });
        drawMonIcon(c, m.sp, x + 4, y + 4, 42, { alpha: f > 0 ? 1 : 0.4 });
        UI.text(c, 'N' + m.lvl, x + 52, y + 20, { size: 13, bold: true, col: '#f1d37a' });
        UI.elemChip(c, specOf(m.sp).el, x + 86, y + 9);
        UI.bar(c, x + 50, y + 28, 50, 8, f, UI.hpColor(f));
        UI.text(c, String(hpOf(m)), x + 50, y + 46, { size: 11, col: '#d8d0b4' });
    });
    UI.text(c, G.deniers + ' deniers', VW - 14, 26, { size: 16, bold: true, align: 'right', col: '#f1d37a' });
    COMP_IDS.forEach((id, i) => {
        const x = VW - 14 - (4 - i) * 34, y = 36, on = G.comps[id];
        UI.panel(c, x, y, 30, 30, { stroke: on ? '#f1d37a' : '#555' });
        UI.text(c, { saut2: '⇧⇧', nage: '≈', grappin: 'G', lumiere: 'R' }[id], x + 15, y + 21, { size: 15, bold: true, align: 'center', col: on ? '#f1d37a' : '#6a6a5a' });
    });
    UI.button(c, 'Menu', VW - 84, 72, 70, 26, { size: 13, fn: () => { audio.sfx('valide'); Game.push(MainMenu()); } });
    UI.text(c, 'Tab : menu', VW - 14, VH - 10, { size: 12, align: 'right', col: 'rgba(230,220,190,.7)' });
    if (World.banner) {
        const a = Math.min(1, World.banner.t * 1.2, (3.4 - World.banner.t) * 3);
        c.globalAlpha = a;
        UI.text(c, World.banner.s1, VW / 2, 120, { size: 40, bold: true, align: 'center', col: '#f6e7a3' });
        UI.text(c, World.banner.s2, VW / 2, 150, { size: 18, align: 'center', col: '#e8e0c8' });
        c.globalAlpha = 1;
    }
};

const WorldScene = {
    enter() { audio.music(World.musicFor()); Inp.clear(); },
    resume() { audio.music(World.musicFor()); Inp.clear(); },
    update(dt) { World.paused = false; World.update(dt); },
    act(a) { World.act(a); },
    draw(c) { World.draw(c); }
};
