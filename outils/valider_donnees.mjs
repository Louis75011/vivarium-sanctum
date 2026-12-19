/*
 * Checks the data: 40 monsters, evolutions, trees, techniques, relics and wild groups all point to something that exists.
 * Usage: node outils/valider_donnees.mjs
 */
import { charger } from './charger.mjs';
const { run } = charger();
const out = run(`(function(){
  const err = [];
  const n = Object.keys(MONSTERS).length;
  if (n !== 40) err.push('Il faut 40 monstres, il y en a ' + n);
  const byEl = {};
  Object.values(MONSTERS).forEach(m => { byEl[m.el] = (byEl[m.el] || 0) + 1; });
  ELEM_IDS.forEach(e => { if (byEl[e] !== 8) err.push('Élément ' + e + ' : ' + byEl[e] + ' monstres'); });
  Object.values(MONSTERS).forEach(m => {
    if (!ELEMENTS[m.el]) err.push(m.id + ' : élément inconnu');
    if (m.evo) {
      if (!MONSTERS[m.evo.vers]) err.push(m.id + ' : évolution vers ' + m.evo.vers + ' inconnue');
      else if (MONSTERS[m.evo.vers].stade !== m.stade + 1) err.push(m.id + ' : stade de l’évolution incohérent');
      if (m.evo.type === 'objet' && !OBJETS[m.evo.item]) err.push(m.id + ' : objet d’évolution inconnu');
    } else if (m.stade < m.maxStade) err.push(m.id + ' : pas d’évolution alors qu’il y a un stade suivant');
    if (m.sig && !TECHS[m.sig]) err.push(m.id + ' : signature ' + m.sig + ' inconnue');
    if (!m.desc || /[—–]/.test(m.desc)) err.push(m.id + ' : description absente ou avec tiret long');
    const t = treeOf(m.id);
    if (t.length !== 3) err.push(m.id + ' : arbre incomplet');
    t.forEach(b => b.nodes.forEach(nd => { if (nd.kind === 'T' && !TECHS[nd.tech]) err.push(m.id + ' : technique ' + nd.tech + ' inconnue'); }));
    monsterTechs(newMonster(m.id, 30, { auto: true })).forEach(id => { if (!TECHS[id]) err.push(m.id + ' : ' + id + ' absent'); });
  });
  Object.values(GARDIENS).forEach(g => g.techs.forEach(id => { if (!TECHS[id]) err.push(g.id + ' : technique ' + id + ' inconnue'); }));
  Object.values(TECHS).forEach(t => { if (/[—–]/.test(t.nom + t.desc)) err.push(t.id + ' : tiret long'); });
  Object.values(RELIQUES).forEach(r => { if (!r.desc) err.push(r.id + ' sans description'); });
  const seen = new Set();
  ZONES.forEach(z => {
    z.stock.forEach(id => { if (!OBJETS[id] && !RELIQUES[id]) err.push(z.id + ' : article ' + id + ' inconnu'); });
    z.groupes.concat([z.secret]).forEach(g => g.forEach(([id]) => { if (!MONSTERS[id]) err.push(z.id + ' : monstre ' + id + ' inconnu'); seen.add(id); }));
    z.gardes.forEach(id => seen.add(id));
    if (!GARDIENS[z.champion]) err.push(z.id + ' : champion inconnu');
  });
  Object.keys(MONSTERS).forEach(id => { if (!seen.has(id)) err.push('Monstre jamais rencontré dans la nature : ' + id); });
  return { err, n, byEl, techs: Object.keys(TECHS).length };
})()`);
console.log(`${out.n} monstres, ${out.techs} techniques, éléments :`, JSON.stringify(out.byEl));
if (out.err.length) { console.log('ERREURS :\n' + out.err.join('\n')); process.exit(1); }
console.log('Données cohérentes.');
