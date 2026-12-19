"use strict";

/* Procedural sound: ten music themes and the sound effects, all synthesised with the Web Audio API (no file). */

const SOUND_KEY = 'arcade_vivarium_sanctum_son';

const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], pent: [0, 2, 4, 7, 9], penm: [0, 3, 5, 7, 10], harm: [0, 2, 3, 5, 7, 8, 11]
};
/* bpm, root note (MIDI), scale, chord roots (degrees), lead wave, density of the melody (0..1), drums, seed */
const THEMES = {
    titre: { bpm: 78, root: 57, sc: 'dorian', prog: [0, 5, 3, 4], lead: 'triangle', dens: 0.45, drums: 0, seed: 11, pad: 'sine' },
    foret: { bpm: 104, root: 62, sc: 'major', prog: [0, 4, 5, 3], lead: 'triangle', dens: 0.6, drums: 1, seed: 23, pad: 'sine' },
    caverne: { bpm: 70, root: 52, sc: 'phrygian', prog: [0, 1, 0, 4], lead: 'sine', dens: 0.3, drums: 0, seed: 37, pad: 'sawtooth' },
    marais: { bpm: 82, root: 55, sc: 'dorian', prog: [0, 3, 0, 4], lead: 'square', dens: 0.4, drums: 0, seed: 41, pad: 'triangle' },
    cloitre: { bpm: 72, root: 50, sc: 'minor', prog: [0, 5, 2, 4], lead: 'sine', dens: 0.35, drums: 0, seed: 53, pad: 'square' },
    sommet: { bpm: 112, root: 60, sc: 'lydian', prog: [0, 1, 4, 5], lead: 'triangle', dens: 0.65, drums: 1, seed: 67, pad: 'sine' },
    combat: { bpm: 142, root: 57, sc: 'minor', prog: [0, 5, 3, 4], lead: 'square', dens: 0.7, drums: 2, seed: 71, pad: 'sawtooth' },
    boss: { bpm: 152, root: 53, sc: 'harm', prog: [0, 1, 0, 4], lead: 'sawtooth', dens: 0.75, drums: 2, seed: 83, pad: 'sawtooth' },
    victoire: { bpm: 126, root: 60, sc: 'major', prog: [0, 3, 4, 0], lead: 'triangle', dens: 0.8, drums: 0, seed: 97, pad: 'sine', once: true },
    gardienne: { bpm: 136, root: 59, sc: 'lydian', prog: [0, 4, 1, 5], lead: 'sawtooth', dens: 0.7, drums: 2, seed: 101, pad: 'triangle' }
};

const audio = (() => {
    let ctx = null, master = null, musicBus = null, sfxBus = null;
    let muted = false, musicVol = 0.8, sfxVol = 0.8;
    let timer = null, theme = null, name = null, step = 0, nextT = 0, pat = null;
    let noiseBuf = null;
    try { muted = localStorage.getItem(SOUND_KEY) === 'off'; } catch (e) { /* ignore */ }

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            ctx = new AC();
            master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
            musicBus = ctx.createGain(); musicBus.gain.value = 0.32 * musicVol; musicBus.connect(master);
            sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6 * sfxVol; sfxBus.connect(master);
            const len = ctx.sampleRate * 0.5;
            noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return true;
    }
    const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

    function tone(f, t, dur, type, vol, bus, slideTo, attack) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
        const a = attack === undefined ? 0.008 : attack;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.02, dur));
        o.connect(g); g.connect(bus || sfxBus);
        o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(t, dur, vol, freq, bus, q) {
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noiseBuf; s.loop = true;
        f.type = 'bandpass'; f.frequency.value = freq || 2000; f.Q.value = q || 0.8;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(bus || sfxBus);
        s.start(t); s.stop(t + dur + 0.05);
    }

    /* ---------- Sound effects ---------- */
    const SFX = {
        curseur: (t) => tone(660, t, 0.05, 'square', 0.12),
        valide: (t) => { tone(523, t, 0.08, 'square', 0.14); tone(784, t + 0.07, 0.12, 'square', 0.14); },
        retour: (t) => tone(392, t, 0.1, 'square', 0.12, null, 262),
        erreur: (t) => { tone(160, t, 0.16, 'sawtooth', 0.16); tone(120, t + 0.08, 0.16, 'sawtooth', 0.16); },
        texte: (t) => tone(880 + Math.random() * 200, t, 0.03, 'square', 0.05),
        saut: (t) => tone(300, t, 0.16, 'square', 0.1, null, 640),
        saut2: (t) => { tone(480, t, 0.18, 'triangle', 0.14, null, 960); noise(t, 0.12, 0.05, 5000); },
        atterrit: (t) => noise(t, 0.07, 0.07, 400),
        eau: (t) => { noise(t, 0.3, 0.1, 900, null, 0.4); tone(300, t, 0.2, 'sine', 0.06, null, 120); },
        pointes: (t) => { noise(t, 0.2, 0.14, 3000); tone(200, t, 0.2, 'sawtooth', 0.1, null, 80); },
        grappin: (t) => { tone(220, t, 0.12, 'sawtooth', 0.1, null, 900); noise(t, 0.1, 0.05, 4000); },
        lumiere: (t) => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.4, 'sine', 0.13)); },
        coffre: (t) => { tone(262, t, 0.1, 'square', 0.13); tone(330, t + 0.09, 0.1, 'square', 0.13); tone(392, t + 0.18, 0.1, 'square', 0.13); tone(523, t + 0.27, 0.32, 'square', 0.15); },
        porte: (t) => { noise(t, 0.35, 0.09, 300); tone(110, t, 0.35, 'sawtooth', 0.08, null, 70); },
        sanct: (t) => { [392, 494, 587, 784].forEach((f, i) => tone(f, t + i * 0.1, 0.9, 'sine', 0.12, null, null, 0.04)); },
        alerte: (t) => { tone(740, t, 0.07, 'square', 0.12); tone(988, t + 0.08, 0.1, 'square', 0.12); },
        lancer: (t) => tone(500, t, 0.14, 'triangle', 0.1, null, 250),
        hit: (t) => { noise(t, 0.12, 0.2, 1400); tone(150, t, 0.12, 'square', 0.14, null, 70); },
        crit: (t) => { noise(t, 0.18, 0.26, 1800); tone(110, t, 0.2, 'sawtooth', 0.18, null, 55); tone(880, t, 0.1, 'square', 0.1, null, 1760); },
        faible: (t) => { SFX.hit(t); tone(988, t + 0.05, 0.12, 'triangle', 0.12); },
        resiste: (t) => { noise(t, 0.1, 0.09, 700); tone(130, t, 0.12, 'triangle', 0.08); },
        heal: (t) => { [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.07, 0.25, 'sine', 0.12)); },
        statut: (t) => { tone(330, t, 0.2, 'sawtooth', 0.08, null, 220); tone(247, t + 0.1, 0.2, 'sawtooth', 0.07, null, 165); },
        combo: (t) => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.045, 0.16, 'square', 0.1)); },
        ko: (t) => { tone(330, t, 0.45, 'sawtooth', 0.12, null, 70); noise(t, 0.3, 0.08, 500); },
        capture: (t) => { for (let i = 0; i < 3; i++) tone(260 - i * 20, t + i * 0.28, 0.1, 'square', 0.12); },
        caught: (t) => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.3, 'triangle', 0.14)); },
        escaped: (t) => { tone(500, t, 0.25, 'sawtooth', 0.1, null, 150); },
        niveau: (t) => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.18, 'square', 0.12)); tone(1047, t + 0.4, 0.5, 'triangle', 0.12); },
        evolution: (t) => { for (let i = 0; i < 12; i++) tone(262 * Math.pow(2, i / 6), t + i * 0.1, 0.22, 'triangle', 0.1); tone(1047, t + 1.3, 0.8, 'sine', 0.16); },
        achat: (t) => { tone(1318, t, 0.06, 'square', 0.1); tone(1568, t + 0.06, 0.12, 'square', 0.1); },
        victoire: (t) => { [523, 523, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.2, 'square', 0.13)); },
        defaite: (t) => { [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.22, 0.4, 'triangle', 0.14)); },
        tour: (t) => { tone(740, t, 0.06, 'triangle', 0.09); },
        permute: (t) => { tone(440, t, 0.08, 'triangle', 0.1, null, 660); tone(660, t + 0.08, 0.08, 'triangle', 0.1, null, 440); }
    };

    /* ---------- Music: a deterministic pattern per theme, scheduled a little ahead ---------- */
    function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
    function buildPattern(th) {
        const r = rng(th.seed), sc = SCALES[th.sc], len = sc.length;
        const deg = (d) => sc[((d % len) + len) % len] + 12 * Math.floor(d / len);
        const bars = [];
        for (let b = 0; b < 8; b++) {
            const chord = th.prog[b % 4];
            const lead = [];
            for (let s = 0; s < 16; s++) {
                const strong = s % 4 === 0;
                if (r() < (strong ? th.dens + 0.2 : th.dens * 0.55)) lead.push(chord + Math.floor(r() * 7) - 1 + (r() < 0.2 ? len : 0));
                else lead.push(null);
            }
            bars.push({ chord, lead });
        }
        return { bars, deg };
    }
    function scheduleStep() {
        const th = theme, bpm = th.bpm, stepDur = 60 / bpm / 4;
        const bar = Math.floor(step / 16) % 8, s = step % 16;
        const pb = pat.bars[bar], t = nextT, deg = pat.deg;
        const root = th.root;
        // bass on the beat
        if (s % 4 === 0) tone(hz(root - 12 + deg(pb.chord)), t, stepDur * 3.6, th.drums === 2 ? 'sawtooth' : 'triangle', th.drums === 2 ? 0.2 : 0.26, musicBus);
        if (th.drums === 2 && s % 4 === 2) tone(hz(root - 12 + deg(pb.chord)), t, stepDur * 1.5, 'sawtooth', 0.16, musicBus);
        // pad: a chord held for the bar
        if (s === 0) [0, 2, 4].forEach(k => tone(hz(root + deg(pb.chord + k)), t, stepDur * 15.5, th.pad, 0.07, musicBus, null, 0.3));
        // lead
        const n = pb.lead[s];
        if (n !== null) tone(hz(root + 12 + deg(n)), t, stepDur * (th.dens > 0.6 ? 1.6 : 2.4), th.lead, th.lead === 'sawtooth' ? 0.1 : 0.14, musicBus);
        // arpeggio for the calm themes
        if (th.drums === 0 && s % 2 === 0) tone(hz(root + 12 + deg(pb.chord + [0, 2, 4, 2][(s / 2) % 4])), t, stepDur * 2, 'sine', 0.06, musicBus);
        // drums
        if (th.drums >= 1) {
            if (s % 4 === 0) tone(120, t, 0.12, 'sine', 0.3, musicBus, 45);
            if (th.drums === 2 ? (s % 4 === 2) : (s === 8)) noise(t, 0.08, 0.12, 1800, musicBus);
            if (s % 2 === 1) noise(t, 0.03, 0.05, 7000, musicBus, 2);
        }
        nextT += stepDur;
        step++;
        if (th.once && step >= 32) { stop(true); }
    }
    function pump() {
        if (!ctx || !theme) return;
        while (nextT < ctx.currentTime + 0.25) { scheduleStep(); if (!theme) break; }
    }
    function stop(natural) {
        if (timer) { clearInterval(timer); timer = null; }
        if (!natural) name = null;
        theme = null;
    }
    function music(id) {
        if (id === name && timer) return;
        name = id;
        if (!ensure()) return;
        if (timer) { clearInterval(timer); timer = null; }
        theme = THEMES[id];
        if (!theme) { name = null; return; }
        pat = buildPattern(theme);
        step = 0; nextT = ctx.currentTime + 0.08;
        timer = setInterval(pump, 80);
    }
    function sfx(id) {
        if (muted || !ensure() || !SFX[id]) return;
        try { SFX[id](ctx.currentTime + 0.005); } catch (e) { /* audio error: ignore */ }
    }
    function apply() {
        if (!ctx) return;
        master.gain.value = muted ? 0 : 0.55;
        musicBus.gain.value = 0.32 * musicVol;
        sfxBus.gain.value = 0.6 * sfxVol;
    }
    return {
        get muted() { return muted; },
        get current() { return name; },
        set musicVol(v) { musicVol = v; apply(); },
        set sfxVol(v) { sfxVol = v; apply(); },
        setMuted(m) { muted = !!m; try { localStorage.setItem(SOUND_KEY, muted ? 'off' : 'on'); } catch (e) { /* ignore */ } apply(); },
        unlock: ensure, music, sfx, stop: () => stop(false),
        shutdown() { stop(false); if (ctx) { try { ctx.suspend(); } catch (e) { /* ignore */ } } }
    };
})();
