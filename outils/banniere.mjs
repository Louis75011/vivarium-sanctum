#!/usr/bin/env node
/*
 * Draws the share banner (img/partage.jpg, 1200x630) with the game's own art: monsters, forest and palette.
 * Usage: node outils/banniere.mjs
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage } from './base.mjs';

const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { viewport: { width: 1200, height: 630 } });
const data = await page.evaluate(() => {
  const cv = document.createElement('canvas');
  cv.width = 1200; cv.height = 630;
  const c = cv.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 520);
  sky.addColorStop(0, '#1d3b2d'); sky.addColorStop(0.55, '#3f7a52'); sky.addColorStop(1, '#d9c27a');
  c.fillStyle = sky; c.fillRect(0, 0, 1200, 630);
  // fireflies
  c.fillStyle = '#fff3b0';
  for (let i = 0; i < 60; i++) { c.globalAlpha = 0.35 + (i % 5) * 0.12; c.fillRect((i * 211) % 1200, (i * 137) % 420, 3, 3); }
  c.globalAlpha = 1;
  // trees in two layers
  const tree = (x, base, h, w, col, crown) => {
    c.fillStyle = col; c.fillRect(x - w / 2, base - h, w, h);
    c.fillStyle = crown; c.beginPath(); c.arc(x, base - h, w * 3.2, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(x - w * 2, base - h + w, w * 2.4, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(x + w * 2, base - h + w, w * 2.4, 0, 6.2832); c.fill();
  };
  [70, 240, 430, 640, 860, 1060, 1180].forEach((x, i) => tree(x, 500, 230 + (i % 3) * 40, 26, '#2a2216', '#245a38'));
  [150, 350, 560, 760, 960, 1120].forEach((x, i) => tree(x, 520, 170 + (i % 2) * 50, 34, '#1d170f', '#1a3f29'));
  // ground
  c.fillStyle = '#2f6b32'; c.fillRect(0, 520, 1200, 110);
  c.fillStyle = '#5ab04a'; c.fillRect(0, 520, 1200, 10);
  c.fillStyle = '#3b2a18'; c.fillRect(0, 550, 1200, 80);
  // the creatures
  [['glandin', 110, 560, 120], ['braisillon', 300, 565, 130], ['gouttelin', 500, 566, 126], ['faonet', 970, 566, 150], ['tortuette', 1130, 566, 100], ['chenarque', 740, 568, 210]].forEach(([id, x, y, h]) => drawMon(c, id, x, y, h, { t: 0.4 }));
  // title
  c.textAlign = 'left'; c.lineJoin = 'round';
  c.font = 'bold 104px Georgia, serif';
  c.lineWidth = 14; c.strokeStyle = '#0f1a12';
  c.strokeText('Vivarium Sanctum', 56, 140);
  c.fillStyle = '#f3dd8b'; c.fillText('Vivarium Sanctum', 56, 140);
  c.font = 'italic 44px Georgia, serif'; c.lineWidth = 9;
  c.strokeText('Silva Mirabilis', 62, 200); c.fillStyle = '#f4ebd9'; c.fillText('Silva Mirabilis', 62, 200);
  c.font = 'italic 30px Georgia, serif'; c.lineWidth = 7;
  ['Explorez, capturez, faites évoluer', 'et menez trois compagnons au combat'].forEach((t, i) => { c.strokeText(t, 64, 262 + i * 40); c.fillStyle = '#f4ebd9'; c.fillText(t, 64, 262 + i * 40); });
  c.strokeStyle = '#f3dd8b'; c.lineWidth = 8; c.strokeRect(14, 14, 1172, 602);
  return cv.toDataURL('image/jpeg', 0.9);
});
fs.mkdirSync(path.join(root, 'img'), { recursive: true });
fs.writeFileSync(path.join(root, 'img/partage.jpg'), Buffer.from(data.split(',')[1], 'base64'));
await browser.close();
server.close();
console.log(errors.length ? 'ERREURS ' + errors.join(' | ') : 'img/partage.jpg écrit');
