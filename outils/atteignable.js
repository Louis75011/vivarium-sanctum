"use strict";

/*
 * Reachability search (breadth-first) over the very same physics as the game (niveaux.js). Tools only, not shipped in the page.
 * Keys: 'x,y' = standing cell (feet on the top of the tile below), 'h:x,y' = hanging on a ring, 's:x,y' = swimming.
 * The search is conservative: it only tries a finite set of inputs, so it may miss exotic routes but never invents one.
 */
const BFS_DT = 1 / 60;
function cellOf(p) { return [Math.floor(p.x / TS), Math.floor((p.y + HH - 1) / TS)]; }

function supportedAt(Z, st) {
    const p = Object.assign(newBody(st.x, st.y), st);
    if (overlapsSolid(Z, p)) return false;
    const q = Object.assign({}, p); q.onGround = false;
    stepBody(Z, q, { dx: 0, dy: 0 }, {}, BFS_DT);
    return q.onGround && !q.dead;
}

function los(Z, x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 8);
    for (let i = 1; i < n; i++) if (Z.solidFull(Math.floor((x0 + (x1 - x0) * i / n) / TS), Math.floor((y0 + (y1 - y0) * i / n) / TS))) return false;
    return true;
}

function makeStand(Z) {
    const ok = (x, y) => {
        if (x < 0 || x >= Z.w || y < 0 || y >= Z.h - 1) return false;
        if (Z.solidFull(x, y)) return false;
        const t = Z.get(x, y);
        if (t === TILE.PIQUES || t === TILE.EAU) return false;
        const b = Z.get(x, y + 1);
        return b === TILE.SOL || b === TILE.PLAT || (b === TILE.OMBRE && Z.solidFull(x, y + 1));
    };
    const isEdge = (x, y) => !ok(x - 1, y) || !ok(x + 1, y);
    return { ok, isEdge };
}

/* Runs one input plan and records where the hero lands or swims. */
function simulate(Z, start, plan, ab, out) {
    const p = Object.assign(newBody(0, 0), start);
    p.drop = plan.drop ? 0.25 : 0;
    p.coyote = 0.05;
    let frames = 0, stable = 0, wasAir = false;
    const maxF = 150;
    while (frames < maxF) {
        let dx = plan.d1;
        if (plan.k1 !== undefined && frames >= plan.k1) dx = plan.d2;
        const jump = (plan.jump && frames === 0) || (plan.dj !== undefined && frames === plan.dj);
        const held = plan.hold === undefined ? true : frames < plan.hold;
        stepBody(Z, p, { dx, dy: plan.drop && frames < 2 ? 1 : 0, jump, held, grapple: false }, ab, BFS_DT);
        frames++;
        if (p.dead) return;
        if (!p.onGround) wasAir = true;
        if (p.swim) { out.swim.push(Math.floor(p.x / TS) + ',' + Math.floor(p.y / TS)); return; }
        if (p.onGround && wasAir) { if (++stable >= 2) { out.land.push(cellOf(p)); return; } } else stable = 0;
        if (plan.walk && !wasAir && frames > 40) return;
        if (p.y > (Z.h + 2) * TS) return;
    }
}

/* Leaving the water: swim up, press jump at the surface, steer in the air. */
function leapFromWater(Z, sx, sy, ab, out) {
    [-1, 0, 1].forEach(d => {
        [{ d1: d }, { d1: 0, k1: 22, d2: d }, { d1: 0, k1: 38, d2: d }, { d1: d, k1: 30, d2: 0 }].forEach(pl => {
            const q = newBody((sx + 0.5) * TS, (sy + 0.5) * TS);
            let frames = 0, wasAir = false, stable = 0;
            while (frames < 150) {
                const dx = pl.k1 !== undefined && frames >= pl.k1 ? pl.d2 : pl.d1;
                const inW = Z.water(Math.floor(q.x / TS), Math.floor(q.y / TS));
                stepBody(Z, q, { dx, dy: 0, jump: inW && frames < 80, held: true, grapple: false }, ab, BFS_DT);
                frames++;
                if (q.dead) break;
                if (!q.swim && !q.onGround) wasAir = true;
                if (q.onGround && wasAir) { if (++stable >= 2) { out.land.push(cellOf(q)); break; } } else stable = 0;
            }
        });
    });
}

function plansFor(ab, mode) {
    const plans = [];
    const ds = [-1, 0, 1];
    const djs = ab.saut2 ? [undefined, 14, 30] : [undefined];
    ds.forEach(d1 => {
        const sw = [{}];
        ds.forEach(d2 => { if (d2 !== d1) sw.push({ k1: 22, d2 }); });
        sw.forEach(s => djs.forEach(dj => plans.push(Object.assign({ d1, jump: mode === 'stand', dj }, s))));
        if (mode === 'stand') {
            plans.push({ d1, jump: false, walk: true });
            plans.push({ d1, jump: false, drop: true, walk: true });
        }
    });
    return plans;
}

function reachable(Z, startCell, ab, parents) {
    const saveCut = Z.cut.slice();
    if (ab.lumiere) for (let i = 0; i < Z.grid.length; i++) if (Z.grid[i] === TILE.OMBRE) Z.cut[i] = 1;
    const seen = new Set();
    const queue = [];
    let cur = null;
    const push = (k) => { if (!seen.has(k)) { seen.add(k); queue.push(k); if (parents) parents.set(k, cur); } };
    push(startCell[0] + ',' + startCell[1]);
    const stand = makeStand(Z);
    const plansStand = plansFor(ab, 'stand'), plansRing = plansFor(ab, 'ring');
    const plansWalk = plansStand.filter(pl => pl.walk);
    const ringPlace = (rx, ry) => ({ x: (rx + 0.5) * TS, y: (ry + 0.5) * TS });
    const ringsFrom = (px, py) => {
        if (!ab.grappin) return;
        Z.rings.forEach(r => {
            const o = ringPlace(r.x, r.y);
            if (Math.hypot(o.x - px, o.y - py) <= GRAPPLE_RANGE && los(Z, px, py, o.x, o.y)) push('h:' + r.x + ',' + r.y);
        });
    };
    let head = 0;
    while (head < queue.length) {
        const key = queue[head++]; cur = key;
        const out = { land: [], swim: [] };
        if (key.startsWith('h:')) {
            const [rx, ry] = key.slice(2).split(',').map(Number);
            const o = ringPlace(rx, ry);
            [-JUMP, 0].forEach(vy => plansRing.forEach(pl => simulate(Z, { x: o.x, y: o.y, vy, vx: 0, dj: false, onGround: false }, pl, ab, out)));
            ringsFrom(o.x, o.y);
        } else if (key.startsWith('s:')) {
            const [sx, sy] = key.slice(2).split(',').map(Number);
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
                const nx = sx + a, ny = sy + b;
                if (Z.water(nx, ny)) push('s:' + nx + ',' + ny);
            });
            if (!Z.water(sx, sy - 1)) leapFromWater(Z, sx, sy, ab, out);
        } else {
            const [cx, cy] = key.split(',').map(Number);
            const edge = stand.isEdge(cx, cy);
            const jumpHere = edge || cx % 3 === 0;
            const offs = edge ? [-20, 0, 20] : [0];
            offs.forEach(off => {
                const start = { x: (cx + 0.5) * TS + off, y: (cy + 1) * TS - HH, onGround: true, vy: 0 };
                if (!supportedAt(Z, start)) return;
                (jumpHere ? plansStand : plansWalk).forEach(pl => simulate(Z, start, pl, ab, out));
            });
            ringsFrom((cx + 0.5) * TS, (cy + 1) * TS - HH);
            [1, -1].forEach(a => { if (stand.ok(cx + a, cy)) push((cx + a) + ',' + cy); });
        }
        out.land.forEach(c => { if (stand.ok(c[0], c[1])) push(c[0] + ',' + c[1]); });
        out.swim.forEach(s => push('s:' + s));
    }
    Z.cut.set(saveCut);
    return seen;
}
