"use strict";

/* Story flow: beginning, guardians, ending, and the people met on the way. */

const CHAMP_RELIC = { cervarque: 'amulette_sylve', basilicus: 'amulette_roc', tarasca: 'amulette_onde', campanarius: 'amulette_eclair', draconis: 'amulette_flamme' };
const CHAMP_WORDS = {
    cervarque: { intro: ['Le Grand Cerf lève sa ramure, et la clairière retient son souffle.', 'Il ne vous hait pas : il défend la porte du Sud, comme on le lui a demandé il y a mille ans.'], outro: 'Le cerf baisse ses bois. Quelque chose d’ancien se détend dans la clairière.' },
    basilicus: { intro: ['Dans les ténèbres de la caverne, deux yeux rouges s’allument.', 'Le Basilic, gardien de la pierre, déploie sa crête : « Qui trouble le sommeil des profondeurs ? »'], outro: 'Le Basilic ferme les yeux. La pierre elle-même semble respirer plus doucement.' },
    tarasca: { intro: ['Le marais bouillonne : une carapace hérissée de piques émerge des eaux troubles.', 'La Tarasque, vieille comme les légendes du Sud, n’a jamais cédé le passage à personne.'], outro: 'La Tarasque s’enfonce dans la vase, apaisée. Les brumes du marais se lèvent.' },
    campanarius: { intro: ['Une cloche de bronze, haute comme deux hommes, pend au milieu du cloître et se met à sonner toute seule.', 'Le Carillonneur ne parle pas : il tinte, et chaque coup fait vibrer vos os.'], outro: 'Le dernier coup de cloche s’éteint doucement. Le cloître retrouve son silence de prière.' },
    draconis: { intro: ['Au sommet, le vent hurle autour d’un dragon rouge étendu sur la roche.', 'Draconis ouvre un œil, puis l’autre : « Voyons si le Vivarium choisit encore bien ses gardiens. »'], outro: 'Le dragon replie ses ailes et incline la tête : « Allez. La Gardienne vous attend derrière cette porte. »' }
};

const Story = {
    newGame() {
        resetSave();
        Game.reset(StoryScene(TEXTES.intro, () => Story.begin(), 'foret'));
    },
    begin() {
        G.flags.starter = false;
        World.load('lucus', 'depart');
        Game.reset(WorldScene);
        Game.push(Dialogue('Abbé Benoît', [
            'Bienvenue au Vivarium, mon enfant. Les bêtes de la forêt sont nos hôtes, jamais nos ennemies : il suffit de les comprendre.',
            'Cinq gardiens veillent sur les cinq domaines. Ils se sont troublés ; la Gardienne du Sommet ne répond plus.',
            'Prenez un compagnon, apprenez à lui faire confiance, puis suivez le chemin vers l’est. Que Dieu vous garde.'
        ], { then: () => Game.push(Dialogue('Professeur Quercus', [
            'Ah, vous voilà ! Je suis le Professeur Quercus : je classe les bêtes de cette forêt depuis trente ans, et je n’ai pas fini.',
            'J’ai là trois cages d’osier. Une bête de chêne, une de braise, une d’eau claire. Choisissez, et soyez bon pour elle.'
        ], { then: () => Game.push(StarterScene()) })) }));
    },
    resume() {
        const at = (G.px !== null && G.py !== null && G.zone && ZONE_INDEX[G.zone] !== undefined) ? { x: G.px, y: G.py } : null;
        if (at) World.load(G.zone, null, at); else World.load(G.last.zone, null, { x: G.last.x, y: G.last.y });
        Game.reset(WorldScene);
    },
    championIntro(e, cb) {
        const w = CHAMP_WORDS[e.id];
        Game.push(Dialogue(specOf(e.id).nom, w.intro, { then: cb }));
    },
    championOutro(e, z) {
        const lines = [CHAMP_WORDS[e.id].outro];
        const cp = z.comp ? COMPETENCES[z.comp] : null;
        if (cp && !G.comps[z.comp]) {
            G.comps[z.comp] = true;
            lines.push('Vous recevez : ' + cp.objet + ' ! Compétence : ' + cp.nom + ' (' + cp.touche + ').');
            lines.push(cp.desc + ' Des chemins déjà croisés vous sont peut-être ouverts, dans les domaines précédents.');
        }
        const rel = CHAMP_RELIC[e.id];
        if (rel) { G.relics[rel] = (G.relics[rel] || 0) + 1; lines.push('Le gardien vous laisse aussi : ' + RELIQUES[rel].nom + '.'); }
        audio.sfx('niveau');
        persist();
        Game.push(Dialogue('', lines, { then: () => { UI.toast('Gardien vaincu : ' + specOf(e.id).nom); persist(); } }));
    },
    finalChallenge() {
        const dm = DIFFICULTES[Salle.difficulty()] || DIFFICULTES.normal;
        Game.push(Dialogue('La Gardienne', [
            'Une salle blanche, des colonnes de lumière. Six ailes se déploient lentement.',
            '« Vous avez traversé mes cinq domaines, petit voyageur. Il me reste à savoir si la douceur que vous leur avez montrée tient devant la force. »'
        ], { then: () => {
            const lvl = GARDIENNE_NIV + dm.niv;
            const foes = [{ sp: 'seraphe', lvl, nodes: [], relic: null, hp: null, pts: 0, lien: 0, uid: 'boss' }, monsterFor('colossor', lvl - 3), monsterFor('cendrophenix', lvl - 3)];
            Combat.start({
                foes, wild: false, boss: true, zone: 4, label: 'La Gardienne du Sanctuaire', bossId: 'seraphe',
                done(res) {
                    if (res.over === 'win') { G.final = true; Story.ending(); } else World.afterBattle(res);
                }
            });
        } }));
    },
    ending() {
        const first = !G.fin;
        G.fin = true;
        if (first) { Salle.best('Meilleur temps de l’aventure (s)', Math.round(G.play), 'min'); }
        Salle.best('Monstres capturés', caughtCount(), 'max');
        Salle.add('Aventures terminées', first ? 1 : 0);
        persist();
        Game.push(StoryScene(TEXTES.fin, () => Game.reset(EndScene()), 'sommet'));
    }
};

function EndScene() {
    const S = { t: 0, i: 0 };
    audio.music('victoire');
    S.update = function (dt) { S.t += dt; };
    const items = [
        { label: 'Poursuivre l’exploration', fn: () => { Game.reset(WorldScene); } },
        { label: 'Retour au titre', fn: () => { persist(); Game.reset(TitleScene()); } }
    ];
    S.act = function (a) {
        if (a === 'up' || a === 'down') { S.i = UI.nav(a, S.i, items.length, 1); audio.sfx('curseur'); }
        else if (a === 'ok') { audio.sfx('valide'); items[S.i].fn(); }
    };
    S.draw = function (c) {
        drawBackground(c, 'sommet', S.t * 20, 0, S.t, VW, VH);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, VW, VH);
        UI.text(c, 'Omnis creatura Dei bona', VW / 2, 90, { size: 40, bold: true, align: 'center', col: '#f6e7a3' });
        UI.text(c, 'Le Vivarium retrouve la paix.', VW / 2, 128, { size: 20, align: 'center', col: '#dfe9c0' });
        UI.panel(c, VW / 2 - 250, 156, 500, 200);
        const rows = [['Temps de jeu', formatTime(G.play)], ['Monstres capturés', caughtCount() + ' / ' + Object.keys(MONSTERS).length], ['Niveau le plus haut', String(Math.max(1, ...G.mons.map(m => m.lvl)))], ['Combats', String(G.stats.battles)], ['Évolutions', String(G.stats.evolutions)], ['Chutes', String(G.stats.falls)]];
        rows.forEach((r, k) => { UI.text(c, r[0], VW / 2 - 220, 190 + k * 28, { size: 16, col: '#c9bf9a' }); UI.text(c, r[1], VW / 2 + 220, 190 + k * 28, { size: 16, align: 'right' }); });
        items.forEach((it, k) => UI.button(c, it.label, VW / 2 - 150, 384 + k * 50, 300, 40, { sel: k === S.i, fn: () => { S.i = k; audio.sfx('valide'); it.fn(); } }));
        const team = teamMons();
        team.forEach((m, k) => drawMon(c, m.sp, 200 + k * 280, 500, 70, { t: S.t, seed: k, dir: k % 2 ? -1 : 1 }));
    };
    return S;
}

/* ---------- The people met on the way ---------- */
function npcTalk(e) {
    const done = Object.keys(G.champs).length;
    switch (e.id) {
        case 'abbe': {
            const hints = [
                'Le Cerf du Bois Vert garde la porte du Sud. Soignez-vous au sanctuaire avant de l’affronter.',
                'Dans la caverne, certaines eaux ne se passent qu’à la nage, et certains murs d’ombre ne cèdent qu’à la lumière.',
                'Le marais est traître. Cherchez des anneaux : un bon pasteur sait toujours s’accrocher.',
                'Le cloître cache bien des murs d’ombre. Votre cierge de veillée les dissipera.',
                'Le Sommet est tout près. La Gardienne vous attend derrière la porte du dragon.',
                'Toute créature de Dieu est bonne, mon enfant. Allez, la forêt est à vous.'
            ];
            healAll(); persist();
            speak('Abbé Benoît', [hints[Math.min(done, 5)], 'Je vous bénis, vous et vos compagnons : vos forces sont rétablies.']);
            break;
        }
        case 'prof': {
            if (!G.flags.starter) { Game.push(StarterScene()); break; }
            const ready = G.mons.filter(m => evolutionPossible(m, G.inv));
            if (ready.length) speak('Professeur Quercus', [specOf(ready[0].sp).nom + ' est prêt à évoluer ! Ouvrez l’équipe (Tab), choisissez-le, puis « Évoluer ».']);
            else speak('Professeur Quercus', ['Conseil du jour : un monstre affaibli se capture bien mieux. Frappez, puis lancez une cage (2 PA).', 'Et n’oubliez pas l’arbre de techniques : chaque niveau donne un point à dépenser.', 'Certaines évolutions demandent un niveau, d’autres un lien d’amitié, d’autres une pierre. Le bestiaire vous le dit.']);
            break;
        }
        case 'moguel':
            speak('Frère Moguel', ['Moguel, marchand ambulant, pour vous servir ! Mes cages sont bénies, mes potions aussi.'], () => Game.push(ShopScene()));
            break;
        case 'clara': {
            healAll(); persist(); audio.sfx('heal');
            speak('Sœur Clara', ['Venez, venez, que je regarde vos bêtes. Un peu d’huile, une prière, et voilà.', 'Vos compagnons sont comme neufs.']);
            break;
        }
        case 'marius': {
            const lines = ['Frère Marius, plombier du monastère. Le cloître fuit de partout, mais la foi tient bon !'];
            if (!G.flags.marius) { G.flags.marius = true; giveItem('grande_potion', 1); lines.push('Tenez, une grande potion : elle traînait dans mon seau.'); }
            speak('Frère Marius', lines);
            break;
        }
        case 'luigi': {
            const lines = ['Frère Luigi, son frère, et son ombre aussi. On répare la gouttière de la chapelle depuis l’an mil.'];
            if (!G.flags.luigi) { G.flags.luigi = true; giveItem('cage', 3); lines.push('Prenez ces cages d’osier : elles servent mieux qu’à rester dans mon atelier.'); }
            speak('Frère Luigi', lines);
            break;
        }
    }
}
