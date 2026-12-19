"use strict";

/* The profile: one save slot in localStorage (the Pause menu adds a save code that carries it to another device). */

const SAVE_KEY = 'arcade_vivarium_sanctum_save';
let G = null;

function defaultState() {
    return {
        v: 1, started: false, name: 'Novice', play: 0, intro: false, fin: false,
        mons: [], team: [], inv: { potion: 3, cage: 5, baume: 1, friandise: 1 }, relics: {}, deniers: 100,
        comps: { saut2: false, nage: false, grappin: false, lumiere: false },
        zone: 'lucus', spawn: 'depart', px: null, py: null, last: { zone: 'lucus', x: 9, y: 29 },
        opened: {}, dead: {}, champs: {}, sanct: {}, seen: {}, cut: {}, flags: {}, final: false,
        stats: { battles: 0, captures: 0, evolutions: 0, victories: 0, falls: 0 }
    };
}

function loadGame() {
    G = defaultState();
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const d = JSON.parse(raw);
        if (!d || typeof d !== 'object') return false;
        const base = defaultState();
        Object.keys(base).forEach(k => {
            if (d[k] === undefined) return;
            if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) G[k] = Object.assign({}, base[k], d[k]);
            else G[k] = d[k];
        });
        G.mons = (G.mons || []).filter(m => m && specOf(m.sp));
        G.team = (G.team || []).filter(uid => G.mons.some(m => m.uid === uid)).slice(0, 3);
        if (!G.team.length && G.mons.length) G.team = G.mons.slice(0, 3).map(m => m.uid);
        return G.started;
    } catch (e) { return false; }
}

function persist() {
    if (!G || !G.started) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { /* private mode */ }
}

function resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    G = defaultState();
}

/* ---------- Helpers on the profile ---------- */
const monByUid = (uid) => G.mons.find(m => m.uid === uid) || null;
const teamMons = () => G.team.map(monByUid).filter(Boolean);
const reserveMons = () => G.mons.filter(m => !G.team.includes(m.uid));
const invCount = (id) => G.inv[id] || 0;
function giveItem(id, n) { G.inv[id] = (G.inv[id] || 0) + (n || 1); }
function giveMonster(sp, lvl, opt) {
    const m = newMonster(sp, lvl, opt);
    m.hp = computeStats(m).pv;
    G.mons.push(m);
    if (G.team.length < 3) G.team.push(m.uid);
    G.seen[sp] = 2;
    return m;
}
function markSeen(sp) { if (!G.seen[sp]) G.seen[sp] = 1; }
const caughtCount = () => Object.keys(G.seen).filter(k => G.seen[k] === 2 && MONSTERS[k]).length;
const seenCount = () => Object.keys(G.seen).filter(k => MONSTERS[k]).length;
function healAll() {
    G.mons.forEach(m => { m.hp = computeStats(m).pv; });
}
function teamAlive() { return teamMons().some(m => m.hp === null || m.hp > 0); }
function hpOf(m) { return m.hp === null || m.hp === undefined ? computeStats(m).pv : m.hp; }
function abilitiesOf() { return G.comps; }
function nbComps() { return COMP_IDS.filter(c => G.comps[c]).length; }
function formatTime(s) { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ' h ' : '') + String(m).padStart(h ? 2 : 1, '0') + ' min'; }
