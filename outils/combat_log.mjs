/*
 * Prints the log of one simulated battle, to understand the balance.
 * Usage: node outils/combat_log.mjs <guardian> <level> <sp1,sp2,sp3> [seed]
 */
import { charger } from './charger.mjs';
const [g, lvl, team, seed] = [process.argv[2] || 'seraphe', Number(process.argv[3]) || 30, (process.argv[4] || 'colossor,ondarque,chenarque').split(','), Number(process.argv[5]) || 1];
const { run, ctx } = charger();
ctx.__a = { g, lvl, team, seed };
const out = run(`(function(){
  const { g, lvl, team, seed } = __a;
  const zi = ZONES.findIndex(z => z.champion === g);
  const gl = zi >= 0 ? ZONES[zi].champNiv : GARDIENNE_NIV;
  const rng = mulberry32(seed);
  const mons = team.map(sp => { const m = newMonster(sp, lvl, { auto: true }); m.hp = null; return m; });
  const foes = [{ sp: g, lvl: gl, nodes: [], relic: null, hp: null }];
  const gardes = zi >= 0 ? ZONES[zi].gardes : ['colossor', 'cendrophenix'];
  gardes.forEach(id => { const m = newMonster(id, gl - 3, { auto: true }); m.hp = null; foes.push(m); });
  const B = createBattle({ player: mons, foes, wild: false, boss: true, inv: {}, diff: 'normal', rng });
  const lines = B.units.map(u => u.nom + ' L' + u.lvl + ' pv ' + u.hpMax + ' atq ' + Math.round(u.st.atq) + ' def ' + Math.round(u.st.def) + ' mag ' + Math.round(u.st.mag) + ' vit ' + Math.round(u.st.vit) + ' techs ' + u.techs.join(','));
  const res = autoBattle(B, 300);
  return lines.concat(B.log, ['=> ' + res + ' en ' + B.round + ' tours', B.units.map(u => u.nom + ':' + u.hp + '/' + u.hpMax).join(' ')]);
})()`);
console.log(out.join('\n'));
