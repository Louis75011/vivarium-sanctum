"use strict";

/* Pause menu of the hall, touch controls, canvas sizing, service worker, version and main loop. */

const GAME_VERSION = '1.0.2';

const canvas = document.getElementById('jeu');
const ctx2d = canvas.getContext('2d');
Inp.bind(canvas);

function fitCanvas() {
    const frame = document.getElementById('app-frame');
    const w = frame.clientWidth, h = frame.clientHeight;
    const k = Math.min(w / VW, h / VH);
    canvas.style.width = Math.max(120, Math.floor(VW * k)) + 'px';
    canvas.style.height = Math.max(68, Math.floor(VH * k)) + 'px';
}
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', () => setTimeout(fitCanvas, 120));

function showRecords() {
    const best = Salle.stat('Meilleur temps de l’aventure (s)', null);
    const rows = [
        ['Monstres capturés (record)', Salle.stat('Monstres capturés', 0) + ' / ' + Object.keys(MONSTERS).length],
        ['Aventures terminées', Salle.stat('Aventures terminées', 0)],
        ['Meilleur temps de l’aventure', best === null ? 'aucun' : formatTime(best)]
    ];
    if (G && G.started) {
        rows.unshift(['Partie en cours : temps', formatTime(G.play)], ['Partie en cours : gardiens', Object.keys(G.champs).length + ' / 5'], ['Partie en cours : bestiaire', caughtCount() + ' / ' + Object.keys(MONSTERS).length]);
    }
    return rows;
}

let titleScene = null;
loadGame();

Salle.init({
        rotation: true,
    id: 'vivarium-sanctum',
    music: true,
    sfx: true,
    onVolume: ({ music, sfx }) => { audio.musicVol = music; audio.sfxVol = sfx; },
    difficulty: true,
    onDifficulty: () => { },
    toggles: [{ label: 'Son', get: () => !audio.muted, set: (on) => audio.setMuted(!on) }],
    controls: CONTROLS,
    onPause: () => { Inp.block(true); },
    onResume: () => { Inp.block(false); Inp.clear(); },
    onTitle: () => { persist(); Game.reset(TitleScene()); },
    canTitle: () => !!Game.top && !(Game.top.isTitle),
    onLeave: () => { persist(); audio.shutdown(); },
    leaveWarning: 'Votre partie est sauvegardée aux sanctuaires et après chaque combat. Une exploration en cours sans repos peut être perdue.',
    canOpenByKey: () => !!Game.top && (Game.top === WorldScene || Game.top.isTitle),
    button: { top: '8px', left: '8px' },
    saveKeys: [SAVE_KEY, SOUND_KEY],
    records: showRecords,
    guide: guideSteps
});

Tactile.init({
    keys: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' },
    buttons: [
        { id: 'a', label: 'SAUT', code: 'Space' },
        { id: 'b', label: 'AGIR', code: 'KeyE' },
        { id: 'c', label: 'GRAPPIN', code: 'KeyG' },
        { id: 'd', label: 'ÉCLAT', code: 'KeyR', at: '1/1' }
    ],
    active: () => Game.top === WorldScene
});

window.addEventListener('pagehide', () => { if (Game.top === WorldScene) World.savePos(); persist(); audio.shutdown(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (Game.top === WorldScene) World.savePos(); persist(); } });

document.getElementById('app-version').textContent = 'Vivarium Sanctum v' + GAME_VERSION;
fitCanvas();

let lastT = performance.now();
function mainLoop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const paused = Salle.isOpen() || (window.SalleIntro && window.SalleIntro.active());
    if (!paused) {
        try { Game.update(dt); } catch (e) { console.error(e); window.__lastError = String(e && e.stack || e); }
    } else Inp.clear();
    try {
        ctx2d.clearRect(0, 0, VW, VH);
        Game.draw(ctx2d);
        UI.drawToasts(ctx2d, dt);
    } catch (e) { console.error(e); window.__lastError = String(e && e.stack || e); }
    requestAnimationFrame(mainLoop);
}
const title = TitleScene(); title.isTitle = true;
Game.reset(title);
Game.flush();
requestAnimationFrame(mainLoop);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}
