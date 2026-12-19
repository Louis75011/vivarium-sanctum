"use strict";

/* All the art, drawn by code: monsters, hero, characters, tiles, backgrounds. No image file. */

const ell = (c, x, y, rx, ry, col, rot) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, 6.2832); c.fill(); };
const circ = (c, x, y, r, col) => ell(c, x, y, r, r, col);
const star = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); };
const poly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const line = (c, x1, y1, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w || 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const eye = (c, x, y, r) => { circ(c, x, y, r, '#fff'); circ(c, x + r * 0.25, y, r * 0.55, '#16120e'); };
const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
};
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };

/* ---------- Monsters: each function draws at the origin (feet), facing right, about 40 units tall for the first stage ---------- */
const ART = {
    glandin(c, s, col, dk, t) {
        const spines = 5 + s * 2;
        for (let i = 0; i < spines; i++) { const a = -2.7 + i * (2.4 / (spines - 1)); poly(c, [Math.cos(a) * 9, -14 + Math.sin(a) * 8, Math.cos(a) * 22 * (s > 2 ? 1.2 : 1), -14 + Math.sin(a) * 19, Math.cos(a + 0.28) * 9, -14 + Math.sin(a + 0.28) * 8], i % 2 ? col : dk); }
        ell(c, 0, -13, 15, 11, '#c9a06a'); ell(c, 4, -9, 10, 6, '#e7cfa0');
        circ(c, 14, -11, 5, '#c9a06a'); circ(c, 19, -10, 2, '#2a1c14'); eye(c, 11, -15, 2.4);
        ell(c, 5, -25, 9, 5, '#6b4a2a'); rect(c, 4, -30, 3, 5, '#4d3420');
        if (s >= 2) { circ(c, -6, -26, 4, '#d44'); circ(c, -6, -26, 1.2, '#fff'); }
        if (s >= 3) { line(c, 0, -30, -6, -40, dk, 3); line(c, -6, -40, -12, -43, dk, 2); line(c, 6, -30, 14, -41, dk, 3); circ(c, 14, -42, 3, col); circ(c, -12, -43, 3, col); }
        rect(c, -6, -3, 4, 3, '#7d5a38'); rect(c, 6, -3, 4, 3, '#7d5a38');
    },
    fongelet(c, s, col, dk, t) {
        const cap = s === 3 ? '#d4382c' : s === 2 ? '#c9703a' : col;
        rrect(c, -6, -22, 12, 22, 5, '#f0e8d4'); ell(c, 0, -2, 8, 3, '#d8cdb0');
        eye(c, -2, -13, 2.4); eye(c, 4, -13, 2.4); line(c, -1, -8, 3, -8, '#7a5a3a', 1.5);
        ell(c, 0, -24, 12 + s * 3, 8 + s * 2, cap);
        c.fillStyle = '#fff'; [[-6, -26], [4, -29], [8, -24], [-1, -22]].forEach(([x, y], i) => { if (i < s + 1) { c.beginPath(); c.arc(x * (1 + s * 0.2), y - s, 2.2, 0, 6.3); c.fill(); } });
        if (s >= 2) { line(c, -6, -10, -12, -14 + Math.sin(t * 3) * 2, '#f0e8d4', 3); line(c, 6, -10, 12, -14 + Math.sin(t * 3 + 1) * 2, '#f0e8d4', 3); }
        if (s >= 3) { for (let i = 0; i < 4; i++) circ(c, -16 + i * 10, -38 + Math.sin(t * 2 + i) * 3, 1.6, 'rgba(255,255,255,.7)'); }
    },
    faonet(c, s, col, dk, t) {
        ell(c, -2, -16, 14, 8, '#c58a52'); [[-12, 0], [-6, 0], [6, 0], [12, 0]].forEach(([x]) => rect(c, x - 1.5, -10, 3, 10, '#a56c3c'));
        poly(c, [10, -20, 20, -34, 24, -28, 14, -14], '#c58a52'); ell(c, 22, -33, 6, 5, '#c58a52'); circ(c, 27, -33, 2, '#2a1c14'); eye(c, 21, -35, 2);
        poly(c, [17, -37, 14, -44, 20, -39], '#a56c3c');
        [[-8, -17], [0, -20], [-3, -13], [6, -16]].forEach(([x, y]) => circ(c, x, y, 1.8, '#f4e6c8'));
        ell(c, -16, -18, 3, 2, '#f4e6c8');
        if (s >= 2) { line(c, 20, -38, 18, -52, '#6b4a2a', 2); line(c, 24, -38, 28, -52, '#6b4a2a', 2); [[18, -52], [28, -52], [19, -46], [27, -46]].forEach(([x, y]) => circ(c, x, y, 3, col)); circ(c, 8, -3, 3, '#f06a9a'); circ(c, -10, -3, 3, '#ffe36a'); }
    },
    braisillon(c, s, col, dk, t) {
        const tails = s === 3 ? 3 : s === 2 ? 2 : 1;
        for (let i = 0; i < tails; i++) { const a = (i - (tails - 1) / 2) * 0.5; ell(c, -18 - i * 3, -22 + a * 10, 14, 6, '#e8742e', -0.6 + a); circ(c, -29 - i * 3, -30 + a * 14, 4 + Math.sin(t * 8 + i) * 1.2, '#ffd23a'); }
        ell(c, -2, -14, 14, 8, '#e8742e'); [[-8], [-3], [6], [11]].forEach(([x]) => rect(c, x - 1.5, -8, 3, 8, '#7a3412'));
        poly(c, [8, -16, 18, -28, 22, -20, 14, -10], '#e8742e'); ell(c, 21, -26, 7, 5.5, '#e8742e'); ell(c, 28, -24, 4, 2.6, '#f6d6a4'); circ(c, 31, -24, 1.6, '#16120e');
        poly(c, [16, -30, 15, -41, 21, -32], '#e8742e'); poly(c, [22, -30, 25, -40, 27, -30], '#e8742e'); eye(c, 22, -27, 2);
        ell(c, 0, -10, 8, 4, '#f6d6a4');
        if (s >= 3) { for (let i = 0; i < 5; i++) poly(c, [10 + i * 2, -22, 14 + i * 3, -34 - Math.sin(t * 6 + i) * 3, 15 + i * 2, -22], '#ffb43a'); }
    },
    cendrelet(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.3;
        ell(c, 0, -14 * k, 13 * k, 12 * k, s === 3 ? '#d4452a' : '#e0703a'); ell(c, 2, -10 * k, 8 * k, 7 * k, '#f6c27a');
        eye(c, 7 * k, -19 * k, 2.4); poly(c, [12 * k, -16 * k, 19 * k, -14 * k, 12 * k, -12 * k], '#f2b23a');
        const w = s === 1 ? 6 : s === 2 ? 11 : 20;
        poly(c, [-4, -16 * k, -4 - w, -16 * k - w * 0.9 + Math.sin(t * 6) * 3, -8, -8 * k], '#b8341e');
        if (s === 3) poly(c, [-6, -18 * k, -4 - 28, -34 + Math.sin(t * 6 + 1) * 3, -14, -4], '#d4452a');
        for (let i = 0; i < 3; i++) poly(c, [-2 + i * 3, -26 * k, 1 + i * 4, -34 * k - Math.sin(t * 7 + i) * 3, 3 + i * 3, -26 * k], '#ffd23a');
        rect(c, -4, -3, 2, 4, '#7a3412'); rect(c, 3, -3, 2, 4, '#7a3412');
    },
    scarabrase(c, s, col, dk, t) {
        ell(c, 0, -14, 17 + s * 2, 12 + s * 2, '#5a2c1a'); ell(c, 0, -16, 15 + s * 2, 10 + s * 2, '#a24a22');
        line(c, 0, -26 - s * 2, 0, -5, '#2a120a', 1.5);
        for (let i = 0; i < 3; i++) { const lx = -8 + i * 8; line(c, lx, -4, lx - 4, 1, '#2a120a', 2.5); }
        circ(c, 17 + s * 2, -14, 7, '#5a2c1a'); eye(c, 20 + s * 2, -16, 2); poly(c, [20 + s * 2, -20, 28 + s * 2, -30 - s * 2, 24 + s * 2, -18], '#2a120a');
        c.fillStyle = '#ffb43a'; for (let i = 0; i < s + 2; i++) { c.beginPath(); c.arc(-10 + i * 6, -18 - (i % 2) * 4, 1.6 + Math.sin(t * 4 + i) * 0.4, 0, 6.3); c.fill(); }
        if (s >= 2) { poly(c, [-12, -26, -8, -38, -4, -26], '#ff7a22'); poly(c, [2, -28, 7, -42, 11, -28], '#ff7a22'); }
    },
    gouttelin(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.22;
        ell(c, -2, -13 * k, 17 * k, 9 * k, '#4aa8e8'); ell(c, -22 * k, -9 * k, 11 * k, 4 * k, '#4aa8e8', 0.4);
        ell(c, 12 * k, -22 * k, 8 * k, 7 * k, '#4aa8e8'); ell(c, 18 * k, -20 * k, 4, 3, '#a8dcff'); circ(c, 21 * k, -20 * k, 1.5, '#16120e'); eye(c, 13 * k, -24 * k, 2);
        ell(c, 0, -9 * k, 11 * k, 4 * k, '#bfe6ff'); rect(c, -8, -5, 4, 5, '#2f86c8'); rect(c, 6, -5, 4, 5, '#2f86c8');
        circ(c, 6 * k, -36 * k, 3, 'rgba(160,220,255,.8)');
        if (s >= 2) { poly(c, [4 * k, -16 * k, -14 * k, -22 * k - Math.sin(t * 3) * 3, 2, -10], '#e8f4ff'); }
        if (s >= 3) { for (let i = 0; i < 5; i++) poly(c, [4 + i * 4, -30 * k, 6 + i * 4, -40 * k, 8 + i * 4, -30 * k], '#a8dcff'); }
    },
    carpillon(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.28, bob = Math.sin(t * 3) * 2;
        ell(c, 0, -22 * k + bob, 18 * k, 10 * k, s === 3 ? '#1f5a8a' : s === 2 ? '#3a8a9a' : '#e0a030');
        ell(c, 2, -19 * k + bob, 14 * k, 5 * k, s === 3 ? '#4aa0c8' : '#f2d27a');
        poly(c, [-16 * k, -22 * k + bob, -30 * k, -32 * k + bob, -28 * k, -14 * k + bob], s === 1 ? '#f08a2a' : '#2a7a9a');
        poly(c, [-4, -31 * k + bob, 2, -42 * k + bob, 8, -30 * k + bob], '#2a7a9a'); eye(c, 12 * k, -25 * k + bob, 2.6);
        if (s >= 2) { line(c, 16 * k, -20 * k + bob, 20 * k, -22 * k + bob, '#fff', 1.5); line(c, 14 * k, -18 * k + bob, 18 * k, -18 * k + bob, '#fff', 1.5); }
        if (s >= 3) { line(c, 12, -33 * k + bob, 20, -46 * k + bob, '#9ad', 1.5); circ(c, 21, -47 * k + bob, 3.5, '#fff6a0'); }
        circ(c, 6, -5, 3, 'rgba(180,225,255,.5)'); circ(c, -6, -3, 2, 'rgba(180,225,255,.5)');
    },
    tortuette(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.4;
        ell(c, -2, -12 * k, 19 * k, 14 * k, '#3a7a52'); ell(c, -2, -9 * k, 17 * k, 8 * k, '#5aa070');
        line(c, -2, -26 * k, -2, -6, '#265a3a', 1.5); line(c, -14 * k, -18 * k, 10 * k, -8, '#265a3a', 1.2); line(c, 10 * k, -18 * k, -14 * k, -8, '#265a3a', 1.2);
        for (let i = 0; i < 4; i++) circ(c, -12 * k + i * 7, -23 * k + (i % 2) * 3, 2, '#7fd36b');
        ell(c, 18 * k, -12, 7, 5, '#c8d8a0'); eye(c, 21 * k, -14, 1.8); rect(c, -12, -5, 5, 5, '#c8d8a0'); rect(c, 6, -5, 5, 5, '#c8d8a0');
        if (s >= 2) { rect(c, -10, -34 * k, 5, 12, '#8a9aa8'); rect(c, 0, -36 * k, 5, 14, '#8a9aa8'); poly(c, [-11, -34 * k, -7.5, -40 * k, -4, -34 * k], '#a85a3a'); poly(c, [-1, -36 * k, 2.5, -42 * k, 6, -36 * k], '#a85a3a'); }
    },
    cailloutin(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.45;
        ell(c, 0, -10 * k, 14 * k, 10 * k, '#8a7e6a'); ell(c, -1, -12 * k, 11 * k, 7 * k, '#a89c84');
        circ(c, -9 * k, -22 * k, 5 * k, '#7a6e5a'); circ(c, 8 * k, -24 * k, 6 * k, '#94886e');
        eye(c, 3 * k, -13 * k, 2.4 * k); eye(c, 10 * k, -13 * k, 2.4 * k);
        if (s >= 2) { ell(c, -20 * k, -8 * k, 6 * k, 8 * k, '#7a6e5a'); ell(c, 21 * k, -8 * k, 6 * k, 8 * k, '#7a6e5a'); circ(c, 0, -30 * k, 6 * k, '#94886e'); }
        if (s >= 3) { poly(c, [-6, -34 * k, -2, -52 * k, 2, -34 * k], '#7fd0e8'); poly(c, [4, -34 * k, 9, -48 * k, 12, -34 * k], '#a8e8f8'); }
        rect(c, -8 * k, -3, 6 * k, 3, '#6a5e4a'); rect(c, 4 * k, -3, 6 * k, 3, '#6a5e4a');
    },
    stalacbat(c, s, col, dk, t) {
        const w = 18 + s * 7, fl = Math.sin(t * 7) * 6, base = s === 1 ? '#5a4a6a' : '#6e6a72';
        ell(c, 0, -22, 8 + s * 1.5, 10 + s * 2, base); circ(c, 2, -34 - s, 6, base);
        poly(c, [-4, -24, -w, -34 - fl, -w * 0.6, -14, -6, -14], shade(base === '#5a4a6a' ? '#5a4a6a' : '#6e6a72', 0.8));
        poly(c, [4, -24, w, -34 + fl, w * 0.6, -14, 6, -14], shade(base === '#5a4a6a' ? '#5a4a6a' : '#6e6a72', 0.8));
        poly(c, [-2, -38 - s, -5, -48 - s, 1, -39 - s], base); poly(c, [4, -38 - s, 8, -47 - s, 8, -37 - s], base);
        eye(c, 3, -35 - s, 2); rect(c, -3, -12, 2, 8, '#3a2e4a'); rect(c, 3, -12, 2, 8, '#3a2e4a');
        if (s >= 2) { poly(c, [-3, -43 - s, -7, -54 - s, -1, -44 - s], '#c8c0b0'); poly(c, [6, -43 - s, 11, -53 - s, 9, -43 - s], '#c8c0b0'); }
        if (s >= 3) { circ(c, 3, -35 - s, 7, 'rgba(255,230,120,.25)'); }
    },
    taupinard(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.35;
        ell(c, -2, -13 * k, 16 * k, 11 * k, '#6a5a50'); ell(c, 14 * k, -11 * k, 8 * k, 6 * k, '#6a5a50'); circ(c, 22 * k, -10 * k, 3.5, '#e8a0a0'); eye(c, 16 * k, -15 * k, 1.4);
        for (let i = 0; i < 3; i++) poly(c, [10 * k + i * 3, -4, 16 * k + i * 4, 0, 12 * k + i * 3, -1], '#e8e0d0');
        ell(c, 8 * k, -4, 7, 4, '#4a3e36'); for (let i = 0; i < 3; i++) poly(c, [10 + i * 3, -3, 17 + i * 3, -1, 11 + i * 3, 1], '#f2ead8');
        if (s >= 2) { ell(c, -4, -26 * k, 12 * k, 6 * k, '#8a6a48'); circ(c, -10, -31 * k, 3, '#a8884a'); circ(c, 0, -32 * k, 4, '#a8884a'); }
        rect(c, -10, -4, 5, 4, '#4a3e36');
    },
    chatelec(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.3, y = '#f2d338';
        ell(c, -2, -16 * k, 16 * k, 8 * k, '#e8c030'); [[-10], [-4], [6], [12]].forEach(([x]) => rect(c, x - 1.5, -10 * k, 3.5, 10 * k, '#c09820'));
        ell(c, 15 * k, -24 * k, 8 * k, 7 * k, '#e8c030'); poly(c, [11 * k, -29 * k, 10 * k, -40 * k, 16 * k, -30 * k], '#e8c030'); poly(c, [17 * k, -29 * k, 21 * k, -39 * k, 22 * k, -28 * k], '#e8c030');
        eye(c, 18 * k, -26 * k, 2); circ(c, 22 * k, -22 * k, 1.5, '#2a1c14');
        c.strokeStyle = '#2a1c14'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14 * k, -20 * k); c.lineTo(-18 * k, -34 * k); c.lineTo(-24 * k, -30 * k); c.lineTo(-28 * k, -44 * k); c.stroke();
        line(c, -6, -22 * k, -2, -16 * k, '#2a1c14', 1.5); line(c, 2, -23 * k, 5, -17 * k, '#2a1c14', 1.5);
        if (s >= 2) for (let i = 0; i < 3; i++) poly(c, [8 + i * 4, -30 * k, 12 + i * 4, -42 * k - Math.sin(t * 9 + i) * 2, 13 + i * 4, -30 * k], '#fff6a0');
        if (s >= 3) { ell(c, 12, -42, 14, 6, 'rgba(80,80,110,.8)'); poly(c, [8, -40, 14, -34, 11, -36, 16, -28, 6, -36, 10, -36], '#fff06a'); }
    },
    luciolin(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.3, bob = Math.sin(t * 4) * 2.5, glow = 0.45 + Math.sin(t * 5) * 0.2;
        circ(c, -8 * k, -22 * k + bob, 15 * k, 'rgba(255,240,120,' + glow + ')');
        ell(c, -8 * k, -22 * k + bob, 9 * k, 6 * k, '#e8d040'); ell(c, 4 * k, -24 * k + bob, 8 * k, 5 * k, '#3a3a40'); circ(c, 14 * k, -26 * k + bob, 5 * k, '#3a3a40'); eye(c, 16 * k, -27 * k + bob, 1.8);
        ell(c, -2 * k, -34 * k + bob, 9 * k, 3.5 * k, 'rgba(200,230,255,.7)', -0.4); ell(c, 6 * k, -33 * k + bob, 8 * k, 3 * k, 'rgba(200,230,255,.7)', 0.3);
        line(c, 14 * k, -31 * k + bob, 20 * k, -40 * k + bob, '#3a3a40', 1.5); circ(c, 20 * k, -40 * k + bob, s >= 2 ? 3.5 : 1.8, '#fff6a0');
        if (s >= 3) { rect(c, -4, -14 + bob, 8, 12, '#8a6a30'); ell(c, 0, -12 + bob, 9, 3, '#c89a3a'); }
    },
    hululecte(c, s, col, dk, t) {
        const k = 1 + (s - 1) * 0.28, br = '#8a6e4a';
        ell(c, 0, -18 * k, 13 * k, 17 * k, br); ell(c, 2, -14 * k, 8 * k, 11 * k, '#d8c498');
        poly(c, [-9 * k, -32 * k, -12 * k, -44 * k, -3 * k, -34 * k], br); poly(c, [9 * k, -32 * k, 12 * k, -44 * k, 3 * k, -34 * k], br);
        circ(c, -5 * k, -26 * k, 5 * k, '#f2e6c0'); circ(c, 6 * k, -26 * k, 5 * k, '#f2e6c0'); circ(c, -5 * k, -26 * k, 2.6 * k, '#16120e'); circ(c, 6 * k, -26 * k, 2.6 * k, '#16120e');
        poly(c, [0, -24 * k, -2, -19 * k, 2, -19 * k], '#e8a02a');
        const w = s === 1 ? 7 : s === 2 ? 14 : 24, fl = Math.sin(t * 5) * 4;
        poly(c, [-12 * k, -22 * k, -12 * k - w, -16 * k - fl, -9 * k, -8 * k], shade(br, 0.8)); poly(c, [12 * k, -22 * k, 12 * k + w, -16 * k + fl, 9 * k, -8 * k], shade(br, 0.8));
        rect(c, -5, -3, 3, 4, '#e8a02a'); rect(c, 3, -3, 3, 4, '#e8a02a');
        if (s >= 2) { c.strokeStyle = '#fff06a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12 * k - w, -16 * k - fl); c.lineTo(-12 * k - w - 6, -24 * k); c.lineTo(-12 * k - w - 2, -24 * k); c.lineTo(-12 * k - w - 9, -34 * k); c.stroke(); }
    },
    /* Guardians */
    cervarque(c, s, col, dk, t) {
        ell(c, -4, -30, 30, 15, '#7a5a38'); ell(c, -2, -24, 24, 9, '#9a7a50'); [-22, -12, 10, 20].forEach(x => rect(c, x - 3, -22, 6, 22, '#5a3e22'));
        poly(c, [20, -36, 38, -58, 46, -50, 28, -26], '#7a5a38'); ell(c, 42, -56, 12, 9, '#7a5a38'); circ(c, 52, -53, 3, '#2a1c14'); eye(c, 41, -59, 3);
        line(c, 38, -64, 30, -92, '#4a3220', 5); line(c, 46, -64, 56, -92, '#4a3220', 5); line(c, 32, -84, 22, -92, '#4a3220', 4); line(c, 54, -84, 64, -92, '#4a3220', 4);
        [[30, -92], [56, -92], [22, -92], [64, -92], [27, -76], [60, -76]].forEach(([x, y], i) => { ell(c, x, y, 7, 4, i % 2 ? col : dk, i); });
        ell(c, -26, -34, 8, 14, '#5aa84a', 0.5); circ(c, -10, -44, 5, '#7fd36b'); circ(c, 4, -46, 4, '#7fd36b');
    },
    basilicus(c, s, col, dk, t) {
        ell(c, -6, -26, 30, 16, '#8a7a5a'); ell(c, -4, -20, 24, 9, '#c8b890'); [-20, -8, 10, 22].forEach(x => rect(c, x - 3, -16, 6, 16, '#6a5a3e'));
        poly(c, [-34, -26, -66, -12, -34, -18], '#6a5a3e');
        poly(c, [20, -30, 36, -52, 46, -48, 32, -24], '#8a7a5a'); ell(c, 44, -52, 11, 8, '#8a7a5a'); poly(c, [52, -50, 64, -46, 52, -46], '#6a5a3e');
        circ(c, 46, -55, 4, '#e84a4a'); circ(c, 46, -55, 1.8, '#16120e');
        for (let i = 0; i < 5; i++) poly(c, [34 + i * 4, -58 - i * 1.5, 38 + i * 4, -72 + Math.sin(t * 3 + i) * 2 - (i % 2) * 5, 42 + i * 4, -56 - i * 1.5], i % 2 ? '#b83a2a' : '#e8a02a');
        for (let i = 0; i < 6; i++) poly(c, [-16 + i * 7, -40, -13 + i * 7, -50, -10 + i * 7, -40], '#6a5a3e');
        circ(c, 14, -30, 4, 'rgba(120,230,255,.8)');
    },
    tarasca(c, s, col, dk, t) {
        ell(c, 0, -36, 38, 30, '#2a6a4a'); ell(c, 0, -30, 34, 22, '#3a8a5a');
        for (let i = 0; i < 5; i++) poly(c, [-28 + i * 14, -54, -22 + i * 14, -72, -16 + i * 14, -54], '#8a6a38');
        line(c, 0, -64, 0, -10, '#1f4a32', 2); line(c, -26, -44, 26, -20, '#1f4a32', 2); line(c, 26, -44, -26, -20, '#1f4a32', 2);
        ell(c, 40, -32, 14, 11, '#c8a45a'); ell(c, 36, -50, 11, 9, '#c8a45a'); eye(c, 40, -52, 3); poly(c, [42, -44, 56, -40, 42, -38], '#8a4a2a');
        poly(c, [34, -60, 31, -72, 38, -60], '#8a4a2a'); [-28, -14, 14, 28].forEach(x => rect(c, x - 4, -10, 8, 10, '#a88a48'));
        line(c, -36, -22, -50, -16, '#a88a48', 6);
    },
    campanarius(c, s, col, dk, t) {
        const sw = Math.sin(t * 2) * 0.05;
        c.save(); c.rotate(sw);
        poly(c, [-28, -20, -22, -64, 22, -64, 28, -20], '#c8a028'); ell(c, 0, -20, 28, 7, '#e8c040'); ell(c, 0, -66, 22, 8, '#e8c040'); rect(c, -6, -84, 12, 18, '#8a6a20'); circ(c, 0, -86, 6, '#8a6a20');
        ell(c, -10, -44, 5, 14, 'rgba(255,255,255,.2)'); eye(c, -8, -46, 4); eye(c, 8, -46, 4); line(c, -7, -36, 7, -36, '#5a3e08', 2.5);
        c.restore();
        circ(c, 0, -2, 7, '#e8c040'); rect(c, -22, -6, 7, 6, '#5a3e08'); rect(c, 15, -6, 7, 6, '#5a3e08');
        for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,240,120,' + (0.6 - i * 0.15) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(0, -46, 34 + i * 8 + (t * 20) % 8, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(0, -46, 34 + i * 8 + (t * 20) % 8, 2.3, 3.9); c.stroke(); }
    },
    draconis(c, s, col, dk, t) {
        const fl = Math.sin(t * 3) * 6;
        poly(c, [-8, -50, -52, -90 - fl, -40, -46, -26, -30], '#7a1f12'); poly(c, [8, -50, 50, -92 + fl, 38, -46, 24, -30], '#7a1f12');
        ell(c, 0, -34, 32, 22, '#c8402a'); ell(c, 4, -28, 22, 14, '#f0b84a'); [-22, -8, 12, 24].forEach(x => rect(c, x - 4, -14, 8, 14, '#9a2a1a'));
        poly(c, [-30, -30, -60, -14, -30, -22], '#c8402a');
        poly(c, [20, -44, 34, -70, 46, -64, 32, -38], '#c8402a'); ell(c, 44, -68, 13, 9, '#c8402a'); poly(c, [54, -66, 68, -64, 54, -60], '#9a2a1a'); eye(c, 44, -72, 3); circ(c, 44, -72, 1.5, '#ffd23a');
        poly(c, [38, -76, 34, -90, 44, -78], '#f0b84a'); poly(c, [46, -78, 52, -92, 54, -78], '#f0b84a');
        for (let i = 0; i < 6; i++) poly(c, [-18 + i * 7, -54, -14 + i * 7, -62, -10 + i * 7, -54], '#7a1f12');
        for (let i = 0; i < 4; i++) poly(c, [66 + i * 4, -64, 82 + i * 7, -66 - Math.sin(t * 9 + i) * 4, 66 + i * 4, -60], '#ffb43a');
    },
    seraphe(c, s, col, dk, t) {
        const fl = Math.sin(t * 2) * 4;
        for (let i = 0; i < 3; i++) { const a = -0.2 - i * 0.55; [-1, 1].forEach(d => poly(c, [d * 6, -58 + i * 6, d * (50 + i * 12) * Math.cos(a * 0.4), -58 + (i - 2) * 22 + fl * d, d * (30 + i * 6), -50 + i * 9], i === 1 ? '#fff6c8' : 'rgba(255,255,255,.88)')); }
        ell(c, 0, -34, 14, 26, '#f8f0d8'); poly(c, [-14, -10, 14, -10, 18, 0, -18, 0], '#e8dcb0'); circ(c, 0, -66, 10, '#f6dcb8'); eye(c, 3, -67, 2.4);
        ell(c, 0, -82 + Math.sin(t * 3) * 1.5, 14, 4, 'rgba(255,230,120,.95)'); ell(c, 0, -34, 40, 54, 'rgba(255,240,170,' + (0.1 + Math.sin(t * 2) * 0.04) + ')');
        line(c, 14, -44, 24, -78, '#d8b848', 3); circ(c, 24, -80, 5, '#fff6a0');
    }
};
function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function rrect(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); }

/* Which art draws each species, and which stage it is. */
function artOf(id) {
    const sp = specOf(id);
    if (sp.boss) return { fn: ART[id], s: 1 };
    return { fn: ART[sp.fam], s: sp.stade || 1 };
}
/*
 * Draws a monster standing at (x, y) (feet), height h in pixels for a stage-1 sprite.
 * opt: dir (1 right, -1 left), t (seconds), alpha, flash (0..1 white), tint, shadow.
 */
function drawMon(c, id, x, y, h, opt) {
    opt = opt || {};
    const a = artOf(id);
    if (!a.fn) return;
    const sp = specOf(id), el = ELEMENTS[sp.el];
    const k = h / 40 * (sp.boss ? 0.62 : 1);
    const t = opt.t || 0, bob = (opt.still ? 0 : Math.sin(t * 3 + (opt.seed || 0)) * 1.2);
    c.save();
    c.translate(x, y + bob * k);
    c.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
    if (opt.shadow !== false) { ell(c, 0, -bob * k + 1, 20 * k * (sp.boss ? 1.6 : 1), 4 * k, 'rgba(0,0,0,.28)'); }
    c.scale((opt.dir || 1) * k, (opt.squash || 1) * k);
    if (opt.rot) c.rotate(opt.rot);
    a.fn(c, a.s, el.col, el.dark, t);
    if (opt.flash) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,' + opt.flash + ')'; c.fillRect(-120, -140, 240, 160); }
    c.restore();
}

/* ---------- Hero and characters (about 30 px tall) ---------- */
function drawPerson(c, kind, x, y, dir, t, opt) {
    opt = opt || {};
    const P = {
        hero: { robe: '#7a5a38', trim: '#e8d8a8', hood: '#6a4a2a', skin: '#f0c8a0', hat: null },
        abbe: { robe: '#f4f0e4', trim: '#c8b890', hood: '#e8e0d0', skin: '#f0c8a0', hat: null, belt: '#6a5a3a', bald: true },
        prof: { robe: '#e8e8f0', trim: '#8a6a4a', hood: '#d0d0d8', skin: '#f0c8a0', hair: '#e8e8e8' },
        clara: { robe: '#f6f6f6', trim: '#d44a6a', hood: '#f6f6f6', skin: '#f6d0b0', hat: '#d44a6a' },
        marius: { robe: '#3a5ad0', trim: '#c8302a', hood: '#c8302a', skin: '#f0c8a0', hat: '#c8302a', letter: 'M' },
        luigi: { robe: '#2a8a3a', trim: '#2a8a3a', hood: '#2a8a3a', skin: '#f0c8a0', hat: '#2a8a3a', letter: 'L' }
    }[kind] || {};
    const bob = Math.sin(t * 2.4 + x * 0.01) * 0.8;
    c.save(); c.translate(x, y); c.scale(dir || 1, 1);
    if (opt.alpha !== undefined) c.globalAlpha = opt.alpha;
    ell(c, 0, 0, 10, 3, 'rgba(0,0,0,.25)');
    const run = opt.run ? Math.sin(t * 16) * 3 : 0;
    rect(c, -5 + run, -5, 4, 5, '#3a2a1a'); rect(c, 1 - run, -5, 4, 5, '#3a2a1a');
    if (kind === 'marius' || kind === 'luigi') { rect(c, -7, -17, 14, 12, P.robe); rect(c, -7, -12, 14, 3, '#e8e0d0'); rect(c, -5, -20, 3, 4, P.robe); rect(c, 2, -20, 3, 4, P.robe); }
    else { poly(c, [-8, -4, -6, -18 + bob, 6, -18 + bob, 8, -4], P.robe); if (P.belt) rect(c, -7, -11, 14, 2, P.belt); if (P.trim) rect(c, -1, -18 + bob, 2, 14, P.trim); }
    circ(c, 0, -23 + bob, 6, P.skin);
    if (P.bald) { ell(c, 0, -27 + bob, 6, 2.6, '#e8d8a8'); ell(c, 0, -27 + bob, 3.2, 1.6, P.skin); }
    else if (P.hair) { ell(c, 0, -27 + bob, 7, 4, P.hair); rect(c, -7, -26 + bob, 3, 7, P.hair); rect(c, 4, -26 + bob, 3, 7, P.hair); }
    else if (P.hat) { ell(c, 0, -27 + bob, 7, 3.6, P.hat); rect(c, 1, -27 + bob, 8, 2, P.hat); if (P.letter) { circ(c, 0, -28 + bob, 2.4, '#fff'); } }
    else { poly(c, [-7, -22 + bob, -5, -32 + bob, 5, -32 + bob, 7, -22 + bob, 3, -25 + bob, -3, -25 + bob], P.hood); }
    circ(c, 2.5, -23 + bob, 1.1, '#16120e');
    if (kind === 'hero') { line(c, 8, -4, 10, -26 + bob, '#8a6a3a', 2); circ(c, 10, -28 + bob, 2.6, '#f1d37a'); }
    if (kind === 'clara') { rect(c, -1, -30 + bob, 2, 5, '#fff'); rect(c, -3, -28 + bob, 6, 1.6, '#fff'); }
    if (kind === 'abbe') { c.fillStyle = '#d8b848'; rect(c, -1, -16 + bob, 2, 8, '#d8b848'); rect(c, -3, -14 + bob, 6, 1.6, '#d8b848'); }
    c.restore();
}
function drawMoguel(c, x, y, t) {
    const hop = Math.abs(Math.sin(t * 3)) * 2;
    c.save(); c.translate(x, y - hop);
    ell(c, 0, hop, 9, 3, 'rgba(0,0,0,.25)');
    ell(c, 0, -9, 9, 9, '#f6f2ea'); ell(c, 0, -5, 6, 5, '#f8d8d8');
    ell(c, -6, -17, 3, 6, '#f6f2ea', -0.4); ell(c, 6, -17, 3, 6, '#f6f2ea', 0.4);
    line(c, 0, -18, 0, -26, '#6a5a3a', 1.5); circ(c, 0, -27, 3.4, '#d4452a');
    eye(c, -3, -12, 1.6); eye(c, 3, -12, 1.6); poly(c, [-1, -9, 1, -9, 0, -7], '#e07a8a');
    c.restore();
}

/* ---------- Props ---------- */
function drawChest(c, x, y, open, t) {
    c.save(); c.translate(x, y);
    rrect(c, -11, -14, 22, 14, 3, '#7a4a22'); rect(c, -11, -9, 22, 2, '#c8a028'); rect(c, -2, -10, 4, 5, '#e8c040');
    if (open) { poly(c, [-11, -14, -8, -24, 8, -24, 11, -14], '#9a6232'); ell(c, 0, -16, 7, 2, 'rgba(255,230,120,.7)'); }
    else { rrect(c, -11, -22, 22, 9, 4, '#9a6232'); rect(c, -11, -17, 22, 2, '#c8a028'); }
    c.restore();
}
function drawSanct(c, x, y, t, lit) {
    c.save(); c.translate(x, y);
    rect(c, -12, -6, 24, 6, '#9a948a'); rect(c, -8, -22, 16, 16, '#b8b0a2'); rect(c, -10, -24, 20, 3, '#cfc8b8');
    rect(c, -1.5, -42, 3, 20, '#e8d8a0'); rect(c, -7, -36, 14, 3, '#e8d8a0');
    const g = 0.5 + Math.sin(t * 3) * 0.2;
    circ(c, 0, -30, 20, 'rgba(255,240,170,' + (lit ? 0.22 * g : 0.08) + ')');
    if (lit) { poly(c, [-3, -26, 0, -34 - Math.sin(t * 9) * 2, 3, -26], '#ffd23a'); }
    c.restore();
}
function drawDoor(c, x, y, open, t) {
    c.save(); c.translate(x, y);
    c.fillStyle = '#4a3a2a'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-14, -34); c.arc(0, -34, 14, Math.PI, 0); c.lineTo(14, 0); c.closePath(); c.fill();
    c.fillStyle = open ? '#fff0a8' : '#6a4a2a'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-10, -34); c.arc(0, -34, 10, Math.PI, 0); c.lineTo(10, 0); c.closePath(); c.fill();
    if (!open) { rect(c, -10, -24, 20, 2, '#2a1c14'); circ(c, 5, -16, 1.6, '#e8c040'); } else { circ(c, 0, -24, 14, 'rgba(255,240,170,' + (0.2 + Math.sin(t * 4) * 0.06) + ')'); }
    c.restore();
}
function drawSign(c, x, y) {
    rect(c, x - 2, y - 16, 4, 16, '#6a4a2a'); rrect(c, x - 11, y - 28, 22, 14, 3, '#b88a52'); line(c, x - 7, y - 24, x + 7, y - 24, '#5a3a1a', 1.5); line(c, x - 7, y - 20, x + 4, y - 20, '#5a3a1a', 1.5);
}
function drawRing(c, x, y, t, lit) {
    c.save(); c.translate(x, y);
    c.strokeStyle = lit ? '#fff0a0' : '#e8c040'; c.lineWidth = 3.2; c.beginPath(); c.arc(0, 0, 9 + Math.sin(t * 3) * 0.6, 0, 6.3); c.stroke();
    c.strokeStyle = 'rgba(255,240,170,.4)'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 9, 0, 6.3); c.stroke();
    c.restore();
}

/* ---------- Tiles and backgrounds ---------- */
const PALETTES = {
    foret: { sky: ['#9fd8e8', '#d8f0c0'], sol: '#5a4028', top: '#58b94a', soldk: '#3e2c1a', plat: '#9a7040', water: 'rgba(60,150,220,.55)', ombre: '#2a1a3a', far: '#3a7a44', near: '#2a5a34' },
    caverne: { sky: ['#14202a', '#2a3a40'], sol: '#4a4f58', top: '#6a7078', soldk: '#2e3238', plat: '#7a6a4a', water: 'rgba(40,110,170,.6)', ombre: '#22123a', far: '#222c34', near: '#1a2228' },
    marais: { sky: ['#6a7a5a', '#a8b890'], sol: '#4a4030', top: '#6a8a3a', soldk: '#322a1e', plat: '#6a5a3a', water: 'rgba(60,110,70,.62)', ombre: '#2a1e3a', far: '#4a5a3a', near: '#38482c' },
    cloitre: { sky: ['#2a2438', '#5a4a58'], sol: '#8a8478', top: '#a8a294', soldk: '#5e5a50', plat: '#7a6a5a', water: 'rgba(70,110,160,.55)', ombre: '#1e1230', far: '#463e4c', near: '#342e3a' },
    sommet: { sky: ['#5a9ae0', '#f0e8d8'], sol: '#9a9488', top: '#e8e8f0', soldk: '#6a665e', plat: '#b8a888', water: 'rgba(80,150,220,.55)', ombre: '#2a1a40', far: '#a8b8d0', near: '#8898b8' }
};

function drawBackground(c, th, camX, camY, t, W, H) {
    const p = PALETTES[th] || PALETTES.foret;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.sky[0]); g.addColorStop(1, p.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const layer = (par, col, base, amp, seed, kind) => {
        c.fillStyle = col;
        const off = -(camX * par) % 160;
        for (let i = -1; i < W / 160 + 2; i++) {
            const gx = i * 160 + off, idx = Math.floor((camX * par) / 160) + i;
            const r = hash2(idx, seed), r2 = hash2(idx, seed + 7);
            const by = base - camY * par * 0.4;
            if (kind === 'tree') { rect(c, gx + 60, by - amp * (0.6 + r), 14, amp * (0.6 + r) + 400, col); circ(c, gx + 67, by - amp * (0.6 + r), 36 + r2 * 30, col); }
            else if (kind === 'stal') { poly(c, [gx + 40, 0, gx + 100, 0, gx + 70 + r * 10, amp * (0.4 + r)], col); poly(c, [gx + 90, by + 60, gx + 150, by + 60, gx + 120, by - amp * (0.3 + r2)], col); }
            else if (kind === 'reed') { for (let k = 0; k < 4; k++) rect(c, gx + 20 + k * 30, by - amp * (0.4 + hash2(idx, k + seed)), 4, amp + 400, col); ell(c, gx + 80, by - 8, 70, 18, 'rgba(220,235,200,.18)'); }
            else if (kind === 'arch') { rect(c, gx + 20, by - amp, 20, amp + 400, col); rect(c, gx + 110, by - amp, 20, amp + 400, col); c.beginPath(); c.arc(gx + 75, by - amp, 55, Math.PI, 0); c.lineTo(gx + 110, by - amp); c.lineTo(gx + 40, by - amp); c.fill(); }
            else { poly(c, [gx, by + 200, gx + 80, by - amp * (0.5 + r), gx + 160, by + 200], col); }
        }
    };
    if (th === 'foret') { layer(0.2, p.far, 330, 170, 3, 'tree'); layer(0.45, p.near, 400, 200, 9, 'tree'); }
    else if (th === 'caverne') { layer(0.2, p.far, 400, 150, 4, 'stal'); layer(0.45, p.near, 400, 200, 6, 'stal'); }
    else if (th === 'marais') { layer(0.25, p.far, 380, 120, 5, 'reed'); layer(0.5, p.near, 420, 170, 8, 'reed'); }
    else if (th === 'cloitre') { layer(0.2, p.far, 330, 230, 2, 'arch'); layer(0.5, p.near, 400, 250, 12, 'arch'); }
    else { layer(0.15, p.far, 360, 220, 4, 'peak'); layer(0.4, p.near, 430, 200, 8, 'peak'); for (let i = 0; i < 5; i++) ell(c, ((i * 230 - camX * 0.1 + t * 6) % (W + 300)) - 100, 70 + i * 22, 90, 18, 'rgba(255,255,255,.65)'); }
    if (th === 'foret') for (let i = 0; i < 14; i++) { const fx = (i * 83 + t * 12 + camX * 0.1) % W, fy = 100 + ((i * 47) % 220) + Math.sin(t + i) * 8; circ(c, fx, fy, 1.4, 'rgba(255,250,170,.6)'); }
}

function drawTiles(c, Z, camX, camY, th, t, W, H) {
    const p = PALETTES[th] || PALETTES.foret;
    const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(Z.w - 1, Math.ceil((camX + W) / TS));
    const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(Z.h - 1, Math.ceil((camY + H) / TS));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const tt = Z.grid[ty * Z.w + tx];
        if (!tt) continue;
        const px = tx * TS - camX, py = ty * TS - camY, r = hash2(tx, ty);
        if (tt === TILE.SOL) {
            const above = Z.get(tx, ty - 1) === TILE.SOL;
            const deep = Z.get(tx, ty - 2) === TILE.SOL && above;
            c.fillStyle = deep ? p.soldk : p.sol; c.fillRect(px, py, TS, TS);
            c.fillStyle = 'rgba(0,0,0,' + (0.06 + r * 0.1) + ')'; c.fillRect(px + (r * 18) | 0, py + ((r * 9973) % 14) | 0, 9, 6);
            if (!above) { c.fillStyle = p.top; c.fillRect(px, py, TS, 7); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(px, py, TS, 2); if (th === 'foret' || th === 'marais') for (let k = 0; k < 3; k++) rect(c, px + 4 + k * 10 + r * 4, py - 3, 2, 4, p.top); }
            if (Z.get(tx - 1, ty) !== TILE.SOL) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(px, py, 2, TS); }
        } else if (tt === TILE.PLAT) {
            c.fillStyle = p.plat; c.fillRect(px, py, TS, 9); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(px, py, TS, 2); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py + 9, TS, 2);
        } else if (tt === TILE.EAU) {
            const surf = Z.get(tx, ty - 1) !== TILE.EAU;
            c.fillStyle = p.water; c.fillRect(px, py + (surf ? 4 : 0), TS, TS - (surf ? 4 : 0));
            if (surf) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px, py + 4 + Math.sin(t * 3 + tx) * 1.5, TS, 2); }
        } else if (tt === TILE.PIQUES) {
            c.fillStyle = '#a8aab4'; for (let k = 0; k < 3; k++) poly(c, [px + k * 11, py + TS, px + 5 + k * 11, py + 8, px + 10 + k * 11, py + TS], '#b8bac4');
        } else if (tt === TILE.OMBRE) {
            if (Z.cut[ty * Z.w + tx]) continue;
            c.fillStyle = p.ombre; c.fillRect(px, py, TS, TS);
            c.fillStyle = 'rgba(150,90,220,' + (0.25 + Math.sin(t * 2 + tx + ty) * 0.15) + ')'; ell(c, px + 16, py + 16, 11 + Math.sin(t * 2 + ty) * 3, 9, 'rgba(150,90,220,' + (0.28 + Math.sin(t * 2 + tx) * 0.12) + ')');
        } else if (tt === TILE.ANNEAU) {
            drawRing(c, px + 16, py + 16, t, false);
        }
    }
}

/* Portrait of a monster for lists: a small framed box. */
function drawMonIcon(c, id, x, y, size, opt) {
    const sp = specOf(id), el = ELEMENTS[sp.el];
    c.save();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y, size, size);
    const g = c.createLinearGradient(x, y, x, y + size); g.addColorStop(0, el.col + '55'); g.addColorStop(1, el.dark + '88');
    c.fillStyle = g; c.fillRect(x, y, size, size);
    c.strokeStyle = (opt && opt.sel) ? '#f1d37a' : 'rgba(255,255,255,.25)'; c.lineWidth = (opt && opt.sel) ? 2 : 1; c.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    c.beginPath(); c.rect(x, y, size, size); c.clip();
    drawMon(c, id, x + size / 2, y + size - size * 0.08, size * (sp.boss ? 0.95 : 0.62), { shadow: false, still: true, alpha: opt && opt.alpha, t: opt && opt.t });
    c.restore();
}
