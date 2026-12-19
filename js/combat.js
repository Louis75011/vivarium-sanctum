"use strict";

/* The 3 against 3 battle scene: an initiative queue, action points, targets with a preview, animated playback of engine events. */

const Combat = {
    start(o) { Game.push(CombatScene(o)); }
};

const SLOT_X = [[410, 295, 180], [550, 665, 780]];
const SLOT_X_BOSS = [610, 740, 860];
const GROUND_Y = 322;

function CombatScene(o) {
    const diff = Salle.difficulty();
    const B = createBattle({ player: teamMons(), foes: o.foes, wild: o.wild, boss: o.boss, zone: o.zone, inv: G.inv, diff, rng: Math.random });
    const S = {
        B, t: 0, queue: [], wait: 0, phase: 'intro', introT: 1.6, actor: null, msg: '', msgT: 0, pops: [], fly: null, shake: 0,
        slots: [B.camps[0].slice(), B.camps[1].slice()], vis: new Map(), menu: null, menuStack: [], target: null, over: 0, fast: false,
        banner: null, chainShow: 0, lastTech: null, resultDone: false
    };
    S.slots.forEach(arr => arr.forEach(u => S.vis.set(u, { hp: u.hp, alive: u.alive, x: 0, y: 0, lunge: 0, flash: 0, hide: 0, fade: u.alive ? 1 : 0, shake: 0 })));
    B.units.forEach(u => { const v = S.vis.get(u); if (v) { v.show = true; } });
    B.units.forEach(u => { if (u.boss) markSeen(u.sp); else markSeen(u.sp); });
    G.stats.battles++;

    const posOf = (u) => {
        const arr = S.slots[u.camp], i = Math.max(0, arr.indexOf(u));
        const bossFront = u.camp === 1 && S.slots[1].some(x => x.boss);
        const bx = (bossFront ? SLOT_X_BOSS : SLOT_X[u.camp])[i];
        return { x: bx, y: GROUND_Y + (i === 1 ? -14 : i === 2 ? 8 : 0) * 0 };
    };
    const sizeOf = (u) => u.boss ? 118 : 66 + ((specOf(u.sp).stade || 1) - 1) * 10;

    /* ---------- Playback of the events produced by the engine ---------- */
    function flush() { while (B.events.length) S.queue.push(B.events.shift()); }
    function popup(u, text, col, size) {
        const p = posOf(u);
        S.pops.push({ x: p.x + (Math.random() * 24 - 12), y: p.y - sizeOf(u) - 6, t: 1.1, s: text, col: col || '#fff', size: size || 22 });
    }
    function say2(s) { S.msg = s; S.msgT = 2.2; }
    function playEvent(e) {
        const vis = (u) => S.vis.get(u);
        switch (e.k) {
            case 'turn': S.actor = e.u; S.wait = 0.12; break;
            case 'tech': {
                S.lastTech = e.tech;
                const v = vis(e.u), dir = e.u.camp === 0 ? 1 : -1;
                if (v) { v.lunge = dir * 1; }
                say2(e.u.nom + ' : ' + e.tech.nom);
                audio.sfx(e.tech.pw > 0 ? 'lancer' : 'heal');
                S.wait = 0.5; break;
            }
            case 'hit': {
                const v = vis(e.tg);
                if (v) { v.hp = e.hp; v.flash = 1; v.shake = 1; }
                if (e.dot) { popup(e.tg, String(e.dmg), STATUTS[e.dot] ? STATUTS[e.dot].col : '#fff', 18); audio.sfx('hit'); S.wait = 0.28; break; }
                let col = '#fff', note = '';
                if (e.mult > 1.05) { col = '#ffd85a'; note = ' ▲'; audio.sfx('faible'); }
                else if (e.mult < 0.95) { col = '#9ab'; note = ' ▼'; audio.sfx('resiste'); }
                else audio.sfx(e.crit ? 'crit' : 'hit');
                if (e.crit) { col = '#ff7a5a'; note += ' !'; audio.sfx('crit'); }
                popup(e.tg, (e.absorbed && !e.dmg ? '0' : e.dmg) + note, col, e.crit ? 28 : 22);
                S.shake = e.crit ? 0.35 : 0.18;
                S.wait = 0.42; break;
            }
            case 'heal': {
                const v = vis(e.tg);
                if (v) { v.hp = e.hp; v.alive = true; v.fade = 1; }
                if (!e.quiet || e.n > 0) { popup(e.tg, '+' + e.n, '#7fe07a', 20); audio.sfx('heal'); }
                S.wait = 0.35; break;
            }
            case 'status': {
                const d = STATUTS[e.st];
                if (d) { popup(e.tg, d.nom, d.col, 16); audio.sfx('statut'); }
                S.wait = 0.25; break;
            }
            case 'ko': { const v = vis(e.tg); if (v) v.alive = false; audio.sfx('ko'); S.wait = 0.5; break; }
            case 'combo': { S.banner = { s: 'Combo : ' + e.nom, t: 1.2 }; audio.sfx('combo'); S.wait = 0.4; break; }
            case 'chain': { S.chainShow = 1.2; S.chainN = e.n; S.wait = 0.1; break; }
            case 'enrage': { S.banner = { s: e.u.nom + ' est en fureur !', t: 1.3 }; audio.sfx('alerte'); S.wait = 0.6; break; }
            case 'miss': { popup(e.tg, 'Raté', '#bbb', 18); S.wait = 0.3; break; }
            case 'item': { say2(e.u.nom + ' : ' + e.it.nom); audio.sfx('valide'); S.wait = 0.4; break; }
            case 'capture': {
                say2(e.u.nom + ' lance ' + e.it.nom + ' !');
                S.fly = { t: 0, from: posOf(e.u), tg: e.tg, col: '#e8c040' };
                audio.sfx('lancer'); S.wait = 0.9; break;
            }
            case 'caught': { const v = vis(e.tg); if (v) { v.alive = false; v.caught = true; } S.fly = null; audio.sfx('caught'); S.banner = { s: e.tg.nom + ' est capturé !', t: 1.6 }; S.wait = 1.0; break; }
            case 'escaped': { S.fly = null; audio.sfx('escaped'); popup(e.tg, 'Libéré !', '#ffcf7a', 20); S.wait = 0.6; break; }
            case 'swap': {
                const a = S.slots[e.u.camp], i = a.indexOf(e.u), j = a.indexOf(e.other);
                if (i >= 0 && j >= 0) { a[i] = e.other; a[j] = e.u; }
                audio.sfx('permute'); S.wait = 0.4; break;
            }
            case 'flee': { audio.sfx('escaped'); S.wait = 0.5; break; }
            case 'end': S.wait = 0.05; break;
            case 'text': {
                if (!/ : /.test(e.s) || /^Combo/.test(e.s)) { say2(e.s); S.wait = Math.max(S.wait, 0.28); }
                break;
            }
        }
    }

    /* ---------- Turn logic ---------- */
    function aiOrAuto(u) {
        aiTurn(B, u);
        flush();
        if (!B.over) { finishTurn(B, u); flush(); }
        S.phase = 'play';
    }
    function nextActor() {
        if (B.over) { S.phase = 'ending'; S.over = 0; return; }
        const u = nextTurn(B);
        flush();
        if (B.over) { S.phase = 'play'; return; }
        if (!u) { S.phase = 'play'; return; }
        S.actor = u;
        if (u.camp === 1 || B.auto) { S.menu = null; aiOrAuto(u); }
        else { S.phase = 'chooseWait'; openMain(); }
    }
    function afterAction() {
        flush();
        const u = S.actor;
        S.menu = null; S.menuStack = []; S.target = null;
        S.phase = 'afterPlay';
        S.afterU = u;
    }
    function endTurn() {
        const u = S.actor;
        if (!u || B.over) return;
        finishTurn(B, u); flush();
        S.menu = null; S.menuStack = []; S.target = null; S.phase = 'play';
    }

    /* ---------- Menus ---------- */
    function listMenu(title, items, opt) {
        opt = opt || {};
        return { title, items, cols: opt.cols || 1, idx: Math.min(opt.idx || 0, Math.max(0, items.length - 1)), desc: opt.desc, back: opt.back !== false };
    }
    function pushMenu(m) { if (S.menu) S.menuStack.push(S.menu); S.menu = m; audio.sfx('curseur'); }
    function popMenu() { if (S.menuStack.length) { S.menu = S.menuStack.pop(); audio.sfx('retour'); } else if (S.target) { S.target = null; } }
    function openMain() {
        const u = S.actor, items = [];
        const anyCapture = B.wild && !B.boss && Object.keys(OBJETS).some(id => OBJETS[id].capture && (B.inv[id] || 0) > 0);
        items.push({ label: 'Technique', fn: () => openTechs() });
        items.push({ label: 'Objet', fn: () => openItems(), disabled: u.pa < 1 || !Object.keys(OBJETS).some(id => (OBJETS[id].soin || OBJETS[id].purge || OBJETS[id].relève) && (B.inv[id] || 0) > 0) });
        items.push({ label: 'Capturer', fn: () => openCapture(), disabled: !B.wild || B.boss || u.pa < 2 || !anyCapture, sub: B.wild && !B.boss ? '2 PA' : '' });
        items.push({ label: 'Permuter', fn: () => openSwap(), disabled: u.pa < 1 || B.camps[0].filter(x => x.alive).length < 2, sub: '1 PA' });
        items.push({ label: 'Fuir', fn: () => { if (!B.wild || B.boss) { audio.sfx('erreur'); say2('Impossible de fuir ce combat.'); return; } if (u.pa < 3) { audio.sfx('erreur'); say2('Fuir demande 3 PA.'); return; } tryFlee(B, u); afterAction(); }, disabled: !B.wild || B.boss, sub: B.wild && !B.boss ? '3 PA' : '' });
        items.push({ label: B.auto ? 'Auto : oui' : 'Auto : non', fn: () => { B.auto = !B.auto; audio.sfx('valide'); if (B.auto) { aiOrAuto(S.actor); S.menu = null; } else openMain(); } });
        items.push({ label: 'Passer', fn: () => { audio.sfx('valide'); endTurn(); } });
        S.menu = listMenu('main', items, { cols: 4, back: false });
        S.menuStack = []; S.target = null;
    }
    function techDesc(t) { return t.desc || ''; }
    function openTechs() {
        const u = S.actor;
        const items = u.techs.map(id => {
            const t = TECHS[id];
            return { label: t.nom, sub: t.pa + ' PA', disabled: u.pa < t.pa, tech: t, fn: () => chooseTarget(t) };
        });
        pushMenu(listMenu('Technique', items, { cols: 2, desc: (it) => it.tech ? ELEMENTS[it.tech.el].nom + ' : ' + techDesc(it.tech) : '' }));
    }
    function openItems() {
        const items = [];
        Object.keys(OBJETS).forEach(id => {
            const it = OBJETS[id], n = B.inv[id] || 0;
            if (!n || !(it.soin || it.purge || it.relève)) return;
            items.push({ label: it.nom, sub: '×' + n, it, fn: () => chooseItemTarget(it) });
        });
        if (!items.length) { audio.sfx('erreur'); return; }
        pushMenu(listMenu('Objet', items, { cols: 2, desc: (x) => x.it ? x.it.desc : '' }));
    }
    function openCapture() {
        const items = [];
        Object.keys(OBJETS).forEach(id => {
            const it = OBJETS[id], n = B.inv[id] || 0;
            if (!n || !it.capture) return;
            items.push({ label: it.nom, sub: '×' + n, it, fn: () => chooseCaptureTarget(it) });
        });
        if (!items.length) { audio.sfx('erreur'); return; }
        pushMenu(listMenu('Capturer', items, { cols: 2, desc: (x) => x.it ? x.it.desc + ' Affaiblissez d’abord la créature.' : '' }));
    }
    function openSwap() {
        const u = S.actor;
        const items = B.camps[0].filter(x => x !== u).map(x => ({ label: x.nom, sub: x.alive ? Math.max(0, x.hp) + ' PV' : 'à terre', disabled: !x.alive, unit: x, fn: () => { trySwap(B, u, x); afterAction(); } }));
        pushMenu(listMenu('Permuter', items, { cols: 2, desc: () => 'Échange de place avec un allié (1 PA).' }));
    }
    function chooseTarget(tech) {
        const u = S.actor;
        const list = targetsFor(B, u, tech);
        if (!list.length) { audio.sfx('erreur'); return; }
        const direct = tech.cb === 's' || tech.cb === 'E' || tech.cb === 'A' || list.length === 1 || tech.cb === 'e' && tech.pt === 'c';
        if (direct) { exec(() => useTech(B, u, tech.id, list[0])); return; }
        S.target = { list, i: 0, kind: 'tech', tech, confirm: (tg) => exec(() => useTech(B, u, tech.id, tg)) };
        audio.sfx('curseur');
    }
    function chooseItemTarget(it) {
        const u = S.actor;
        const list = B.camps[0].filter(x => it.relève ? !x.alive && !x.caught : x.alive);
        if (!list.length) { audio.sfx('erreur'); say2('Personne à soigner.'); return; }
        S.target = { list, i: 0, kind: 'item', item: it, confirm: (tg) => exec(() => useItem(B, u, it.id, tg)) };
        audio.sfx('curseur');
    }
    function chooseCaptureTarget(it) {
        const u = S.actor;
        const list = B.camps[1].filter(x => x.alive);
        S.target = { list, i: 0, kind: 'capture', item: it, confirm: (tg) => exec(() => useCapture(B, u, it.id, tg)) };
        audio.sfx('curseur');
    }
    function exec(fn) {
        const ok = fn();
        if (!ok) { audio.sfx('erreur'); return; }
        afterAction();
    }

    /* ---------- Per-frame update ---------- */
    S.update = function (dt) {
        S.t += dt;
        const spd = (Inp.held('ok') && (S.phase === 'play' || S.phase === 'afterPlay' || S.phase === 'intro')) || S.fast ? 3 : 1;
        const d = dt * spd;
        // visuals
        S.vis.forEach(v => { v.lunge *= Math.pow(0.0008, dt); v.flash = Math.max(0, v.flash - dt * 4); v.shake = Math.max(0, v.shake - dt * 4); v.fade += ((v.alive ? 1 : 0) - v.fade) * Math.min(1, dt * 6); });
        S.pops.forEach(p => { p.t -= dt; p.y -= dt * 34; });
        S.pops = S.pops.filter(p => p.t > 0);
        if (S.shake > 0) S.shake -= dt;
        if (S.msgT > 0) S.msgT -= dt;
        if (S.chainShow > 0) S.chainShow -= dt;
        if (S.banner) { S.banner.t -= dt; if (S.banner.t <= 0) S.banner = null; }
        if (S.fly) S.fly.t += dt;
        // phases
        if (S.phase === 'intro') { S.introT -= d; if (S.introT <= 0) { S.phase = 'play'; audio.music(o.boss ? (specOf(o.bossId || 'x') && specOf(o.bossId || 'x').final ? 'gardienne' : 'boss') : 'combat'); } return; }
        if (S.wait > 0) { S.wait -= d; return; }
        if (S.queue.length) { playEvent(S.queue.shift()); return; }
        if (S.phase === 'play') {
            if (B.over) { S.phase = 'ending'; S.over = 0; return; }
            nextActor(); return;
        }
        if (S.phase === 'afterPlay') {
            const u = S.afterU;
            if (B.over) { S.phase = 'ending'; S.over = 0; return; }
            if (u && u.alive && u.pa > 0 && !B.auto) { S.phase = 'chooseWait'; openMain(); return; }
            if (u && !B.over) { finishTurn(B, u); flush(); }
            S.phase = 'play'; return;
        }
        if (S.phase === 'chooseWait') { S.phase = 'choose'; return; }
        if (S.phase === 'ending') {
            S.over += dt;
            if (S.over > 0.6 && !S.resultDone) { S.resultDone = true; finish(); }
        }
    };

    function finish() {
        const res = { over: B.over };
        if (B.over === 'win' || B.over === 'fuite') {
            const rep = applyBattleResult(B, G);
            rep.drops = [];
            if (B.over === 'win') {
                G.stats.victories++;
                const drop = (id, p) => { if (Math.random() < p) { giveItem(id, 1); rep.drops.push(OBJETS[id].nom); } };
                if (B.wild) { drop('potion', 0.22); drop('cage', 0.18); drop('friandise', 0.1); }
                else { drop('grande_potion', 0.6); }
            }
            if (B.captured) {
                const m = B.captured.mon;
                m.hp = computeStats(m).pv; m.uid = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 999);
                G.mons.push(m); if (G.team.length < 3) G.team.push(m.uid);
                G.seen[m.sp] = 2; G.stats.captures++;
                rep.caught = m;
            }
            if (B.over === 'fuite') { rep.xp = 0; rep.deniers = 0; }
            Game.push(ResultScene(B, rep, o, res));
        } else {
            Game.push(ResultScene(B, null, o, res));
        }
    }

    /* ---------- Input ---------- */
    S.act = function (a) {
        if (S.phase === 'intro') { if (a === 'ok') S.introT = 0; return; }
        if (S.phase === 'choose' || S.phase === 'chooseWait') {
            if (a === 'menu') return;
            if (S.target) {
                const T = S.target;
                if (a === 'left' || a === 'up') { T.i = (T.i + T.list.length - 1) % T.list.length; audio.sfx('curseur'); }
                else if (a === 'right' || a === 'down') { T.i = (T.i + 1) % T.list.length; audio.sfx('curseur'); }
                else if (a === 'ok') { const tg = T.list[T.i]; S.target = null; T.confirm(tg); }
                else if (a === 'back') { S.target = null; audio.sfx('retour'); }
                return;
            }
            const m = S.menu;
            if (!m) return;
            if (a === 'back') { if (m.back) popMenu(); return; }
            if (a === 'up' || a === 'down' || a === 'left' || a === 'right') {
                const n = m.items.length, ni = UI.nav(a, m.idx, n, m.cols);
                if (ni !== m.idx) { m.idx = ni; audio.sfx('curseur'); }
                return;
            }
            if (a === 'ok') { const it = m.items[m.idx]; if (!it) return; if (it.disabled) { audio.sfx('erreur'); return; } audio.sfx('valide'); it.fn(); }
        }
        if (a === 'ok' && S.phase === 'ending' && S.over > 0.2 && !S.resultDone) { S.over = 1; }
    };
    S.click = function (p) {
        if (S.phase === 'intro') { S.introT = 0; return; }
        if ((S.phase === 'choose') && S.target) {
            const T = S.target;
            for (let i = 0; i < T.list.length; i++) {
                const u = T.list[i], q = posOf(u), h = sizeOf(u);
                if (p.x > q.x - 50 && p.x < q.x + 50 && p.y > q.y - h - 20 && p.y < q.y + 10) { T.i = i; S.target = null; T.confirm(u); return; }
            }
            S.target = null; audio.sfx('retour');
        }
    };

    /* ---------- Drawing ---------- */
    function drawUnit(c, u) {
        const v = S.vis.get(u);
        if (!v) return;
        const q = posOf(u), size = sizeOf(u);
        const dir = u.camp === 0 ? 1 : -1;
        if (v.fade < 0.02) return;
        let x = q.x + v.lunge * 40 + (v.shake > 0 ? Math.sin(S.t * 60) * 6 * v.shake : 0), y = q.y;
        const isAct = S.actor === u && !B.over && S.phase !== 'ending';
        if (isAct) { y -= 3 + Math.sin(S.t * 6) * 2; }
        const tgSel = S.target && S.target.list[S.target.i] === u;
        if (tgSel) ell(c, x, y + 2, 46, 11, 'rgba(255,230,120,.55)');
        const rot = !v.alive ? 0.4 * (1 - v.fade) : 0;
        drawMon(c, u.sp, x, y, size, { dir, t: S.t, seed: u.pos, alpha: v.fade * (v.caught ? 0.6 : 1), flash: v.flash * 0.8, rot: dir * rot });
        // plate
        if (v.alive) {
            const w = u.boss ? 150 : 104, px = x - w / 2, py = y + 14;
            UI.panel(c, px, py, w, 40, { top: 'rgba(20,26,18,.86)', bot: 'rgba(10,14,10,.88)', stroke: isAct ? '#f1d37a' : '#6a6a50' });
            UI.elemChip(c, u.el, px + 5, py + 5);
            UI.text(c, u.nom, px + 21, py + 16, { size: 12, bold: true });
            UI.text(c, 'N' + u.lvl, px + w - 6, py + 16, { size: 11, align: 'right', col: '#f1d37a' });
            const f = Math.max(0, v.hp) / u.hpMax;
            UI.bar(c, px + 6, py + 22, w - 12, 7, f, UI.hpColor(f));
            if (u.sh > 0) UI.bar(c, px + 6, py + 22, w - 12, 3, u.sh / Math.max(1, u.shMax), '#9ad0ff', 'rgba(0,0,0,0)');
            let sx = px + 6;
            Object.keys(u.s).forEach(id => { const d = STATUTS[id]; if (!d) return; c.fillStyle = d.col; c.fillRect(sx, py + 32, 24, 6); UI.text(c, d.ab, sx + 12, py + 38, { size: 7, align: 'center', col: '#111', shadow: false }); sx += 27; });
            if (u.camp === 0) UI.text(c, Math.max(0, v.hp) + '/' + u.hpMax, px + w - 6, py + 38, { size: 10, align: 'right', col: '#d8d0b4' });
        }
        if (tgSel) UI.text(c, '▼', x, y - size - 14 + Math.sin(S.t * 8) * 3, { size: 22, align: 'center', col: '#f1d37a' });
    }
    function drawQueue(c) {
        const q = previewQueue(B, 8);
        UI.panel(c, VW / 2 - 190, 6, 380, 46, { top: 'rgba(20,26,18,.8)', bot: 'rgba(10,14,10,.8)' });
        q.forEach((u, i) => {
            const x = VW / 2 - 182 + i * 46;
            c.save();
            c.fillStyle = u.camp === 0 ? 'rgba(60,110,200,.55)' : 'rgba(190,70,60,.55)';
            c.fillRect(x, 10, 40, 38);
            drawMonIcon(c, u.sp, x, 10, 38, { sel: i === 0 && S.actor === u });
            c.restore();
        });
    }
    function drawPanel(c) {
        const y = 392, h = 140;
        UI.panel(c, 8, y, VW - 16, h);
        const u = S.actor;
        const m = S.menu;
        if (u && u.camp === 0 && (S.phase === 'choose' || S.phase === 'chooseWait')) {
            UI.text(c, u.nom, 24, y + 28, { size: 18, bold: true, col: '#f1d37a' });
            UI.text(c, 'Points d’action', 24, y + 50, { size: 12, col: '#c9bf9a' });
            for (let i = 0; i < 4; i++) { c.fillStyle = i < u.pa ? '#f1d37a' : 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(32 + i * 24, y + 68, 8, 0, 6.3); c.fill(); c.strokeStyle = '#8a7a46'; c.stroke(); }
            if (u.relic) UI.text(c, u.relic.nom, 24, y + 96, { size: 12, col: '#d8c98a' });
            const tn = Object.keys(u.s).map(id => STATUTS[id].nom).join(', ');
            if (tn) UI.text(c, tn, 24, y + 114, { size: 12, col: '#e0a0a0' });
            if (S.target) {
                const T = S.target, tg = T.list[T.i];
                UI.text(c, 'Choisissez une cible (◀ ▶, Entrée)', 230, y + 28, { size: 16, bold: true });
                if (T.kind === 'tech' && T.tech.pw > 0) {
                    const dmg = Math.round(previewDamage(B, u, T.tech, tg)), mult = elemMult(T.tech.el, tg.el);
                    UI.text(c, T.tech.nom + ' sur ' + tg.nom + ' : environ ' + dmg + ' dégâts', 230, y + 56, { size: 15 });
                    UI.text(c, mult > 1.05 ? 'Efficace ! ▲' : mult < 0.95 ? 'Peu efficace ▼' : 'Efficacité normale', 230, y + 80, { size: 14, col: mult > 1.05 ? '#ffd85a' : mult < 0.95 ? '#9ab' : '#c9bf9a' });
                } else if (T.kind === 'capture') {
                    const ch = captureChance(B, tg, T.item);
                    UI.text(c, T.item.nom + ' sur ' + tg.nom, 230, y + 56, { size: 15 });
                    UI.text(c, 'Chances de capture : ' + Math.round(ch * 100) + ' %', 230, y + 80, { size: 15, col: ch > 0.6 ? '#7fe07a' : ch > 0.3 ? '#ffd85a' : '#ff9a7a' });
                } else if (T.kind === 'item') {
                    UI.text(c, T.item.nom + ' sur ' + tg.nom + (tg.alive ? ' (' + tg.hp + '/' + tg.hpMax + ')' : ' (à terre)'), 230, y + 56, { size: 15 });
                } else if (T.tech) UI.text(c, T.tech.nom + ' sur ' + tg.nom, 230, y + 56, { size: 15 });
                UI.button(c, 'Annuler', VW - 150, y + 96, 120, 30, { fn: () => { S.target = null; audio.sfx('retour'); }, size: 14 });
                // clickable targets
                T.list.forEach((x, i) => { const q = posOf(x), hh = sizeOf(x); UI.hit(q.x - 50, q.y - hh - 20, 100, hh + 30, () => { T.i = i; S.target = null; T.confirm(x); }); });
            } else if (m) {
                const cols = m.cols, bw = cols === 4 ? 150 : 300, bh = 34, x0 = 230, y0 = y + 12;
                const items = m.items;
                const perPage = cols === 4 ? 8 : 6;
                const page = Math.floor(m.idx / perPage);
                items.slice(page * perPage, page * perPage + perPage).forEach((it, k) => {
                    const gi = page * perPage + k, cx = k % cols, cy = Math.floor(k / cols);
                    UI.button(c, it.label, x0 + cx * (bw + 8), y0 + cy * (bh + 6), bw, bh, { sel: gi === m.idx, disabled: it.disabled, sub: it.sub, size: 14, fn: () => { m.idx = gi; if (it.disabled) { audio.sfx('erreur'); return; } audio.sfx('valide'); it.fn(); } });
                });
                if (items.length > perPage) UI.text(c, 'Page ' + (page + 1) + '/' + Math.ceil(items.length / perPage), x0 + cols * (bw + 8) - 8, y + 128, { size: 11, align: 'right', col: '#a89c78' });
                if (m.desc && items[m.idx]) UI.para(c, m.desc(items[m.idx]), x0, y + 132, 560, { size: 12, col: '#d8d0b4', lh: 14 });
                if (m.back) UI.button(c, 'Retour', VW - 120, y + 96, 100, 30, { size: 14, fn: () => popMenu() });
            }
        } else {
            UI.text(c, S.msgT > 0 ? S.msg : (u && S.phase !== 'ending' ? u.nom + ' agit…' : ''), VW / 2, y + 74, { size: 20, align: 'center' });
            if (B.auto) UI.button(c, 'Reprendre la main', VW - 210, y + 100, 190, 30, { size: 14, fn: () => { B.auto = false; audio.sfx('valide'); } });
            UI.text(c, 'Maintenez Entrée pour accélérer', 24, y + 128, { size: 11, col: '#8f8668' });
        }
    }
    S.draw = function (c) {
        const th = ZONES[o.zone || 0].th;
        c.save();
        if (S.shake > 0) c.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
        drawBackground(c, th, 400 + S.t * 3, 0, S.t, VW, VH);
        const p = PALETTES[th];
        c.fillStyle = p.soldk; c.fillRect(0, GROUND_Y + 8, VW, VH - GROUND_Y);
        c.fillStyle = p.top; c.fillRect(0, GROUND_Y + 4, VW, 8);
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, GROUND_Y + 12, VW, VH);
        // units: back first
        [1, 0].forEach(camp => { const arr = S.slots[camp]; for (let i = arr.length - 1; i >= 0; i--) drawUnit(c, arr[i]); });
        // capture flight
        if (S.fly) {
            const f = S.fly, to = posOf(f.tg), k = Math.min(1, f.t / 0.5);
            const x = f.from.x + (to.x - f.from.x) * k, y = f.from.y - 40 + (to.y - sizeOf(f.tg) / 2 - f.from.y + 40) * k - Math.sin(k * Math.PI) * 70;
            circ(c, x, y, 9, f.col); c.strokeStyle = '#5a3e08'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 9, 0, 6.3); c.stroke();
            if (f.t > 0.5) { const wob = Math.sin(f.t * 22) * 0.4; c.save(); c.translate(to.x, to.y - 16); c.rotate(wob); circ(c, 0, 0, 12, f.col); c.strokeStyle = '#5a3e08'; c.stroke(); c.restore(); }
        }
        // popups
        S.pops.forEach(pp => { c.globalAlpha = Math.min(1, pp.t * 2); UI.text(c, pp.s, pp.x, pp.y, { size: pp.size, bold: true, align: 'center', col: pp.col }); c.globalAlpha = 1; });
        c.restore();
        drawQueue(c);
        // message
        if (S.msgT > 0 && (S.phase === 'choose' || S.phase === 'chooseWait')) UI.text(c, S.msg, VW / 2, 80, { size: 17, align: 'center' });
        else if (S.msgT > 0) { UI.panel(c, VW / 2 - 230, 62, 460, 28); UI.text(c, S.msg, VW / 2, 82, { size: 15, align: 'center' }); }
        if (S.chainShow > 0) UI.text(c, 'Enchaînement ×' + S.chainN, 24, 80, { size: 18, bold: true, col: '#ffd85a' });
        if (S.banner) { c.globalAlpha = Math.min(1, S.banner.t * 2); UI.text(c, S.banner.s, VW / 2, 190, { size: 32, bold: true, align: 'center', col: '#f6e7a3' }); c.globalAlpha = 1; }
        drawPanel(c);
        if (S.phase === 'intro') {
            const k = Math.min(1, S.introT * 2);
            c.fillStyle = 'rgba(0,0,0,' + (0.55 * k) + ')'; c.fillRect(0, 150, VW, 90);
            UI.text(c, o.label || 'Un combat commence !', VW / 2, 205, { size: 34, bold: true, align: 'center', col: o.boss ? '#ffcf7a' : '#f6e7a3' });
        }
        UI.text(c, 'Tour ' + Math.max(1, B.round), VW - 14, 26, { size: 12, align: 'right', col: '#c9bf9a' });
    };
    S.enter = function () { audio.music('combat'); audio.sfx('alerte'); Inp.clear(); };
    S.leave = function () { };
    return S;
}

/* ---------- Result screen: experience, levels, evolutions, then back to the world ---------- */
function ResultScene(B, rep, o, res) {
    const S = { t: 0, step: 0, evos: [] };
    const won = B.over === 'win', fled = B.over === 'fuite';
    if (won) { audio.music('victoire'); audio.sfx('victoire'); } else if (!fled) { audio.sfx('defaite'); }
    const lines = [];
    if (rep && won) {
        lines.push(['Expérience gagnée : ' + rep.xp, '#f1d37a']);
        lines.push(['Deniers : +' + rep.deniers, '#f1d37a']);
        rep.up.forEach(r => lines.push([r.m ? specOf(r.m.sp).nom + (r.reserve ? ' (réserve)' : '') + ' passe au niveau ' + r.to + ' !' : '', '#9be08a']));
        if (rep.caught) lines.push([specOf(rep.caught.sp).nom + ' rejoint votre bestiaire !', '#9ad0ff']);
        rep.drops.forEach(d => lines.push(['Trouvé : ' + d, '#e8d8a0']));
    }
    S.close = function () {
        Game.pop(); Game.pop();
        // what the world does next goes below the evolutions, which are shown first
        if (o.done) o.done(res);
        const ready = G.mons.filter(m => evolutionPossible(m, null));
        ready.forEach(m => Game.push(EvolutionScene(m)));
    };
    S.update = function (dt) { S.t += dt; };
    S.act = function (a) { if ((a === 'ok' || a === 'back') && S.t > 0.5) { audio.sfx('valide'); S.close(); } };
    S.click = function () { if (S.t > 0.5) S.close(); };
    S.draw = function (c) {
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, VW, VH);
        const w = 560, h = 120 + lines.length * 28, x = (VW - w) / 2, y = (VH - h) / 2;
        UI.panel(c, x, y, w, h, { stroke: won ? '#f1d37a' : '#a05050' });
        UI.text(c, won ? 'Victoire !' : fled ? 'Vous avez fui' : 'Défaite…', VW / 2, y + 44, { size: 32, bold: true, align: 'center', col: won ? '#f6e7a3' : fled ? '#cfd8a0' : '#e8a0a0' });
        if (!won && !fled) UI.text(c, 'Vos compagnons s’effondrent. Vous vous réveillerez au dernier sanctuaire.', VW / 2, y + 76, { size: 14, align: 'center', col: '#d8c0c0' });
        lines.forEach((l, i) => UI.text(c, l[0], VW / 2, y + 84 + i * 28, { size: 17, align: 'center', col: l[1] }));
        UI.text(c, 'Entrée pour continuer', VW / 2, y + h - 14, { size: 12, align: 'center', col: '#a89c78' });
        UI.hit(0, 0, VW, VH, () => { if (S.t > 0.5) S.close(); });
    };
    S.transparent = true;
    return S;
}

/* An evolution: the monster changes shape, the player may agree or wait. */
function EvolutionScene(m) {
    const S = { t: 0, phase: 0, i: 0, from: m.sp, to: specOf(m.sp).evo.vers, transparent: false };
    S.enter = function () { audio.music('victoire'); };
    S.update = function (dt) {
        S.t += dt;
        if (S.phase === 1 && S.t > 2.4) { S.phase = 2; S.t = 0; }
    };
    S.go = function () {
        if (S.phase === 0) { S.phase = 1; S.t = 0; audio.sfx('evolution'); applyEvolutionOnce(); }
        else if (S.phase === 2) { Game.pop(); }
    };
    let done = false;
    function applyEvolutionOnce() { if (done) return; done = true; applyEvolution(m); G.seen[m.sp] = 2; G.stats.evolutions++; persist(); }
    S.act = function (a) {
        if (S.phase === 0) {
            if (a === 'left' || a === 'right' || a === 'up' || a === 'down') S.i = 1 - S.i;
            else if (a === 'ok') { if (S.i === 0) S.go(); else Game.pop(); }
            else if (a === 'back') Game.pop();
        } else if (S.phase === 2 && (a === 'ok' || a === 'back')) Game.pop();
    };
    S.click = function () { if (S.phase === 2) Game.pop(); };
    S.draw = function (c) {
        c.fillStyle = '#0c1018'; c.fillRect(0, 0, VW, VH);
        const g = c.createRadialGradient(VW / 2, 260, 20, VW / 2, 260, 320); g.addColorStop(0, 'rgba(255,240,170,' + (S.phase === 1 ? 0.5 : 0.18) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, VW, VH);
        const flash = S.phase === 1 ? Math.sin(S.t * 14) * 0.5 + 0.5 : 0;
        const showTo = S.phase === 2 || (S.phase === 1 && S.t > 1.3);
        drawMon(c, showTo ? S.to : S.from, VW / 2, 360, 150 + (S.phase === 1 ? Math.sin(S.t * 6) * 6 : 0), { t: S.t, flash: S.phase === 1 ? (S.t < 1.3 ? flash : Math.max(0, 1.3 - (S.t - 1.3)) * flash) : 0 });
        if (S.phase === 0) {
            UI.text(c, specOf(S.from).nom + ' réagit étrangement…', VW / 2, 80, { size: 26, bold: true, align: 'center' });
            UI.text(c, 'Laisser ' + specOf(S.from).nom + ' évoluer en ' + specOf(S.to).nom + ' ?', VW / 2, 116, { size: 18, align: 'center', col: '#e8e0c8' });
            UI.button(c, 'Évoluer', VW / 2 - 170, 430, 160, 40, { sel: S.i === 0, fn: () => { S.i = 0; S.go(); } });
            UI.button(c, 'Plus tard', VW / 2 + 10, 430, 160, 40, { sel: S.i === 1, fn: () => Game.pop() });
        } else if (S.phase === 1) UI.text(c, 'Évolution en cours…', VW / 2, 90, { size: 26, bold: true, align: 'center', col: '#f6e7a3' });
        else {
            UI.text(c, specOf(S.from).nom + ' devient ' + specOf(S.to).nom + ' !', VW / 2, 90, { size: 30, bold: true, align: 'center', col: '#f6e7a3' });
            UI.text(c, '3 points de technique supplémentaires.', VW / 2, 124, { size: 16, align: 'center', col: '#c9d8a0' });
            UI.text(c, 'Entrée pour continuer', VW / 2, 480, { size: 13, align: 'center', col: '#a89c78' });
            UI.hit(0, 0, VW, VH, () => Game.pop());
        }
    };
    return S;
}
