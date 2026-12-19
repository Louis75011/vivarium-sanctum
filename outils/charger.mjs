/*
 * Loads the rules of the game (no DOM) into a plain Node context, like the page does with its scripts.
 * Usage: const { run } = charger(['donnees', 'moteur']); run('MONSTERS')
 */
import vm from 'vm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function charger(fichiers = ['donnees', 'moteur']) {
  const ctx = vm.createContext({ console, Math, Date, Object, Array, JSON, Number, String, Set, Map, Float32Array, Int16Array, Uint8Array });
  fichiers.forEach((f) => {
    const file = path.join(root, f.includes("/") ? f + ".js" : "js/" + f + ".js");
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  });
  return { ctx, run: (code) => vm.runInContext(code, ctx) };
}
