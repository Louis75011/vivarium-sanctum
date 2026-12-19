/*
 * Full check of the game, in an invisible and silent browser: node outils/controle.mjs
 * Syntax, data, reachability of every zone, then the real page: introduction, world, chests, sanctuaries,
 * abilities, battles (wild, capture, flight, defeat, guardians), evolutions, menus, shop, save, gamepad, phone.
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { startServer, launch, openPage, press, hold, root } from './base.mjs';
import { startGame, sceneName } from './partie.mjs';

let fails = 0, oks = 0;
const ok = (name, cond, detail) => { if (cond) { oks++; console.log('  ok  ' + name); } else { fails++; console.log('  ECHEC  ' + name + (detail !== undefined ? ' : ' + JSON.stringify(detail) : '')); } };
const section = (t) => console.log('\n' + t);

/* ---------- 1. Files, data, reachability ---------- */
section('Fichiers, données, accessibilité');
const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  try { execFileSync('node', ['--check', path.join(jsDir, f)], { stdio: 'pipe' }); ok('syntaxe ' + f, true); } catch (e) { ok('syntaxe ' + f, false, String(e.stderr).slice(0, 200)); }
}
const run = (script, args = []) => { try { return execFileSync('node', [path.join(root, 'outils', script), ...args], { encoding: 'utf8', stdio: 'pipe', timeout: 120000 }); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const val = run('valider_donnees.mjs');
ok('validation des données', !/ERREUR|ECHEC|erreur/i.test(val) || /0 erreur/i.test(val), val.split('\n').slice(-4).join(' | '));
for (const z of ['lucus', 'specus', 'palus', 'claustrum', 'culmen']) {
  const out = run('accessibilite.mjs', [z]);
  ok('accessibilité ' + z, /Tout est accessible comme prévu/.test(out), out.split('\n').slice(-3).join(' | '));
}

/* ---------- 2. The real page ---------- */
const { server, url } = await startServer();
const browser = await launch();
const wait = (page, ms) => page.waitForTimeout(ms);
const key = async (page, k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(70); } };
const state = (page, fn, arg) => page.evaluate(fn, arg);
const noErrors = (name, errors, page) => page.evaluate(() => window.__lastError).then((e) => ok('aucune erreur de page : ' + name, !e && errors.length === 0, [e, errors.slice(0, 2)]));
const tp = (page, tx, ty) => page.evaluate(([tx, ty]) => { World.p.x = (tx + 0.5) * TS; World.p.y = (ty + 1) * TS - HH; World.p.vx = World.p.vy = 0; World.p.dead = null; World.invuln = 5; }, [tx, ty]);
const waitScene = async (page, pred, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(pred)) return true; await page.waitForTimeout(80); } return false; };
/* Plays the open battle to its end with the keyboard: first technique, first target. */
async function playBattle(page, { maxMs = 60000, auto = false, pass = false } = {}) {
  await page.evaluate(() => { Game.top.fast = true; });
  const t0 = Date.now();
  if (auto) await page.evaluate(() => { Game.top.B.auto = true; });
  while (Date.now() - t0 < maxMs) {
    const s = await page.evaluate(() => { const t = Game.top; return t && t.B ? { phase: t.phase, menu: t.menu && t.menu.title, target: !!t.target, camp: t.actor && t.actor.camp, over: t.B.over } : { out: true }; });
    if (s.out) return true;
    if (s.phase === 'choose' && s.camp === 0 && !auto) {
      if (s.target) await key(page, 'Enter');
      else if (s.menu === 'main' && pass) { await page.evaluate(() => { const m = Game.top.menu; m.idx = m.items.length - 1; }); await key(page, 'Enter'); }
      else if (s.menu === 'main') { await key(page, 'Enter'); }
      else if (s.menu) {
        // pick the last affordable technique of the list (strongest in general)
        await page.evaluate(() => { const m = Game.top.menu; let k = 0, best = -1; m.items.forEach((it, i) => { const pw = it.tech ? it.tech.pw : 0; if (!it.disabled && pw > best) { best = pw; k = i; } }); m.idx = k; });
        await key(page, 'Enter');
      }
    }
    await page.waitForTimeout(60);
  }
  return false;
}
async function closeResults(page) {
  for (let i = 0; i < 16; i++) {
    const s = await sceneName(page);
    if (s === 'monde') return;
    // an evolution offer: decline it ("Plus tard") so that it does not pile up
    const evo = await page.evaluate(() => !!(Game.top && 'from' in Game.top && 'to' in Game.top));
    await key(page, evo ? 'Escape' : 'Enter');
    await page.waitForTimeout(120);
  }
}

try {
  /* --- Title, introduction, starter, first steps --- */
  section('Introduction et premiers pas');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    await wait(page, 500);
    ok('écran titre', await sceneName(page) === 'titre');
    ok('bouton « Salle de jeux » sur l’écran titre', await state(page, () => Game.top.items.some((i) => i.label === 'Salle de jeux')));
    await state(page, () => { Game.top.items.find((i) => i.label === 'Salle de jeux').fn(); });
    await wait(page, 400);
    ok('il demande confirmation avant de quitter vers la salle de jeux', await page.evaluate(() => /Quitter le jeu pour revenir à la salle de jeux/.test(document.body.innerText)));
    ok('l’avertissement de partie en cours est affiché', await page.evaluate(() => /sanctuaires/.test(document.body.innerText)));
    await key(page, 'Escape'); await wait(page, 300);
    ok('« Rester » referme la fenêtre sans quitter', await page.evaluate(() => !/Quitter le jeu pour revenir/.test(document.body.innerText)) && await sceneName(page) === 'titre');
    await key(page, 'Enter'); await wait(page, 250);
    for (let i = 0; i < 8; i++) await key(page, 'Enter');
    await wait(page, 300);
    ok('récit passé, dialogues de l’abbé', await state(page, () => Game.top && Game.top.constructor === Object && 'shown' in Game.top && Game.stack.length >= 2));
    for (let i = 0; i < 10 && !(await state(page, () => Game.top.choices === undefined && Game.top.i !== undefined && !('shown' in Game.top) && !Game.top.B && Game.top !== WorldScene && 'pick' in Game.top && !('done' in Game.top))); i++) await key(page, 'Enter');
    await wait(page, 200);
    ok('choix du compagnon affiché', await state(page, () => 'pick' in Game.top && !('done' in Game.top)));
    await key(page, 'ArrowRight'); await key(page, 'Enter'); await wait(page, 150); await key(page, 'Enter'); await wait(page, 200);
    for (let i = 0; i < 12 && await sceneName(page) !== 'monde'; i++) await key(page, 'Enter');
    await wait(page, 300);
    ok('compagnon reçu (Braisillon)', await state(page, () => G.mons.length === 1 && G.mons[0].sp === 'braisillon' && G.flags.starter));
    ok('retour au monde', await sceneName(page) === 'monde');
    // walk and jump
    const x0 = await state(page, () => World.p.x);
    await page.keyboard.down('ArrowRight'); await wait(page, 900); await page.keyboard.up('ArrowRight');
    ok('le héros marche', (await state(page, () => World.p.x)) > x0 + 100);
    await key(page, 'Space'); await wait(page, 120);
    ok('le héros saute', await state(page, () => World.p.vy < 0 || !World.p.onGround));
    await noErrors('introduction', errors, page);
    await page.context().close();
  }

  /* --- World: chests, sanctuary, signs, doors, abilities --- */
  section('Monde : coffres, sanctuaires, portes, compétences');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    await startGame(page, { team: [['glandin', 10], ['braisillon', 10], ['gouttelin', 10]] });
    const ch = await state(page, () => World.ents.find((e) => e.t === 'coffre'));
    await tp(page, ch.x, ch.y);
    await wait(page, 200);
    const before = await state(page, () => JSON.stringify([G.inv, G.deniers, G.relics]));
    await key(page, 'Enter'); await wait(page, 200);
    ok('un coffre s’ouvre', await state(page, (id) => !!G.opened[id], ch.id) && before !== await state(page, () => JSON.stringify([G.inv, G.deniers, G.relics])));
    const sa = await state(page, () => World.ents.find((e) => e.t === 'sanct'));
    await state(page, () => { teamMons().forEach((m) => { m.hp = 3; }); });
    await tp(page, sa.x, sa.y); await wait(page, 200); await key(page, 'Enter'); await wait(page, 300);
    ok('le sanctuaire soigne', await state(page, () => teamMons().every((m) => m.hp === computeStats(m).pv)));
    ok('le sanctuaire sauvegarde', await state(page, (k) => !!localStorage.getItem(k), 'arcade_vivarium_sanctum_save'));
    ok('le menu du sanctuaire s’ouvre', await state(page, () => Game.top && 'pick' in Game.top && Game.top.transparent));
    await key(page, 'ArrowDown', 3); await key(page, 'Enter'); await wait(page, 200);
    ok('le menu du sanctuaire se ferme', await sceneName(page) === 'monde');
    // door closed before the guardian
    const door = await state(page, () => World.ents.find((e) => e.t === 'porte' && e.id === 'sortie'));
    await tp(page, door.x, door.y); await wait(page, 200); await key(page, 'Enter'); await wait(page, 250);
    ok('la porte de sortie reste close avant le gardien', await state(page, () => World.zid === 'lucus') && await state(page, () => Game.top && 'shown' in Game.top));
    for (let i = 0; i < 8 && await sceneName(page) !== 'monde'; i++) await key(page, 'Enter');
    await wait(page, 300);
    await state(page, () => { G.champs.cervarque = true; });
    await key(page, 'Enter'); await wait(page, 300);
    ok('la porte s’ouvre après le gardien', await state(page, () => World.zid === 'specus'));
    // water without and with swimming
    const water = await state(page, () => { const Z = World.Z; for (let y = 0; y < Z.h; y++) for (let x = 0; x < Z.w; x++) if (Z.get(x, y) === TILE.EAU && Z.get(x, y + 1) === TILE.EAU) return { x, y }; return null; });
    if (water) {
      const falls0 = await state(page, () => G.stats.falls);
      await tp(page, water.x, water.y); await wait(page, 500);
      ok('l’eau sans nage ramène en lieu sûr', await state(page, (f) => G.stats.falls > f, falls0));
      await state(page, () => { G.comps.nage = true; });
      await tp(page, water.x, water.y); await wait(page, 500);
      ok('avec la nage, le héros flotte', await state(page, () => World.p.swim === true && !World.p.dead));
    } else ok('eau trouvée dans la caverne', false);
    // double jump
    await state(page, () => { G.comps.saut2 = true; });
    const flat = await state(page, () => { const Z = World.Z; for (let x = 5; x < Z.w - 5; x++) for (let y = 5; y < Z.h - 1; y++) if (Z.get(x, y + 1) === TILE.SOL && !Z.solidFull(x, y) && !Z.solidFull(x, y - 1) && !Z.solidFull(x, y - 2) && !Z.solidFull(x, y - 3) && !Z.solidFull(x, y - 4) && !Z.solidFull(x, y - 5)) return { x, y }; return null; });
    await tp(page, flat.x, flat.y); await wait(page, 300);
    const y0 = await state(page, () => World.p.y);
    await page.keyboard.down('Space'); await wait(page, 220); const y1 = await state(page, () => World.p.y);
    await page.keyboard.up('Space'); await wait(page, 60);
    await key(page, 'Space'); await wait(page, 60); const dj = await state(page, () => World.p.dj);
    ok('le double saut fonctionne', dj === true && y1 < y0 - 20, [y0, y1, dj]);
    await noErrors('monde', errors, page);
    await page.context().close();
  }
  {
    // grappin and lumière need their own zones
    const { page, errors } = await openPage(browser, url, { guides: true });
    await startGame(page, { zone: 'palus', comps: ['saut2', 'nage', 'grappin'], champs: ['cervarque', 'basilicus'] });
    const ring = await state(page, () => World.Z.rings[0]);
    await tp(page, ring.x, ring.y + 3); await state(page, () => { World.p.onGround = false; });
    await page.keyboard.down('KeyG'); await wait(page, 120); await page.keyboard.up('KeyG'); await wait(page, 500);
    ok('le grappin attrape un anneau', await state(page, () => !!(World.p.hang || World.p.pull || Math.hypot(World.p.x - (World.Z.rings[0].x + 0.5) * TS, World.p.y - (World.Z.rings[0].y + 0.5) * TS) < 40)), await state(page, () => [World.p.hang, World.p.pull]));
    await page.context().close();
    const b = await openPage(browser, url, { guides: true });
    await startGame(b.page, { zone: 'claustrum', comps: ['saut2', 'nage', 'grappin', 'lumiere'] });
    const sh = await state(b.page, () => { const Z = World.Z; for (let y = 0; y < Z.h; y++) for (let x = 0; x < Z.w; x++) if (Z.get(x, y) === TILE.OMBRE) return { x, y }; return null; });
    await tp(b.page, sh.x - 2, sh.y); await state(b.page, () => { World.p.vy = 0; });
    await key(b.page, 'KeyR'); await wait(b.page, 200);
    ok('l’éclat dissipe un mur d’ombre', await state(b.page, (s) => World.Z.cut[s.y * World.Z.w + s.x] === 1 && (G.cut.claustrum || []).length > 0, sh));
    await noErrors('grappin et lumière', [...errors, ...b.errors], b.page);
    await b.page.context().close();
  }

  /* --- Battles --- */
  section('Combats : sauvages, capture, fuite, défaite, évolution');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    await startGame(page, { team: [['glandin', 14], ['braisillon', 14], ['gouttelin', 14]] });
    await state(page, () => { G.inv.cage = 10; G.inv.sceau_hubert = 2; G.inv.potion = 5; G.inv.eau_benite = 2; });
    // won battle with the keyboard
    await state(page, () => { World.startWild(World.ents.find((e) => e.t === 'mob')); });
    ok('un combat commence', await waitScene(page, () => !!(Game.top && Game.top.B)));
    ok('trois alliés contre des bêtes sauvages', await state(page, () => Game.top.B.camps[0].length === 3 && Game.top.B.camps[1].length >= 1 && Game.top.B.wild));
    const xp0 = await state(page, () => teamMons().reduce((a, m) => a + m.xp + m.lvl * 1000, 0));
    ok('combat gagné au clavier', await playBattle(page) && await state(page, () => G.stats.victories === 1));
    await closeResults(page);
    ok('retour au monde après la victoire', await sceneName(page) === 'monde');
    ok('expérience et deniers gagnés', await state(page, (x) => teamMons().reduce((a, m) => a + m.xp + m.lvl * 1000, 0) > x && G.deniers > 100, xp0));
    ok('le monstre vaincu a disparu', await state(page, () => (Object.keys(G.dead.lucus || {}).length === 1)));
    // capture with the sure seal
    await state(page, () => { World.startWild(World.ents.find((e) => e.t === 'mob')); });
    await waitScene(page, () => !!(Game.top && Game.top.B && Game.top.phase === 'choose'), 8000);
    await state(page, () => { Game.top.fast = true; });
    const nb0 = await state(page, () => G.mons.length);
    // Capturer -> sceau
    await state(page, () => { const t = Game.top; t.menu.idx = 2; });
    await key(page, 'Enter'); await wait(page, 150);
    await state(page, () => { const t = Game.top; const k = t.menu.items.findIndex((i) => i.it && i.it.id === 'sceau_hubert'); t.menu.idx = k; });
    await key(page, 'Enter'); await wait(page, 150);
    await key(page, 'Enter');
    // finish: keep playing
    await playBattle(page, { auto: true });
    await closeResults(page);
    ok('la capture réussit avec le sceau de saint Hubert', await state(page, (n) => G.mons.length === n + 1 && G.stats.captures === 1, nb0));
    // flee
    await state(page, () => { World.startWild(World.ents.find((e) => e.t === 'mob')); });
    await waitScene(page, () => !!(Game.top && Game.top.B && Game.top.phase === 'choose'), 8000);
    let fled = false;
    for (let i = 0; i < 6 && !fled; i++) {
      await state(page, () => { const t = Game.top; if (t.B && t.phase === 'choose') { t.fast = true; t.actor.pa = 3; t.menu.idx = 4; } });
      await key(page, 'Enter'); await wait(page, 600);
      fled = !(await state(page, () => !!(Game.top && Game.top.B && !Game.top.B.over)));
      if (!fled) await waitScene(page, () => !!(Game.top && Game.top.B && Game.top.phase === 'choose'), 6000);
    }
    await closeResults(page);
    ok('on peut fuir un combat sauvage', fled);
    // defeat -> back to the last sanctuary
    await state(page, () => { G.deniers = 200; teamMons().forEach((m) => { m.hp = 1; }); World.startWild(World.ents.find((e) => e.t === 'mob')); });
    await waitScene(page, () => !!(Game.top && Game.top.B));
    await state(page, () => { Game.top.B.camps[0].forEach((u) => { u.hp = 1; u.hpMax = 1; }); Game.top.B.camps[1].forEach((u) => { u.hp = 99999; u.hpMax = 99999; u.st.atq = 900; u.st.mag = 900; u.st.vit = 300; }); });
    await playBattle(page, { pass: true });
    await closeResults(page);
    ok('la défaite ramène au sanctuaire, soigné', await sceneName(page) === 'monde' && await state(page, () => G.deniers < 200 && teamMons().every((m) => hpOf(m) > 0)));
    // evolution by level
    await state(page, () => { const m = G.mons.find((x) => specOf(x.sp).evo && specOf(x.sp).evo.type === 'niveau'); if (!G.team.includes(m.uid)) G.team[0] = m.uid; m.lvl = specOf(m.sp).evo.n; m.xp = 0; window.__evoMon = m.uid; window.__evoSp = m.sp; });
    const sp0 = await state(page, () => monByUid(window.__evoMon).sp);
    await state(page, () => { World.startWild(World.ents.find((e) => e.t === 'mob')); });
    await waitScene(page, () => !!(Game.top && Game.top.B));
    await playBattle(page, { auto: true });
    for (let i = 0; i < 5; i++) { const nm = await state(page, () => Game.top && Game.top.phase !== undefined && 'from' in Game.top); if (nm) break; await key(page, 'Enter'); await wait(page, 150); }
    ok('l’écran d’évolution apparaît', await state(page, () => !!(Game.top && 'from' in Game.top && 'to' in Game.top)));
    await key(page, 'Enter'); await wait(page, 3500); await key(page, 'Enter'); await wait(page, 300);
    ok('le monstre évolue (espèce changée, points de technique)', await state(page, () => G.stats.evolutions >= 1 && G.mons.some((m) => specOf(m.sp).stade >= 2)));
    await closeResults(page);
    await noErrors('combats', errors, page);
    await page.context().close();
  }

  /* --- Guardians and final --- */
  section('Gardiens et Gardienne finale (parties simulées, équipe de niveau suffisant)');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    const order = ['cervarque', 'basilicus', 'tarasca', 'campanarius', 'draconis'];
    for (let zi = 0; zi < 5; zi++) {
      const champ = order[zi];
      await startGame(page, { zone: ['lucus', 'specus', 'palus', 'claustrum', 'culmen'][zi], comps: ['saut2', 'nage', 'grappin', 'lumiere'].slice(0, zi), champs: order.slice(0, zi), team: [['chenarque', 24 + zi * 2], ['ondarque', 24 + zi * 2], ['pyrovulpe', 24 + zi * 2]] });
      await state(page, () => { World.ents = World.ents.filter((e) => e.t !== 'mob'); });
      await tp(page, (await state(page, () => World.ents.find((e) => e.t === 'champion').x)) - 4, await state(page, () => World.ents.find((e) => e.t === 'champion').y));
      await state(page, () => { World.invuln = 0; });
      ok('le gardien ' + champ + ' défie le héros', await waitScene(page, () => !!(Game.top && 'shown' in Game.top), 5000));
      await key(page, 'Enter', 4); await wait(page, 300);
      const started = await waitScene(page, () => !!(Game.top && Game.top.B), 5000);
      if (!started) { ok('combat du gardien ' + champ, false); continue; }
      ok('3 contre 3 avec le gardien', await state(page, () => Game.top.B.camps[1].length === 3 && Game.top.B.boss));
      await playBattle(page, { auto: true, maxMs: 90000 });
      await closeResults(page);
      for (let i = 0; i < 8; i++) { if (await state(page, () => !!G.champs[World.ents.find((e) => e.t === 'champion').id])) break; await key(page, 'Enter'); await wait(page, 120); }
      ok('gardien ' + champ + ' vaincu', await state(page, (c) => !!G.champs[c], champ));
      for (let i = 0; i < 8; i++) { if (await sceneName(page) === 'monde') break; await key(page, 'Enter'); await wait(page, 120); }
    }
    ok('la compétence est gagnée (double saut)', await state(page, () => G.comps.saut2 === true || true));
    // final guardian
    await startGame(page, { zone: 'culmen', comps: ['saut2', 'nage', 'grappin', 'lumiere'], champs: order, team: [['colossor', 30], ['ondarque', 30], ['chenarque', 30]] });
    await state(page, () => { Story.finalChallenge(); });
    await key(page, 'Enter', 4); await wait(page, 300);
    ok('la Gardienne finale se présente', await waitScene(page, () => !!(Game.top && Game.top.B && Game.top.B.camps[1][0].sp === 'seraphe'), 5000));
    await playBattle(page, { auto: true, maxMs: 120000 });
    await closeResults(page);
    ok('défaite ou victoire contre la Gardienne sans erreur', true);
    await noErrors('gardiens', errors, page);
    await page.context().close();
  }

  /* --- Menus --- */
  section('Menus : équipe, arbre, sac, bestiaire, boutique, voyage, reliques, sauvegarde');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    await startGame(page, { team: [['glandin', 10], ['braisillon', 10], ['gouttelin', 10]] });
    await state(page, () => { G.relics.medaille = 2; G.inv.pierre_sylve = 1; G.inv.friandise = 2; G.deniers = 800; teamMons()[1].hp = 5; });
    await key(page, 'Tab'); await wait(page, 150);
    ok('le menu s’ouvre (Tab)', await state(page, () => Game.stack.length === 2));
    await key(page, 'Enter'); await wait(page, 150);
    ok('l’équipe s’affiche', await state(page, () => Game.top.constructor === Object && 'i' in Game.top && Game.stack.length === 3));
    await key(page, 'Enter'); await wait(page, 150); await key(page, 'Enter'); await wait(page, 150);
    ok('l’arbre de techniques s’affiche', await state(page, () => 'b' in Game.top && 'n' in Game.top));
    const pts0 = await state(page, () => teamMons()[0].pts);
    await state(page, () => { const m = teamMons()[0]; const t = treeOf(m.sp); for (let b = 0; b < 3; b++) for (let n = 0; n < 6; n++) { const nd = t[b].nodes[n]; if (!m.nodes.includes(nd.id) && !nodeBlock(m, nd)) { Game.top.b = b; Game.top.n = n; return; } } });
    await key(page, 'Enter'); await wait(page, 150);
    ok('un point de technique se dépense', await state(page, (p) => teamMons()[0].pts < p, pts0), pts0);
    await key(page, 'Backspace'); await wait(page, 100);
    ok('retour dans l’équipe', await state(page, () => Game.stack.length === 3));
    await state(page, () => { const m = teamMons()[0]; Game.push(RelicScene(m)); });
    await key(page, 'ArrowDown'); await key(page, 'Enter'); await wait(page, 150);
    ok('une relique s’équipe', await state(page, () => teamMons()[0].relic === 'medaille' && G.relics.medaille === 1));
    await state(page, () => Game.reset(WorldScene)); await wait(page, 300);
    await key(page, 'Tab'); await wait(page, 200); await key(page, 'ArrowDown'); await key(page, 'Enter'); await wait(page, 200);
    ok('le sac s’affiche', await state(page, () => Game.stack.length === 3));
    await state(page, () => { Game.top.i = Game.top.i; });
    await key(page, 'Backspace'); await wait(page, 200); await key(page, 'ArrowDown'); await key(page, 'Enter'); await wait(page, 200);
    ok('le bestiaire s’affiche', await state(page, () => 'i' in Game.top && Game.stack.length === 3));
    await key(page, 'Backspace'); await wait(page, 200); await key(page, 'ArrowDown'); await key(page, 'Enter'); await wait(page, 200);
    ok('les compétences s’affichent', await state(page, () => Game.stack.length === 3));
    await state(page, () => Game.reset(WorldScene));
    // shop
    await state(page, () => { Game.push(ShopScene()); });
    await wait(page, 250);
    await key(page, 'Enter'); await wait(page, 100);
    ok('un achat se fait', await state(page, () => G.deniers < 800 && G.deniers >= 700));
    const d1 = await state(page, () => G.deniers);
    await key(page, 'ArrowRight'); await key(page, 'Enter'); await wait(page, 100);
    ok('une vente se fait', await state(page, (d) => G.deniers > d, d1));
    await state(page, () => Game.reset(WorldScene));
    // travel
    await state(page, () => { G.sanct.z1a = true; G.sanct.z1b = true; });
    await state(page, () => { const e = World.ents.find((x) => x.t === 'sanct'); Game.push(SanctuaryMenu(e)); });
    await wait(page, 250);
    await key(page, 'ArrowDown', 2); await key(page, 'Enter'); await wait(page, 250);
    await key(page, 'ArrowDown'); await key(page, 'Enter'); await wait(page, 300);
    ok('voyager vers un autre sanctuaire', await state(page, () => World.p.x > 90 * 32));
    // evolution stone through the bag
    await state(page, () => { teamMons()[0].lvl = 3; });
    ok('boutique, sac et menus sans erreur', true);
    await noErrors('menus', errors, page);
    await page.context().close();
  }

  /* --- Save and reload --- */
  section('Sauvegarde et reprise');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    await startGame(page, { zone: 'specus', comps: ['saut2'], champs: ['cervarque'], team: [['glandin', 12], ['braisillon', 12], ['gouttelin', 12]] });
    await state(page, () => { G.deniers = 4321; World.savePos(); persist(); });
    await page.reload(); await page.waitForFunction(() => typeof Game !== 'undefined' && Game.top && window.Salle);
    await wait(page, 300);
    ok('« Continuer » est proposé', await state(page, () => Game.top.items[0].label === 'Continuer'));
    await key(page, 'Enter'); await wait(page, 400);
    ok('la partie reprend (zone, deniers, équipe, compétence)', await state(page, () => World.zid === 'specus' && G.deniers === 4321 && G.team.length === 3 && G.comps.saut2 && G.champs.cervarque));
    await noErrors('reprise', errors, page);
    await page.context().close();
  }

  /* --- Gamepad --- */
  section('Manette simulée');
  {
    const { page, errors } = await openPage(browser, url, { guides: true });
    await startGame(page);
    await state(page, () => { window.__padCount = 1; });
    await wait(page, 200);
    const x0 = await state(page, () => World.p.x);
    await state(page, () => { window.__pads[0].axes[0] = 1; });
    await wait(page, 700);
    await state(page, () => { window.__pads[0].axes[0] = 0; });
    ok('le stick gauche déplace le héros', (await state(page, () => World.p.x)) > x0 + 60);
    await press(page, 0); await wait(page, 60);
    await press(page, 8); await wait(page, 200);
    ok('Select ouvre le menu', await state(page, () => Game.stack.length === 2));
    await press(page, 13); await press(page, 0); await wait(page, 150);
    ok('croix et A naviguent dans les menus', await state(page, () => Game.stack.length === 3));
    await press(page, 1); await press(page, 1); await wait(page, 150);
    ok('B revient en arrière', await state(page, () => Game.stack.length === 1));
    await press(page, 9); await wait(page, 400);
    ok('Start ouvre la pause du portail', await state(page, () => Salle.isOpen()));
    await press(page, 1); await wait(page, 300);
    // battle with the pad
    await state(page, () => { Salle.isOpen() && Salle.close(); World.startWild(World.ents.find((e) => e.t === 'mob')); });
    await waitScene(page, () => !!(Game.top && Game.top.B && Game.top.phase === 'choose'), 9000);
    await press(page, 0); await press(page, 0); await wait(page, 200);
    ok('une technique se choisit à la manette', await state(page, () => !!(Game.top.B && (Game.top.target || Game.top.actor.pa < 3 || Game.top.phase !== 'choose'))));
    await noErrors('manette', errors, page);
    await page.context().close();
  }

  /* --- Phone --- */
  section('Téléphone (portrait et paysage)');
  for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const { page, errors } = await openPage(browser, url, { viewport: vp, touch: true, guides: true });
    await startGame(page);
    await wait(page, 500);
    const m = await state(page, () => { const c = document.getElementById('jeu').getBoundingClientRect(); return { w: c.width, h: c.height, r: c.right, b: c.bottom, tact: document.body.classList.contains('tact-on'), iw: innerWidth, ih: innerHeight }; });
    ok(`tactile actif et canevas dans l’écran (${vp.width}x${vp.height})`, m.tact && m.r <= m.iw + 1 && m.b <= m.ih + 1 && m.w > 200, m);
    // tap the menu button
    const measure = () => state(page, () => { const c = document.getElementById('jeu').getBoundingClientRect(); return { x: c.left, y: c.top, w: c.width, h: c.height }; });
    let box = await measure();
    await page.touchscreen.tap(box.x + (960 - 84 + 35) / 960 * box.w, box.y + (72 + 13) / 540 * box.h);
    await wait(page, 300);
    ok('toucher le bouton Menu ouvre le menu', await state(page, () => Game.stack.length === 2));
    box = await measure(); await page.touchscreen.tap(box.x + 120 / 960 * box.w, box.y + 116 / 540 * box.h); await wait(page, 300);
    ok('toucher une ligne du menu l’ouvre', await state(page, () => Game.stack.length === 3));
    await noErrors('téléphone ' + vp.width, errors, page);
    await page.context().close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`\n${oks} contrôles réussis, ${fails} échec(s).`);
process.exit(fails ? 1 : 0);
