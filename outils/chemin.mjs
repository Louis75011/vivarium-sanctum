/* Debug: path (chain of cells) the search found to a goal. Usage: node outils/chemin.mjs zone x y [saut2,nage,...] */
import { charger } from './charger.mjs';
const [zone, gx, gy, abs] = process.argv.slice(2);
const { run, ctx } = charger(['donnees', 'moteur', 'niveaux', 'zones', 'outils/atteignable']);
ctx.__a = { zone, gx: +gx, gy: +gy, abs: (abs || '').split(',').filter(Boolean) };
console.log(run(`(function(){
  const Z = construireZone(__a.zone);
  const ab = {}; COMP_IDS.forEach(c => { ab[c] = __a.abs.includes(c); });
  const st = Z.ents.find(e => e.t === 'spawn' && e.id === 'depart');
  const parents = new Map();
  const seen = reachable(Z, [st.x, st.y], ab, parents);
  let k = __a.gx + ',' + __a.gy;
  if (!seen.has(k)) return 'non atteint';
  const chain = [];
  while (k) { chain.push(k); k = parents.get(k); }
  return chain.reverse().join(' > ');
})()`));
