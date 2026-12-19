"use strict";

/*
 * Platform physics, level container and reachability search (breadth-first, with the very same physics as the game).
 * No DOM: loaded by the page and by the Node checks.
 */

const TS = 32;                    // tile size in pixels
const GRAV = 2200, MAXFALL = 900;
const RUN = 230;
const JUMP = 700, JUMP2 = 640;
const SWIM_V = 150, SWIM_UP = 190, WATER_LEAP = 640;
const HW = 11, HH = 15;           // half extents of the hero
const GRAPPLE_RANGE = 9 * TS, PULL_SPEED = 640;
const COYOTE = 0.09;

const TILE = { VIDE: 0, SOL: 1, PLAT: 2, EAU: 3, PIQUES: 4, OMBRE: 5, ANNEAU: 6, DECOR: 7, PORTE: 8 };

class Zone {
    constructor(id, w, h) {
        this.id = id; this.w = w; this.h = h;
        this.grid = new Uint8Array(w * h);
        this.cut = new Uint8Array(w * h);       // dissolved shadow walls
        this.ents = [];
        this.rings = [];
        this.th = 'foret';
        this.notes = [];                         // reachability goals: { name, x, y, req }
    }
    get(x, y) { return (x < 0 || x >= this.w || y < 0 || y >= this.h) ? -1 : this.grid[y * this.w + x]; }
    set(x, y, t) { if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.grid[y * this.w + x] = t; }
    box(x, y, w, h, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, t); }
    solidFull(x, y) {
        if (x < 0 || x >= this.w) return true;
        if (y < 0) return true;
        if (y >= this.h) return false;
        const t = this.grid[y * this.w + x];
        if (t === TILE.SOL) return true;
        if (t === TILE.OMBRE) return !this.cut[y * this.w + x];
        return false;
    }
    water(x, y) { return this.get(x, y) === TILE.EAU; }
    spikes(x, y) { return this.get(x, y) === TILE.PIQUES; }
    // builder helpers (tile coordinates)
    ground(x0, x1, y) { this.box(x0, y, x1 - x0 + 1, this.h - y, TILE.SOL); }
    plat(x, y, w) { for (let i = 0; i < w; i++) if (this.get(x + i, y) === TILE.VIDE) this.set(x + i, y, TILE.PLAT); }
    lake(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, TILE.EAU); }
    ring(x, y) { this.set(x, y, TILE.ANNEAU); this.rings.push({ x, y }); }
    piques(x, y, w) { for (let i = 0; i < w; i++) this.set(x + i, y, TILE.PIQUES); }
    ombre(x, y, w, h) { this.box(x, y, w, h, TILE.OMBRE); }
    ent(e) { this.ents.push(e); return e; }
    goal(name, x, y, req) { this.notes.push({ name, x, y, req: req || [] }); }
}

/* ---------- Physics ---------- */
function newBody(x, y) {
    return { x, y, vx: 0, vy: 0, onGround: false, coyote: 0, dj: false, face: 1, swim: false, hang: null, pull: null, drop: 0, dead: null, landed: false, air: 0, leap: false, jumpHeld: false };
}
function overlapsSolid(Z, p) {
    const x0 = Math.floor((p.x - HW) / TS), x1 = Math.floor((p.x + HW - 0.001) / TS);
    const y0 = Math.floor((p.y - HH) / TS), y1 = Math.floor((p.y + HH - 0.001) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (Z.solidFull(tx, ty)) return true;
    return false;
}
function moveX(Z, p, dx) {
    if (!dx) return;
    p.x += dx;
    const x0 = Math.floor((p.x - HW) / TS), x1 = Math.floor((p.x + HW - 0.001) / TS);
    const y0 = Math.floor((p.y - HH) / TS), y1 = Math.floor((p.y + HH - 0.001) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!Z.solidFull(tx, ty)) continue;
        if (dx > 0) p.x = Math.min(p.x, tx * TS - HW);
        else p.x = Math.max(p.x, (tx + 1) * TS + HW);
        p.vx = 0;
    }
}
function moveY(Z, p, dy) {
    const prevBottom = p.y + HH;
    p.y += dy;
    const x0 = Math.floor((p.x - HW) / TS), x1 = Math.floor((p.x + HW - 0.001) / TS);
    // resting exactly on a tile edge must still count as touching it (no flicker of onGround)
    const y0 = Math.floor((p.y - HH) / TS), y1 = Math.floor((p.y + HH - (dy > 0 ? -0.01 : 0.001)) / TS);
    let landed = false;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (Z.solidFull(tx, ty)) {
            if (dy > 0) { p.y = Math.min(p.y, ty * TS - HH); landed = true; }
            else if (dy < 0) { p.y = Math.max(p.y, (ty + 1) * TS + HH); }
            p.vy = 0;
        } else if (dy > 0 && Z.get(tx, ty) === TILE.PLAT && !p.drop && prevBottom <= ty * TS + 1.5 && p.y + HH + 0.01 > ty * TS) {
            p.y = Math.min(p.y, ty * TS - HH); p.vy = 0; landed = true;
        }
    }
    if (dy > 0) { if (landed) { if (!p.onGround) p.landed = true; p.onGround = true; } else p.onGround = false; }
    else if (dy < 0) p.onGround = false;
}
function bodyTouches(Z, p, type) {
    const x0 = Math.floor((p.x - HW + 2) / TS), x1 = Math.floor((p.x + HW - 2) / TS);
    const y0 = Math.floor((p.y - HH + 2) / TS), y1 = Math.floor((p.y + HH - 1) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (Z.get(tx, ty) === type) return true;
    return false;
}
function ringInReach(Z, p, from) {
    let best = null, bd = 1e9;
    Z.rings.forEach(r => {
        const rx = (r.x + 0.5) * TS, ry = (r.y + 0.5) * TS;
        const d = Math.hypot(rx - p.x, ry - p.y);
        if (d > GRAPPLE_RANGE || d < 12 || d >= bd) return;
        // line of sight over the tiles
        const n = Math.ceil(d / 8);
        for (let i = 1; i < n; i++) {
            const tx = Math.floor((p.x + (rx - p.x) * i / n) / TS), ty = Math.floor((p.y + (ry - p.y) * i / n) / TS);
            if (Z.solidFull(tx, ty)) return;
        }
        best = { x: rx, y: ry, tx: r.x, ty: r.y }; bd = d;
    });
    return best;
}

/*
 * One step of the hero. inp: { dx: -1|0|1, dy: -1|0|1, jump: pressed this frame, held: jump held, grapple: pressed }.
 * ab: abilities { saut2, nage, grappin, lumiere }.
 */
function stepBody(Z, p, inp, ab, dt) {
    p.landed = false;
    if (p.dead) return;
    if (inp.dx) p.face = inp.dx;
    if (p.drop > 0) p.drop -= dt;
    const cx = Math.floor(p.x / TS), cy = Math.floor(p.y / TS);
    // ---- hanging on a ring or being pulled ----
    if (p.pull) {
        const dx = p.pull.x - p.x, dy = p.pull.y - p.y, d = Math.hypot(dx, dy);
        if (d <= PULL_SPEED * dt + 2) { p.x = p.pull.x; p.y = p.pull.y; p.hang = p.pull; p.pull = null; p.vx = p.vy = 0; p.dj = false; }
        else { p.x += dx / d * PULL_SPEED * dt; p.y += dy / d * PULL_SPEED * dt; }
        if (overlapsSolid(Z, p)) { p.pull = null; p.vy = 0; }
        if (p.pull || p.hang) { if (inp.jump && p.pull) { p.pull = null; p.vy = -JUMP * 0.8; p.dj = false; } if (!p.hang) return; }
    }
    if (p.hang) {
        if (inp.jump) { p.hang = null; p.vy = -JUMP; p.vx = 0; p.dj = false; p.onGround = false; p.jumpHeld = true; }
        else if (inp.dy > 0) { p.hang = null; p.vy = 0; p.dj = false; }
        else if (inp.grapple && ab.grappin) {
            const r = ringInReach(Z, p); if (r && (Math.abs(r.x - p.hang.x) > 4 || Math.abs(r.y - p.hang.y) > 4)) { p.pull = r; p.hang = null; }
        }
        if (p.hang) return;
    }
    // ---- grapple throw ----
    if (inp.grapple && ab.grappin && !p.pull) {
        const r = ringInReach(Z, p);
        if (r) { p.pull = r; p.vx = p.vy = 0; return; }
    }
    // ---- water ----
    const inWater = Z.water(Math.floor(p.x / TS), Math.floor(p.y / TS));
    if (inWater && !ab.nage) { p.dead = 'noyade'; return; }
    if (inWater) {
        p.swim = true; p.onGround = false;
        p.vx = inp.dx * SWIM_V;
        const surface = !Z.water(Math.floor(p.x / TS), Math.floor((p.y - HH - 6) / TS));
        if (inp.jump && surface) { p.vy = -WATER_LEAP; p.leap = true; p.dj = false; }
        else if (inp.dy < 0 || inp.held) p.vy = Math.max(-SWIM_UP, p.vy - 900 * dt);
        else if (inp.dy > 0) p.vy = SWIM_V;
        else p.vy = Math.min(60, p.vy + 500 * dt);
        moveX(Z, p, p.vx * dt); moveY(Z, p, p.vy * dt);
        if (bodyTouches(Z, p, TILE.PIQUES)) p.dead = 'pointes';
        return;
    }
    p.swim = false;
    // ---- ground and air ----
    p.vx = inp.dx * RUN;
    if (p.onGround) { p.coyote = COYOTE; p.dj = false; p.air = 0; } else { p.coyote -= dt; p.air += dt; }
    if (inp.jump) {
        if (p.coyote > 0) { p.vy = -JUMP; p.onGround = false; p.coyote = 0; p.jumpHeld = true; if (inp.dy > 0 && Z.get(cx, Math.floor((p.y + HH + 2) / TS)) === TILE.PLAT) { p.drop = 0.25; p.vy = 120; } }
        else if (ab.saut2 && !p.dj) { p.vy = -JUMP2; p.dj = true; p.jumpHeld = true; }
    } else if (inp.dy > 0 && p.onGround && Z.get(cx, Math.floor((p.y + HH + 2) / TS)) === TILE.PLAT && Z.get(Math.floor((p.x - HW + 1) / TS), Math.floor((p.y + HH + 2) / TS)) !== TILE.SOL) {
        p.drop = 0.25; p.onGround = false; p.vy = 60;
    }
    if (!inp.held && p.vy < -260 && p.jumpHeld) { p.vy = -260; p.jumpHeld = false; }
    if (p.vy >= 0) p.jumpHeld = false;
    p.vy = Math.min(MAXFALL, p.vy + GRAV * dt);
    p.leap = p.leap && p.vy < 0;
    moveX(Z, p, p.vx * dt);
    moveY(Z, p, p.vy * dt);
    if (bodyTouches(Z, p, TILE.PIQUES)) p.dead = 'pointes';
    if (p.y > (Z.h + 3) * TS) p.dead = 'chute';
}
