/*
 * Takes the nine presentation pictures of the game (1280x720 PNG), silently, in an invisible browser.
 * Usage: node outils/captures.mjs [output folder]   then   bash outils/vers_portail.sh [folder]
 * 1 title, 2 forest, 3 wild battle, 4 cave and water, 5 marsh and grapple, 6 cloister and light,
 * 7 monster sheet, 8 technique tree, 9 guardian battle.
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage } from './base.mjs';
import { startGame } from './partie.mjs';

const out = path.resolve(process.argv[2] || path.join(root, '.tmp', 'photos'));
fs.mkdirSync(out, { recursive: true });

const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url);
const wait = (ms = 350) => page.waitForTimeout(ms);
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(90); } };
const shot = async (n) => { await page.evaluate(() => { UI.toasts = []; if (typeof World !== 'undefined') World.banner = null; }); await wait(120); await page.screenshot({ path: path.join(out, `${n}.png`) }); console.log('photo', n); };
const evalp = (fn, arg) => page.evaluate(fn, arg);
/* Puts the hero on a tile (feet on the floor of that tile) and lets the camera settle. */
const at = async (tx, ty, ms = 700) => { await evalp(([tx, ty]) => { World.p.x = (tx + 0.5) * TS; World.p.y = (ty + 1) * TS - HH; World.p.vx = World.p.vy = 0; World.invuln = 9; World.clampCam(true); }, [tx, ty]); await wait(ms); };
const noMobs = () => evalp(() => { World.ents = World.ents.filter((e) => e.t !== 'mob'); });
/* Plays a battle forward to a menu, with the first technique, so that the picture shows some action. */
async function battleTo(rounds) {
  await evalp(() => { Game.top.fast = true; });
  let done = 0;
  for (let i = 0; i < 500 && done < rounds; i++) {
    const s = await evalp(() => { const t = Game.top; return t && t.B ? { phase: t.phase, menu: t.menu && t.menu.title, target: !!t.target, camp: t.actor && t.actor.camp } : { out: true }; });
    if (s.out) return;
    if (s.phase === 'choose' && s.camp === 0) {
      if (s.target) { await key('Enter'); done++; }
      else if (s.menu === 'main') await key('Enter');
      else if (s.menu) { await evalp(() => { const m = Game.top.menu; let k = 0, best = -1; m.items.forEach((it, i) => { const pw = it.tech ? it.tech.pw : 0; if (!it.disabled && pw > best) { best = pw; k = i; } }); m.idx = k; }); await key('Enter'); }
    }
    await wait(70);
  }
  await evalp(() => { Game.top.fast = false; });
}
async function waitChoose() {
  for (let i = 0; i < 200; i++) {
    const ok = await evalp(() => { const t = Game.top; return !!(t && t.B && t.phase === 'choose' && t.actor && t.actor.camp === 0 && !t.target); });
    if (ok) return;
    await wait(80);
  }
}

// 1. Title
await wait(600);
await shot(1);

// 2. Forest, the team in front of a chest
await startGame(page, { team: [['chenarque', 12], ['pyrovulpe', 12], ['ondarque', 12]] });
await noMobs();
const ch = await evalp(() => World.ents.find((e) => e.t === 'coffre'));
await at(ch.x - 3, ch.y, 900);
await shot(2);

// 3. Wild battle in the forest, technique menu open
await startGame(page, { team: [['herisylve', 11], ['ignares', 11], ['loutrion', 11]] });
await evalp(() => { World.startWild(World.ents.find((e) => e.t === 'mob')); });
await wait(1800);
await battleTo(1);
await waitChoose();
await key('Enter'); await wait(250);
await shot(3);

// 4. Cave: the first deep pool, with swimming
await startGame(page, { zone: 'specus', comps: ['saut2', 'nage'], champs: ['cervarque'], team: [['chenarque', 16], ['pyrovulpe', 16], ['ondarque', 16]] });
await noMobs();
const water = await evalp(() => { const Z = World.Z; for (let y = 0; y < Z.h; y++) for (let x = 0; x < Z.w; x++) if (Z.get(x, y) === TILE.EAU && Z.get(x, y + 1) === TILE.EAU && Z.get(x + 1, y) === TILE.EAU && Z.get(x - 1, y) === TILE.EAU) return { x, y }; return null; });
await at(water.x, water.y, 1000);
await shot(4);

// 5. Marsh: hanging on a ring
await startGame(page, { zone: 'palus', comps: ['saut2', 'nage', 'grappin'], champs: ['cervarque', 'basilicus'], team: [['chenarque', 21], ['pyrovulpe', 21], ['abyssor', 21]] });
await noMobs();
const ring = await evalp(() => World.Z.rings[Math.min(2, World.Z.rings.length - 1)]);
await evalp((r) => { World.p.x = (r.x + 0.5) * TS; World.p.y = (r.y + 0.5) * TS; World.p.vx = World.p.vy = 0; World.p.hang = { x: World.p.x, y: World.p.y, tx: r.x, ty: r.y }; World.invuln = 9; World.clampCam(true); }, ring);
await wait(900);
await shot(5);

// 6. Cloister: the light dissolving a wall of shadow
await startGame(page, { zone: 'claustrum', comps: ['saut2', 'nage', 'grappin', 'lumiere'], champs: ['cervarque', 'basilicus', 'tarasca'], team: [['chenarque', 25], ['cendrophenix', 25], ['lucernaire', 25]] });
await noMobs();
const sh = await evalp(() => { const Z = World.Z; for (let y = 0; y < Z.h; y++) for (let x = 0; x < Z.w; x++) if (Z.get(x, y) === TILE.OMBRE) return { x, y }; return null; });
await at(sh.x - 3, sh.y, 700);
await key('KeyR'); await wait(250);
await shot(6);

// 7. Monster sheet
await startGame(page, { team: [['chenarque', 22], ['pyrovulpe', 22], ['ondarque', 22]] });
await evalp(() => { const m = G.mons[0]; m.pts = 4; m.nodes = (m.nodes || []).slice(0, 5); markSeen('chenarque'); Game.push(TeamScene()); });
await wait(500);
await shot(7);

// 8. Technique tree
await evalp(() => { Game.pop(); Game.push(TreeScene(G.mons[0])); });
await evalp(() => { Game.top.b = 2; Game.top.n = 2; });
await wait(500);
await shot(8);

// 9. Guardian battle: the dragon of the summit, a few rounds in
await startGame(page, { zone: 'culmen', comps: ['saut2', 'nage', 'grappin', 'lumiere'], champs: ['cervarque', 'basilicus', 'tarasca', 'campanarius'], team: [['chenarque', 30], ['ondarque', 30], ['pyrovulpe', 30]] });
await evalp(() => { World.ents = World.ents.filter((e) => e.t !== 'mob'); const c = World.ents.find((e) => e.t === 'champion'); World.p.x = (c.x - 4 + 0.5) * TS; World.p.y = (c.y + 1) * TS - HH; World.p.vx = World.p.vy = 0; World.invuln = 0; });
for (let i = 0; i < 40 && !(await evalp(() => !!(Game.top && 'shown' in Game.top))); i++) await wait(100);
for (let i = 0; i < 4; i++) { await key('Enter'); await wait(120); }
for (let i = 0; i < 60 && !(await evalp(() => !!(Game.top && Game.top.B))); i++) await wait(100);
await wait(1500);
await battleTo(1);
await waitChoose();
await shot(9);

await browser.close();
server.close();
console.log(errors.length ? 'ERREURS ' + errors.join(' | ') : 'neuf photos dans ' + out);
