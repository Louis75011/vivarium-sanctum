/* Helpers to put the page in a known state without playing the introduction. */
export async function startGame(page, { zone = 'lucus', comps = [], team = [['glandin', 6], ['braisillon', 6], ['gouttelin', 6]], champs = [], at = null, level = null } = {}) {
  await page.evaluate(({ zone, comps, team, champs, at, level }) => {
    resetSave();
    G.started = true; G.flags.starter = true;
    team.forEach(([sp, lvl]) => { const m = giveMonster(sp, level || lvl, { auto: true }); m.pts = 3; });
    comps.forEach(c => { G.comps[c] = true; });
    champs.forEach(c => { G.champs[c] = true; });
    World.load(zone, null, at);
    Game.reset(WorldScene);
    Game.flush();
  }, { zone, comps, team, champs, at, level });
  await page.waitForTimeout(150);
}
export const sceneName = (page) => page.evaluate(() => Game.top && (Game.top.B ? 'combat' : Game.top === WorldScene ? 'monde' : Game.top.isTitle ? 'titre' : 'autre'));
