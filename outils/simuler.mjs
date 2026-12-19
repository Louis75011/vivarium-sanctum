/*
 * Simulated battles: our team (three monsters, tree points spent by the rule of the game) plays with the AI against
 * every guardian (with its two sentinels) and the final Guardian, many times, at three levels around the expected one.
 * Usage: node outils/simuler.mjs [parties par combat = 60] [difficulté = normal]
 */
import { charger } from './charger.mjs';
const N = Number(process.argv[2]) || 60;
const DIFF = process.argv[3] || 'normal';
const { run } = charger();

const rapport = run(`(function(N, DIFF){
  const out = [];
  const TEAM_DEFS = [
    ['cervarque', ['glandin', 'braisillon', 'gouttelin']],
    ['basilicus', ['herisylve', 'gouttelin', 'ignares']],
    ['tarasca', ['felivolt', 'herisylve', 'galetor']],
    ['campanarius', ['chenarque', 'pyrovulpe', 'ondarque']],
    ['draconis', ['ondarque', 'pantorage', 'chenarque']],
    ['seraphe', ['colossor', 'ondarque', 'chenarque']]
  ];
  TEAM_DEFS.forEach(([g, team]) => {
    const zi = ZONES.findIndex(z => z.champion === g);
    const gl = zi >= 0 ? ZONES[zi].champNiv : GARDIENNE_NIV;
    const cells = [];
    [-2, -1, 0].forEach(off => {
      const lvl = Math.min(LEVEL_CAP, gl + off);
      let wins = 0, rounds = 0, left = 0;
      for (let k = 0; k < N; k++) {
        const rng = mulberry32(1000 + k);
        const mons = team.map(sp => { const m = newMonster(sp, lvl, { auto: true }); m.hp = null; return m; });
        const foes = [{ sp: g, lvl: gl, nodes: [], relic: null, hp: null }];
        const gardes = zi >= 0 ? ZONES[zi].gardes : ['colossor', 'cendrophenix'];
        gardes.forEach(id => { const m = newMonster(id, gl - 3, { auto: true }); m.hp = null; foes.push(m); });
        const B = createBattle({ player: mons, foes, wild: false, boss: true, inv: {}, diff: DIFF, rng });
        const res = autoBattle(B, 600);
        if (res === 'win') { wins++; left += B.camps[0].reduce((a, u) => a + u.hp / u.hpMax, 0) / 3; }
        rounds += B.round;
      }
      cells.push('L' + lvl + ' : ' + String(wins).padStart(2) + '/' + N + ' (' + (rounds / N).toFixed(0) + ' tours, ' + (wins ? (left / wins * 100).toFixed(0) : 0) + ' % PV)');
    });
    out.push(g.padEnd(12) + ' (L' + gl + ')  ' + cells.join('   '));
  });
  ZONES.forEach(z => {
    let wins = 0, rounds = 0;
    const bases = [['glandin', 'braisillon', 'gouttelin'], ['herisylve', 'ignares', 'loutrion'], ['herisylve', 'ignares', 'galetor'], ['chenarque', 'pyrovulpe', 'ondarque'], ['chenarque', 'pyrovulpe', 'ondarque']][z.idx];
    for (let k = 0; k < N; k++) {
      const rng = mulberry32(500 + k);
      const lvl = Math.round((z.niv[0] + z.niv[1]) / 2);
      const mons = bases.map(sp => { const m = newMonster(sp, lvl, { auto: true }); m.hp = null; return m; });
      const grp = z.groupes[Math.floor(rng() * z.groupes.length)];
      const foes = grp.map(([id, a, b]) => { const m = newMonster(id, a + Math.floor(rng() * (b - a + 1)), { auto: true }); m.hp = null; return m; });
      const B = createBattle({ player: mons, foes, wild: true, inv: {}, diff: DIFF, rng });
      if (autoBattle(B, 600) === 'win') wins++;
      rounds += B.round;
    }
    out.push('sauvage ' + z.id.padEnd(10) + ' : ' + wins + '/' + N + ', ' + (rounds / N).toFixed(0) + ' tours');
  });
  return out;
})(${N}, '${DIFF}')`);
console.log(rapport.join('\n'));
