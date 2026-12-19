"use strict";

/*
 * Rules of the game, without any DOM: monsters, levels, skill trees, evolutions and the turn-based battle.
 * Loaded by the page and by the Node checks (outils/).
 */

function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Monster data helpers ---------- */
function specOf(id) { return MONSTERS[id] || GARDIENS[id]; }

function statBase(b, key, lvl) {
    if (key === 'pv') return Math.floor(b * 2 + 20 + lvl * (b / 10 + 3));
    return Math.floor(b * 0.6 + 6 + lvl * (b / 30 + 0.8));
}
function xpNeeded(lvl) { return Math.floor(20 + 12 * lvl + 1.5 * lvl * lvl); }

let UID = 1;
function newMonster(sp, lvl, opt) {
    opt = opt || {};
    const m = { uid: opt.uid || ('m' + (UID++) + '_' + Math.floor(Math.random() * 1e6).toString(36)), sp, lvl: lvl, xp: 0, lien: opt.lien || 0, nodes: [], pts: 0, relic: null, hp: null };
    if (opt.auto) autoNodes(m);
    else m.pts = 1 + (lvl - 1) + 3 * ((specOf(sp).stade || 1) - 1);
    return m;
}

/* ---------- Skill tree ---------- */
const TREE_CACHE = {};
function techFor(ref, el, sig) {
    if (ref === 'sig') return sig;
    if (/^e[1-5]$/.test(ref)) return el + '_' + ref.slice(1);
    return ref;
}
function treeOf(spId) {
    const sp = specOf(spId);
    const key = sp.role + '|' + sp.el + '|' + (sp.sig || '');
    if (TREE_CACHE[key]) return TREE_CACHE[key];
    const tpl = TREE_TEMPLATES[sp.role] || TREE_TEMPLATES.equilibre;
    const tree = tpl.map((br, b) => ({
        nom: br[0],
        nodes: br[1].map((code, n) => {
            const [kind, ref] = code.split(':');
            const node = { id: b + '.' + n, b, n, tier: n + 1, cost: TIER_COST[n], kind, ref };
            if (kind === 'T') {
                node.tech = techFor(ref, sp.el, sp.sig);
                const t = TECHS[node.tech];
                node.nom = t.nom; node.desc = t.desc + ' (' + t.pa + ' PA)';
            } else if (kind === 'S') {
                node.nom = '+7 % ' + STAT_NOMS[ref]; node.desc = 'Augmente durablement ' + STAT_NOMS[ref].toLowerCase() + '.';
            } else {
                node.nom = PASSIFS[ref].nom; node.desc = PASSIFS[ref].desc;
            }
            return node;
        })
    }));
    TREE_CACHE[key] = tree;
    return tree;
}
function nodeNeed(spId, n) {
    const mx = specOf(spId).maxStade || 1;
    if (n <= 2) return 1;
    if (n === 3) return Math.min(2, mx);
    return mx;
}
function findNode(spId, id) {
    const [b, n] = id.split('.').map(Number);
    const br = treeOf(spId)[b];
    return br ? br.nodes[n] : null;
}
/* Returns '' when the node can be bought, else the reason. */
function nodeBlock(m, node) {
    if (m.nodes.includes(node.id)) return 'Déjà appris';
    if (node.n > 0 && !m.nodes.includes(node.b + '.' + (node.n - 1))) return 'Apprenez d’abord la case précédente';
    const need = nodeNeed(m.sp, node.n);
    if ((specOf(m.sp).stade || 1) < need) return need === 2 ? 'Demande une première évolution' : 'Demande l’évolution finale';
    if (m.pts < node.cost) return 'Il faut ' + node.cost + ' point' + (node.cost > 1 ? 's' : '') + ' de technique';
    return '';
}
function buyNode(m, node) {
    if (nodeBlock(m, node)) return false;
    m.pts -= node.cost;
    m.nodes.push(node.id);
    return true;
}
/* Wild monsters: spend the points tier by tier across the branches. */
function autoNodes(m) {
    m.nodes = [];
    let pts = m.lvl + 3 * ((specOf(m.sp).stade || 1) - 1);
    const tree = treeOf(m.sp);
    for (let n = 0; n < 6; n++) {
        for (let b = 0; b < 3; b++) {
            const node = tree[b].nodes[n];
            if (!node || pts < node.cost) continue;
            if (nodeNeed(m.sp, n) > (specOf(m.sp).stade || 1)) continue;
            if (n > 0 && !m.nodes.includes(b + '.' + (n - 1))) continue;
            m.nodes.push(node.id); pts -= node.cost;
        }
    }
    m.pts = Math.max(0, pts);
}
function monsterTechs(m) {
    const sp = specOf(m.sp);
    const out = ['charge', sp.el + '_1'];
    treeOf(m.sp).forEach(br => br.nodes.forEach(nd => { if (nd.kind === 'T' && m.nodes.includes(nd.id) && !out.includes(nd.tech)) out.push(nd.tech); }));
    return out;
}
function monsterPassives(m) {
    const out = {};
    treeOf(m.sp).forEach(br => br.nodes.forEach(nd => { if (nd.kind === 'P' && m.nodes.includes(nd.id)) out[nd.ref] = true; }));
    return out;
}

/* ---------- Stats ---------- */
function computeStats(m, mult) {
    const sp = specOf(m.sp);
    const out = {};
    const bonus = { pv: 0, atq: 0, def: 0, mag: 0, vit: 0 };
    treeOf(m.sp).forEach(br => br.nodes.forEach(nd => { if (nd.kind === 'S' && m.nodes.includes(nd.id)) bonus[nd.ref] += 0.07; }));
    const rel = m.relic ? RELIQUES[m.relic] : null;
    if (rel && rel.stat) bonus[rel.stat[0]] += rel.stat[1];
    STAT_IDS.forEach(s => {
        out[s] = Math.floor(statBase(sp.base[s], s, m.lvl) * (1 + bonus[s]) * (mult || 1));
    });
    return out;
}

/* ---------- Experience, levels, evolutions ---------- */
function addXp(m, amount) {
    const res = { levels: 0, from: m.lvl };
    if (m.lvl >= LEVEL_CAP) return res;
    m.xp += amount;
    while (m.lvl < LEVEL_CAP && m.xp >= xpNeeded(m.lvl)) {
        m.xp -= xpNeeded(m.lvl);
        const before = computeStats(m).pv;
        m.lvl++; m.pts++; res.levels++;
        if (m.hp !== null) m.hp += computeStats(m).pv - before;
    }
    if (m.lvl >= LEVEL_CAP) m.xp = 0;
    return res;
}
/* Returns the evolution that can happen now ({vers, type, ...}) or null. Items are not consumed here. */
function evolutionPossible(m, inv) {
    const ev = specOf(m.sp).evo;
    if (!ev) return null;
    if (ev.type === 'niveau') return m.lvl >= ev.n ? ev : null;
    if (ev.type === 'lien') return (m.lien >= ev.n && m.lvl >= 6 + 6 * specOf(m.sp).stade) ? ev : null;
    if (ev.type === 'objet') return inv && inv[ev.item] > 0 ? ev : null;
    return null;
}
function evolutionText(ev) {
    if (!ev) return '';
    if (ev.type === 'niveau') return 'Évolue au niveau ' + ev.n;
    if (ev.type === 'lien') return 'Évolue quand le lien atteint ' + ev.n + ' (et un bon niveau)';
    return 'Évolue avec : ' + OBJETS[ev.item].nom;
}
function applyEvolution(m) {
    const ev = specOf(m.sp).evo;
    if (!ev) return false;
    const before = computeStats(m).pv;
    m.sp = ev.vers;
    m.pts += 3;
    if (m.hp !== null) m.hp = Math.min(computeStats(m).pv, m.hp + Math.max(0, computeStats(m).pv - before));
    return true;
}

/* ---------- Battle ---------- */
const PA_BASE_DELAI = 30, PA_DELAI_PAR_PA = 20;

function makeUnit(mon, camp, pos, opt) {
    opt = opt || {};
    const sp = specOf(mon.sp);
    const isBoss = !!sp.boss;
    const st = isBoss ? bossStats(sp, mon.lvl, opt.statMult) : computeStats(mon, opt.statMult);
    const techs = isBoss ? sp.techs.slice() : monsterTechs(mon);
    const u = {
        id: camp + '_' + pos + '_' + mon.sp, mon, camp, pos, sp: mon.sp, nom: sp.nom, el: sp.el, boss: isBoss, final: !!sp.final, lvl: mon.lvl,
        st, hpMax: st.pv, hp: 0, pa: 0, leftover: 0, t: 0, s: {}, sh: 0, shMax: 0, alive: true, techs,
        relic: mon.relic ? RELIQUES[mon.relic] : null, pass: isBoss ? {} : monsterPassives(mon), survived: false, enraged: false, wild: !!opt.wild
    };
    u.hp = (mon.hp === null || mon.hp === undefined) ? u.hpMax : Math.min(u.hpMax, mon.hp);
    if (u.hp <= 0) u.alive = false;
    return u;
}
function bossStats(sp, lvl, mult) {
    const out = {};
    const k = (mult || 1);
    STAT_IDS.forEach(s => { out[s] = Math.floor(statBase(sp.base[s], s, lvl) * k); });
    return out;
}

function createBattle(o) {
    const rng = o.rng || Math.random;
    const B = {
        rng, camps: [[], []], wild: !!o.wild, boss: !!o.boss, zone: o.zone || 0, inv: o.inv || {}, diff: o.diff || 'normal', auto: false,
        time: 0, current: null, over: null, round: 0, chain: { camp: -1, n: 0, last: null }, events: [], log: [], captured: null,
        rewards: { xp: 0, deniers: 0, drops: [] }, fled: false
    };
    const dm = DIFFICULTES[B.diff] || DIFFICULTES.normal;
    o.player.forEach((m, i) => { if (m) B.camps[0].push(makeUnit(m, 0, i)); });
    o.foes.forEach((m, i) => { B.camps[1].push(makeUnit(m, 1, i, { statMult: dm.stat, wild: B.wild })); });
    B.units = B.camps[0].concat(B.camps[1]);
    B.units.forEach(u => { u.t = (30 + rng() * 14) / speedFactor(u); });
    return B;
}
function eff(u, stat) {
    let v = u.st[stat];
    Object.keys(u.s).forEach(id => { const d = STATUTS[id]; if (d && d[stat]) v *= d[stat]; });
    if (stat === 'vit') {
        if (u.pass && u.pass.vif) v *= 1.1;
        if (u.s.enracine) v *= STATUTS.enracine.vit;
    }
    return v;
}
function speedFactor(u) { return Math.max(0.3, eff(u, 'vit') / 60); }
const living = (B, camp) => B.camps[camp].filter(u => u.alive);
function foesOf(B, u) { return B.camps[1 - u.camp]; }
function frontOf(B, camp) { return B.camps[camp].find(u => u.alive) || null; }

/* The next actors, with a fixed delay of two PA each: for the queue bar. */
function previewQueue(B, n) {
    const sim = B.units.filter(u => u.alive).map(u => ({ u, t: u.t }));
    const out = [];
    for (let i = 0; i < n; i++) {
        sim.sort((a, b) => a.t - b.t);
        const e = sim[0];
        out.push(e.u);
        e.t += (PA_BASE_DELAI + PA_DELAI_PAR_PA * 2) / speedFactor(e.u);
    }
    return out;
}

function ev(B, e) { B.events.push(e); return e; }
function say(B, s) { B.log.push(s); if (B.log.length > 60) B.log.shift(); ev(B, { k: 'text', s }); }

/* Picks who acts next and starts the turn. Returns the unit (or null when the battle is over). */
function nextTurn(B) {
    if (B.over) return null;
    const alive = B.units.filter(u => u.alive);
    alive.sort((a, b) => a.t - b.t || a.camp - b.camp);
    const u = alive[0];
    B.time = u.t;
    B.current = u;
    if (B.chain.camp !== u.camp) B.chain = { camp: u.camp, n: 0, last: null };
    u.pa = Math.min(PA_MAX, PA_PAR_TOUR + Math.min(1, u.leftover));
    u.spent = 0;
    B.round++;
    ev(B, { k: 'turn', u });
    // start-of-turn effects
    if (u.pass.regen) healUnit(B, u, u.hpMax * 0.04, true);
    if (u.relic && u.relic.soinTour) healUnit(B, u, u.hpMax * u.relic.soinTour, true);
    Object.keys(u.s).forEach(id => {
        const d = STATUTS[id];
        if (d.dot) { hurt(B, u, Math.max(1, Math.floor(u.hpMax * d.dot)), null, { dot: id }); }
        if (d.hot) healUnit(B, u, u.hpMax * d.hot, true);
    });
    if (B.over) return null;
    if (!u.alive) return finishTurn(B, u, true);
    // boss second wind at half health
    if (u.boss && !u.enraged && u.hp < u.hpMax * 0.5) {
        u.enraged = true;
        addStatus(B, u, 'fureur', 3, u);
        say(B, u.nom + ' rugit de colère !');
        ev(B, { k: 'enrage', u });
    }
    if (u.s.etourdi || u.s.sommeil) {
        say(B, u.nom + (u.s.sommeil ? ' dort profondément.' : ' est étourdi.'));
        u.pa = 0;
        return finishTurn(B, u, true);
    }
    return u;
}

function finishTurn(B, u, forced) {
    if (B.over) return null;
    u.leftover = u.pa;
    const spent = Math.max(1, u.spent || 0);
    Object.keys(u.s).forEach(id => {
        const st = u.s[id];
        if (id === 'bouclier') { st.tr--; if (st.tr <= 0) { delete u.s[id]; u.sh = 0; } return; }
        st.tr--;
        if (st.tr <= 0) delete u.s[id];
    });
    u.t = B.time + (PA_BASE_DELAI + PA_DELAI_PAR_PA * spent) / speedFactor(u);
    ev(B, { k: 'end', u });
    B.current = null;
    return null;
}

function checkEnd(B) {
    if (!living(B, 1).length || (B.boss && B.camps[1].some(u => u.boss && !u.alive))) { B.over = 'win'; endRewards(B); }
    else if (!living(B, 0).length) { B.over = 'lose'; }
    return B.over;
}

function hurt(B, u, dmg, src, info) {
    info = info || {};
    if (!u.alive) return 0;
    dmg = Math.max(1, Math.floor(dmg));
    let absorbed = 0;
    if (u.sh > 0) { absorbed = Math.min(u.sh, dmg); u.sh -= absorbed; dmg -= absorbed; if (u.sh <= 0) delete u.s.bouclier; }
    let real = Math.min(u.hp, dmg);
    if (dmg >= u.hp && u.relic && u.relic.survie && !u.survived && u.hp > 1) { real = u.hp - 1; u.survived = true; say(B, u.nom + ' tient bon grâce à sa Croix de fer !'); }
    u.hp -= real;
    if (u.s.sommeil && real > 0 && !info.dot) delete u.s.sommeil;
    ev(B, { k: 'hit', tg: u, dmg: real, absorbed, hp: u.hp, crit: info.crit, mult: info.mult, dot: info.dot, src });
    if (u.hp <= 0) {
        u.alive = false; u.hp = 0; u.s = {}; u.sh = 0;
        ev(B, { k: 'ko', tg: u });
        say(B, u.nom + ' est vaincu.');
        checkEnd(B);
    }
    return real;
}
function healUnit(B, u, n, quiet) {
    if (!u.alive) return 0;
    const real = Math.min(u.hpMax - u.hp, Math.floor(n));
    if (real <= 0) return 0;
    u.hp += real;
    ev(B, { k: 'heal', tg: u, n: real, hp: u.hp, quiet });
    return real;
}
function addStatus(B, u, id, tr, src, val) {
    if (!u.alive) return false;
    const d = STATUTS[id];
    if (d.neg) {
        if (u.relic && u.relic.immun) return false;
        if (u.boss && (id === 'etourdi' || id === 'sommeil') && B.rng() < 0.6) return false;
        if (u.boss && id === 'sommeil') return false;
    }
    if (id === 'bouclier') {
        u.sh = Math.floor(u.hpMax * (val || 0.2)); u.shMax = u.sh;
    }
    u.s[id] = { tr: tr || d.tr };
    ev(B, { k: 'status', tg: u, st: id });
    return true;
}
function purge(B, u) {
    Object.keys(u.s).forEach(id => { if (STATUTS[id].neg) delete u.s[id]; });
}

/* Which targets a technique can pick. */
function targetsFor(B, u, tech) {
    const foes = living(B, 1 - u.camp), mine = B.camps[u.camp].filter(x => x.alive);
    switch (tech.cb) {
        case 'e': if (tech.pt === 'c') { const f = frontOf(B, 1 - u.camp); return f ? [f] : []; } return foes;
        case 'E': return foes.slice(0, 1);
        case 'a': return mine;
        case 'A': return mine.slice(0, 1);
        case 's': return [u];
    }
    return [];
}
function affected(B, u, tech, tg) {
    if (tech.cb === 'E') return living(B, 1 - u.camp);
    if (tech.cb === 'A') return living(B, u.camp);
    return [tg];
}

function previewDamage(B, u, tech, tg) {
    if (!tech.pw) return 0;
    const att = tech.cat === 'm' ? eff(u, 'mag') : eff(u, 'atq');
    const def = tech.cat === 'm' ? (eff(tg, 'def') + eff(tg, 'mag')) / 2 : eff(tg, 'def');
    let d = tech.pw * 0.9 * att / Math.max(1, def);
    d *= elemMult(tech.el, tg.el);
    if (tech.el === u.el && tech.el !== 'neutre') d *= (u.pass.stab ? 1.4 : 1.2);
    if (u.relic && u.relic.boost === tech.el) d *= 1.18;
    if (tg.s.marque) d *= STATUTS.marque.recu;
    return d;
}

/* Executes a technique: returns true when done. */
function useTech(B, u, techId, tg) {
    const tech = TECHS[techId];
    if (!tech || B.over || u.pa < tech.pa) return false;
    u.pa -= tech.pa; u.spent = (u.spent || 0) + tech.pa;
    ev(B, { k: 'tech', u, tech, tg });
    say(B, u.nom + ' : ' + tech.nom + '.');
    const list = affected(B, u, tech, tg);
    let landed = false;
    list.forEach(t => {
        if (!t.alive && !(tech.cb === 'a' && tech.relève)) return;
        if (tech.pw > 0) {
            if (u.s.aveugle && B.rng() < STATUTS.aveugle.miss) { ev(B, { k: 'miss', tg: t }); say(B, u.nom + ' manque sa cible.'); return; }
            landed = true;
            let d = previewDamage(B, u, tech, t);
            // elemental reactions
            let combo = null;
            COMBOS.forEach(c => { if (!combo && c.el === tech.el && t.s[c.st]) combo = c; });
            if (combo) {
                d *= combo.mult; delete t.s[combo.st];
                ev(B, { k: 'combo', nom: combo.nom, tg: t });
                say(B, 'Combo : ' + combo.nom + ' !');
            }
            // team chain
            if (B.chain.camp === u.camp && B.chain.last && B.chain.last !== u.id) B.chain.n++;
            else B.chain.n = 1;
            B.chain.last = u.id; B.chain.camp = u.camp;
            if (B.chain.n > 1) { d *= 1 + 0.1 * Math.min(B.chain.n - 1, 3); ev(B, { k: 'chain', n: B.chain.n, u }); }
            const crit = B.rng() < (0.06 + (u.pass.crit ? 0.1 : 0));
            if (crit) d *= 1.5;
            if (t.pass && t.pass.resEl) {
                const weakTo = ELEM_IDS.find(e => ELEMENTS[e].bat === t.el);
                if (weakTo === tech.el) d *= 0.78;
            }
            d *= 0.92 + B.rng() * 0.16;
            const m = elemMult(tech.el, t.el);
            const real = hurt(B, t, d, u, { crit, mult: m });
            if (u.alive && (tech.drain || (u.relic && u.relic.drain))) healUnit(B, u, real * ((tech.drain || 0) + (u.relic && u.relic.drain ? u.relic.drain : 0)), false);
            if (combo && combo.donne && t.alive) addStatus(B, t, combo.donne, combo.trD, u);
        }
        if (tech.soin) { if (t.alive) healUnit(B, t, t.hpMax * tech.soin * (0.85 + Math.min(0.5, eff(u, 'mag') / 300))); }
        if (tech.purge && t.alive) purge(B, t);
        (tech.fx || []).forEach(f => {
            const target = f.soi ? u : t;
            if (!target.alive) return;
            if (B.rng() < f.ch) addStatus(B, target, f.st, f.tr, u, f.val);
        });
    });
    if (B.over) return true;
    return true;
}

function useItem(B, u, itemId, tg) {
    const it = OBJETS[itemId];
    if (!it || !B.inv[itemId] || B.over) return false;
    if (u.pa < 1) return false;
    if (it.soin && !tg.alive) return false;
    if (it.relève && tg.alive) return false;
    if (!it.soin && !it.purge && !it.relève && !it.lien) return false;
    B.inv[itemId]--;
    u.pa -= 1; u.spent = (u.spent || 0) + 1;
    ev(B, { k: 'item', u, it, tg });
    say(B, u.nom + ' utilise ' + it.nom + '.');
    if (it.relève) { tg.alive = true; tg.hp = Math.max(1, Math.floor(tg.hpMax * it.relève)); ev(B, { k: 'heal', tg, n: tg.hp, hp: tg.hp }); }
    else {
        if (it.soin) healUnit(B, tg, it.soin);
        if (it.purge) purge(B, tg);
        if (it.lien && tg.mon) tg.mon.lien = Math.min(100, (tg.mon.lien || 0) + it.lien);
    }
    return true;
}

function captureChance(B, tg, item) {
    const sp = specOf(tg.sp);
    const base = [0.55, 0.42, 0.3, 0.2][sp.rar || 0];
    const hpf = tg.hp / tg.hpMax;
    let c = base * (1 - 0.75 * hpf) * (1 + 0.25 * (1 - hpf)) * 1.0;
    if (tg.s.sommeil || tg.s.etourdi) c *= 1.4;
    c *= item.capture * (DIFFICULTES[B.diff] || DIFFICULTES.normal).capture;
    if (item.capture >= 99) return 1;
    return clamp(c, 0.02, 0.97);
}
function useCapture(B, u, itemId, tg) {
    const it = OBJETS[itemId];
    if (!it || !it.capture || !B.wild || B.boss || !B.inv[itemId] || u.pa < 2 || !tg.alive) return false;
    B.inv[itemId]--;
    u.pa -= 2; u.spent = (u.spent || 0) + 2;
    const chance = captureChance(B, tg, it);
    ev(B, { k: 'capture', u, it, tg, chance });
    say(B, u.nom + ' lance ' + it.nom + ' !');
    if (B.rng() < chance) {
        B.captured = tg;
        tg.alive = false; tg.hp = 0; tg.caught = true;
        ev(B, { k: 'caught', tg });
        say(B, tg.nom + ' est capturé !');
        checkEnd(B);
        if (B.over === 'win') B.over = 'win';
    } else {
        ev(B, { k: 'escaped', tg });
        say(B, tg.nom + ' s’est libéré !');
    }
    return true;
}
function trySwap(B, u, other) {
    if (u.pa < 1 || u === other || other.camp !== u.camp) return false;
    u.pa -= 1; u.spent = (u.spent || 0) + 1;
    const arr = B.camps[u.camp];
    const i = arr.indexOf(u), j = arr.indexOf(other);
    arr[i] = other; arr[j] = u;
    ev(B, { k: 'swap', u, other });
    say(B, u.nom + ' échange sa place avec ' + other.nom + '.');
    return true;
}
function tryFlee(B, u) {
    if (B.boss || !B.wild) { say(B, 'Impossible de fuir ce combat.'); return false; }
    if (u.pa < 3) return false;
    u.pa -= 3; u.spent = (u.spent || 0) + 3;
    const mine = living(B, 0), theirs = living(B, 1);
    const avg = l => l.reduce((a, x) => a + eff(x, 'vit'), 0) / Math.max(1, l.length);
    const c = clamp(0.55 + 0.25 * (avg(mine) - avg(theirs)) / Math.max(1, avg(theirs)), 0.3, 0.95);
    if (B.rng() < c) { B.over = 'fuite'; B.fled = true; say(B, 'Vous prenez la fuite !'); ev(B, { k: 'flee' }); }
    else say(B, 'La fuite échoue !');
    return B.over === 'fuite';
}

/* ---------- Rewards ---------- */
function endRewards(B) {
    const dm = DIFFICULTES[B.diff] || DIFFICULTES.normal;
    let xp = 0, den = 0;
    B.camps[1].forEach(f => {
        const sp = specOf(f.sp);
        xp += Math.floor((12 + f.lvl * 9) * (1 + 0.15 * ((sp.stade || 1) - 1)) * (sp.boss ? 2.2 : (RARETES[sp.rar || 0].mult)));
        den += Math.floor((4 + f.lvl * 2.2) * (sp.boss ? 4 : 1) * dm.deniers);
    });
    B.rewards.xp = xp; B.rewards.deniers = den;
}

/* ---------- AI (foes, and our team in auto mode) ---------- */
function aiScoreAction(B, u, tech, tg, diffRand) {
    const foes = living(B, 1 - u.camp), mine = living(B, u.camp);
    let v = 0;
    const list = affected(B, u, tech, tg);
    if (tech.pw > 0) {
        list.forEach(t => {
            let d = previewDamage(B, u, tech, t);
            COMBOS.forEach(c => { if (c.el === tech.el && t.s[c.st]) d *= c.mult; });
            v += Math.min(d, t.hp) * 1.0 + (d >= t.hp ? 40 : 0);
            (tech.fx || []).forEach(f => { if (!f.soi && !t.s[f.st] && STATUTS[f.st].neg) v += 22 * f.ch; });
        });
        if (tech.drain) v += 8;
    } else {
        if (tech.soin) {
            list.forEach(t => { const miss = t.hpMax - t.hp; v += Math.min(miss, t.hpMax * tech.soin) * 1.1; });
            if (tech.cb === 'A') v += 0;
        }
        if (tech.purge) list.forEach(t => { if (Object.keys(t.s).some(k => STATUTS[k].neg)) v += 25; });
        (tech.fx || []).forEach(f => {
            const st = STATUTS[f.st];
            list.forEach(t => {
                const who = f.soi ? u : t;
                if (!who.alive) return;
                if (who.s[f.st]) return;
                if (st.neg) {
                    const foeCount = living(B, 1 - u.camp).length;
                    v += (t.boss ? 14 : 24) * f.ch + (f.st === 'sommeil' || f.st === 'etourdi' ? 12 : 0);
                    if (t.hp < t.hpMax * 0.25) v *= 0.4;
                } else {
                    v += 26 * (f.soi ? 1 : 1) + (f.st === 'bouclier' ? 8 : 0);
                }
            });
        });
        if (tech.fx && tech.fx.length && tech.cb === 'A') v *= 1.0;
    }
    return v / Math.pow(tech.pa, 0.6);
}
function aiPlan(B, u, rand) {
    const rng = rand || B.rng;
    const diff = B.camps[u.camp] === B.camps[1] ? B.diff : 'normal';
    const noise = diff === 'facile' ? 0.35 : diff === 'normal' ? 0.15 : 0.04;
    let best = null, bestV = -1;
    u.techs.forEach(id => {
        const tech = TECHS[id];
        if (!tech || tech.pa > u.pa) return;
        targetsFor(B, u, tech).forEach(tg => {
            let v = aiScoreAction(B, u, tech, tg);
            // kill the weakest, avoid overkill spread
            if (tech.pw > 0 && tech.cb === 'e') v *= 1 + (1 - tg.hp / tg.hpMax) * 0.35;
            v *= 1 + (rng() - 0.5) * 2 * noise;
            if (u.camp === 0 && tech.pa > 1 && u.pa === 1) v = 0;
            if (v > bestV) { bestV = v; best = { id, tg }; }
        });
    });
    return bestV > 4 ? best : null;
}
/* Plays a whole AI turn. */
function aiTurn(B, u, rand) {
    let guard = 8;
    while (u.alive && !B.over && u.pa > 0 && guard-- > 0) {
        const plan = aiPlan(B, u, rand);
        if (!plan) break;
        useTech(B, u, plan.id, plan.tg);
    }
}

/* Plays a complete battle with the AI on both sides. Used by the simulations. */
function autoBattle(B, maxRounds) {
    let guard = maxRounds || 400;
    while (!B.over && guard-- > 0) {
        const u = nextTurn(B);
        if (B.over) break;
        if (u) { aiTurn(B, u); if (!B.over) finishTurn(B, u); }
    }
    return B.over;
}

/* After a battle: hp back to the monsters, XP and bond. Returns a report for the screen. */
function applyBattleResult(B, G) {
    const rep = { xp: B.rewards.xp, deniers: B.rewards.deniers, up: [], evo: [], drops: [] };
    B.camps[0].forEach(u => { u.mon.hp = u.alive ? u.hp : 0; });
    if (B.over === 'win') {
        const shareTeam = B.camps[0].map(u => u.mon);
        const maxFoeLvl = Math.max(...B.camps[1].map(f => f.lvl));
        shareTeam.forEach(m => {
            const alive = m.hp > 0;
            let amount = rep.xp;
            amount *= clamp(1 + 0.12 * (maxFoeLvl - m.lvl), 0.4, 2);
            if (!alive) amount *= 0.5;
            if (m.relic && RELIQUES[m.relic].xp) amount *= RELIQUES[m.relic].xp;
            const r = addXp(m, Math.floor(amount));
            m.lien = Math.min(100, (m.lien || 0) + (alive ? 3 : 1));
            if (r.levels) rep.up.push({ m, from: r.from, to: m.lvl });
        });
        (G.box || (typeof reserveMons === 'function' ? reserveMons() : [])).forEach(m => { const r = addXp(m, Math.floor(rep.xp * 0.3)); if (r.levels) rep.up.push({ m, from: r.from, to: m.lvl, reserve: true }); });
        G.deniers += rep.deniers;
    }
    return rep;
}
