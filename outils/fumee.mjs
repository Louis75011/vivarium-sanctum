/* First look: loads the page, reports errors, saves a screenshot of the title screen. Usage: node outils/fumee.mjs [capture.png] */
import { startServer, launch, openPage } from './base.mjs';
const out = process.argv[2];
const { server, url } = await startServer();
const browser = await launch();
try {
  const { page, errors } = await openPage(browser, url);
  await page.waitForTimeout(800);
  if (out) await page.screenshot({ path: out });
  const state = await page.evaluate(() => ({ top: Game.top && Game.top.isTitle, err: window.__lastError || null }));
  console.log(JSON.stringify(state), 'erreurs:', errors.length ? errors : 'aucune');
} finally { await browser.close(); server.close(); }
