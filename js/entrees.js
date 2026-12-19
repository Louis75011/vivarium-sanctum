"use strict";

/*
 * Input: keyboard, gamepad and pointer (mouse or touch) turned into the same abstract actions.
 * left right up down jump ok act back menu grapple light tabL tabR x y
 * World: jump / act / grapple / light are read as held or pressed. Menus: up, down, left, right, ok, back, tabL, tabR (with repeat).
 */
const KEYMAP = {
    ArrowLeft: ['left'], KeyA: ['left'], KeyQ: ['left'], ArrowRight: ['right'], KeyD: ['right'],
    ArrowUp: ['up', 'jump'], KeyW: ['up', 'jump'], KeyZ: ['up', 'jump'], ArrowDown: ['down'], KeyS: ['down'],
    Space: ['ok', 'jump'], Enter: ['ok', 'act'], NumpadEnter: ['ok', 'act'], KeyE: ['act', 'ok'],
    Escape: ['back'], Backspace: ['back'], KeyX: ['back'],
    Tab: ['menu'], KeyM: ['menu'], KeyI: ['menu'],
    KeyG: ['grapple'], KeyR: ['light'], BracketLeft: ['tabL'], BracketRight: ['tabR'], PageUp: ['tabL'], PageDown: ['tabR']
};
const PADMAP = { 0: ['jump', 'ok'], 1: ['grapple', 'back'], 2: ['act', 'ok'], 3: ['light', 'y'], 4: ['tabL'], 5: ['tabR'], 8: ['menu'], 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'] };
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'ok', 'act', 'back', 'menu', 'grapple', 'light', 'tabL', 'tabR', 'y'];

const Inp = (() => {
    const keys = new Set();                // codes held
    const taps = new Set();                // codes pressed since the last frame (a very short tap still counts)
    let cur = {}, prev = {}, rep = {}, queue = [], clicks = [], wheel = 0;
    let padOn = false, padUsed = 0, padFrame = {};
    const hover = { x: -1, y: -1, active: false };
    let blocked = false;                   // pause menu or intro on top

    window.addEventListener('keydown', (e) => {
        if (e.repeat) { if (KEYMAP[e.code]) e.preventDefault(); return; }
        if (typeof SalleIntro !== 'undefined' && SalleIntro.active()) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (KEYMAP[e.code]) { keys.add(e.code); taps.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault(); padUsed = 0; }
        audio.unlock();
    });
    window.addEventListener('keyup', (e) => { keys.delete(e.code); });
    window.addEventListener('blur', () => { keys.clear(); });
    function toLogical(canvas, e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
    }
    function bind(canvas) {
        canvas.addEventListener('pointerdown', (e) => {
            audio.unlock();
            const p = toLogical(canvas, e);
            hover.x = p.x; hover.y = p.y; hover.active = true;
            clicks.push(p);
            e.preventDefault();
        });
        canvas.addEventListener('pointermove', (e) => { const p = toLogical(canvas, e); hover.x = p.x; hover.y = p.y; hover.active = e.pointerType !== 'touch'; });
        canvas.addEventListener('pointerleave', () => { hover.active = false; });
        canvas.addEventListener('wheel', (e) => { wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    function readPad() {
        const out = {};
        let pads = [];
        try { pads = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(p => p && p.connected); } catch (e) { pads = []; }
        padOn = pads.length > 0;
        if (!padOn) return out;
        const p = pads[0];
        Object.keys(PADMAP).forEach(b => { const btn = p.buttons[b]; if (btn && (btn.pressed || btn.value > 0.6)) PADMAP[b].forEach(a => { out[a] = true; }); });
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        if (ax < -0.5) out.left = true; if (ax > 0.5) out.right = true;
        if (ay < -0.55) { out.up = true; } if (ay > 0.55) out.down = true;
        if (p.buttons[6] && p.buttons[6].pressed) out.light = true;
        if (p.buttons[7] && p.buttons[7].pressed) out.grapple = true;
        if (Object.keys(out).length) padUsed = 1;
        return out;
    }

    /* Called once per frame before the scenes. */
    function update(dt) {
        prev = cur; cur = {};
        keys.forEach(code => { (KEYMAP[code] || []).forEach(a => { cur[a] = true; }); });
        taps.forEach(code => { (KEYMAP[code] || []).forEach(a => { cur[a] = true; }); }); taps.clear();
        const pd = readPad();
        Object.keys(pd).forEach(a => { cur[a] = true; });
        padFrame = pd;
        queue = [];
        ACTIONS.forEach(a => {
            const was = prev[a], is = cur[a];
            if (is && !was) { queue.push(a); rep[a] = 0.38; }
            else if (is && was && (a === 'up' || a === 'down' || a === 'left' || a === 'right' || a === 'tabL' || a === 'tabR')) { rep[a] -= dt; if (rep[a] <= 0) { queue.push(a); rep[a] = 0.09; } }
        });
    }
    return {
        bind, update,
        held: (a) => !!cur[a] && !blocked,
        pressed: (a) => !blocked && queue.includes(a) && (a !== 'jump' && a !== 'act' || !prev[a]),
        justPressed: (a) => !blocked && !!cur[a] && !prev[a],
        releasedJump: () => !blocked && !cur.jump && !!prev.jump,
        takeClicks() { const c = clicks; clicks = []; return blocked ? [] : c; },
        takeWheel() { const w = wheel; wheel = 0; return w; },
        hover,
        get padOn() { return padOn; },
        get padActive() { return padOn && padUsed === 1; },
        block(b) { blocked = b; if (b) { cur = {}; prev = {}; queue = []; clicks = []; keys.clear(); taps.clear(); } },
        clear() { cur = {}; prev = {}; queue = []; clicks = []; keys.clear(); taps.clear(); },
        setHoverOff() { hover.active = false; }
    };
})();
