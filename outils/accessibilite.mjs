/*
 * Reachability of every zone, with the abilities the hero has at that point of the adventure (breadth-first search over the
 * very same physics as the game): spawn to exit, sanctuaries, guardian, chests, shortcuts. For each goal that needs an ability,
 * it must be reachable with it and NOT reachable without it.
 * Usage: node outils/accessibilite.mjs [zone id] [--ascii]
 */
import { charger } from './charger.mjs';
const arg = process.argv.slice(2);
const only = arg.find(a => !a.startsWith('--'));
const ascii = arg.includes('--ascii');
const { run, ctx } = charger(["donnees", "moteur", "niveaux", "zones", "outils/atteignable"]);
ctx.__only = only || null;
ctx.__ascii = ascii;

const rapport = run(`(function(){
  const out = [];
  let bad = 0;
  const COMPS = COMP_IDS.slice();
  ZONES.forEach((zd, zi) => {
    if (__only && zd.id !== __only) return;
    const Z = construireZone(zd.id);
    const start = Z.ents.find(e => e.t === 'spawn' && e.id === 'depart');
    const sc = [start.x, start.y];
    const have = {};
    COMPS.forEach((c, i) => { have[c] = i < zi; });          // abilities earned before this zone
    const all = {}; COMPS.forEach(c => { all[c] = true; });
    const t0 = Date.now();
    const seenNow = reachable(Z, sc, have);
    const seenAll = reachable(Z, sc, all);
    const ok = (seen, g) => seen.has(g.x + ',' + g.y);
    out.push('== ' + zd.nom + ' (' + Z.w + 'x' + Z.h + ', ' + seenNow.size + ' cases avec ' + (COMPS.filter(c => have[c]).join('+') || 'rien') + ', ' + seenAll.size + ' avec tout, ' + (Date.now() - t0) + ' ms)');
    Z.notes.forEach(g => {
      const need = g.req;
      const withNow = ok(seenNow, g), withAll = ok(seenAll, g);
      let line = '  ' + g.name.padEnd(34) + ' (' + g.x + ',' + g.y + ') ' + (need.length ? '[' + need.join('+') + ']' : '[libre]');
      // what the hero has now (before the zone) / at the end of the game
      if (g.when === 'now') { if (!withNow) { line += '  INACCESSIBLE avec ' + Object.keys(have).filter(c => have[c]).join('+'); bad++; } else line += '  ok'; }
      else if (!need.length) { if (!withNow) { line += '  INACCESSIBLE sans rien de plus'; bad++; } else line += '  ok'; }
      else {
        // needs an ability: reachable with everything, not reachable without it
        const without = {}; COMPS.forEach(c => { without[c] = !need.includes(c); });
        if (!withAll) { line += '  INACCESSIBLE avec tout'; bad++; }
        else {
          const seenWithout = reachable(Z, sc, without);
          if (ok(seenWithout, g)) { line += '  ACCESSIBLE sans ' + need.join('+'); bad++; } else line += '  ok (fermé sans)';
        }
      }
      out.push(line);
    });
    if (__ascii) {
      const rows = [];
      for (let y = 0; y < Z.h; y++) {
        let s = '';
        for (let x = 0; x < Z.w; x++) {
          const t = Z.get(x, y);
          let c = ' ';
          if (t === TILE.SOL) c = '#'; else if (t === TILE.PLAT) c = '='; else if (t === TILE.EAU) c = '~'; else if (t === TILE.PIQUES) c = '^'; else if (t === TILE.OMBRE) c = 'O'; else if (t === TILE.ANNEAU) c = 'o';
          if (c === ' ' && seenAll.has(x + ',' + y)) c = '.';
          s += c;
        }
        rows.push(s);
      }
      Z.ents.forEach(e => { if (e.y >= 0 && e.y < Z.h) { const r = rows[e.y]; rows[e.y] = r.slice(0, e.x) + ({ spawn: 'S', porte: 'D', sanct: '+', coffre: 'c', mob: 'm', champion: 'B', pnj: 'p', panneau: 't' }[e.t] || '?') + r.slice(e.x + 1); } });
      out.push(rows.map((r, i) => String(i).padStart(2) + ' ' + r).join('\\n'));
    }
  });
  out.push(bad ? bad + ' PROBLÈME(S)' : 'Tout est accessible comme prévu.');
  return { out, bad };
})()`);
console.log(rapport.out.join('\n'));
if (rapport.bad) process.exitCode = 1;
