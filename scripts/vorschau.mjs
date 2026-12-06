// Handy-Vorschau hochladen (Hannes 24.11.: WLAN-Link scheitert an der Firmen-Firewall).
// Baut das Spiel und legt den Stand von dist/ als einzigen Commit auf den Zweig gh-pages
// von winterhof-vorschau. Feste Adresse: https://bauerjohannes2-max.github.io/winterhof-vorschau/
// Entsch. 87: Ausschließlich in der Handy-Vorschau wird einmalig je neuer Version eine strukturierte
// Schau-Wiese (Asset-Zoo) angelegt, damit Hannes jedes Objekt & alle Proportionen direkt sehen kann.
// Live-Spiel (winterhof / main) bleibt 100 % unverändert!
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = 'https://github.com/bauerjohannes2-max/winterhof-vorschau.git';
const URL = 'https://bauerjohannes2-max.github.io/winterhof-vorschau/';
const root = process.cwd();
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: 'inherit', shell: false });
const out = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8' }).trim();

export function buildZooState(content, nowMs) {
  const s = content.start;
  const sizes = content.sizes;
  const objects = [];
  const used = new Set();

  const occupy = (label, type, gx, gy) => {
    const sz = sizes[type];
    if (!sz) throw new Error(`Schau-Wiese: Größe fehlt für ${type}`);
    const w = sz.w ?? 1, h = sz.h ?? 1;
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const key = `${gx + dx},${gy + dy}`;
        if (used.has(key)) throw new Error(`Schau-Wiese Kollision bei ${label} (${type}) auf (${gx + dx},${gy + dy})`);
        used.add(key);
      }
    }
  };

  // Hofplatz & Zufahrt blockieren
  const surf = content.map.surface;
  const org = content.map.origin;
  for (let r = 0; r < surf.length; r++) {
    for (let c = 0; c < surf[r].length; c++) {
      if (surf[r][c] !== '.') used.add(`${org.gx + c},${org.gy + r}`);
    }
  }

  // 1. Echter Start-Hof in der Mitte (unverändert zum Prüfen des Spielstarts)
  for (const o of s.objects) {
    occupy(o.id, o.type, o.gx, o.gy);
    const base = { id: o.id, type: o.type, gx: o.gx, gy: o.gy };
    if (o.kind === 'field') {
      const crop = o.crop ?? null;
      const grow = crop ? content.items[crop]?.growTime ?? 0 : 0;
      objects.push({ ...base, kind: 'field', crop, plantedAt: o.ripe ? nowMs - grow * 1000 : nowMs });
    } else if (o.kind === 'pen') {
      objects.push({
        ...base, kind: 'pen',
        animals: (o.animals ?? []).map((a) => ({ id: a.id, nick: a.nick, state: a.ready ? 'ready' : 'hungry', readyAt: nowMs, lastPet: 0 }))
      });
    } else if (o.kind === 'station') {
      objects.push({ ...base, kind: 'station', wrapped: false, queue: [], ready: [], craftedCount: 0 });
    } else {
      objects.push({ ...base, kind: o.kind });
    }
  }

  // 2. Strukturierte Schau-Wiese (oben & links neben dem Start-Hof, streng außerhalb von -1..10)
  let seq = 1;
  const addZoo = (obj, fixedId = null) => {
    const id = fixedId ?? `zoo_${seq++}_${obj.type}`;
    occupy(id, obj.type, obj.gx, obj.gy);
    objects.push({ id, ...obj });
  };

  // Reihe 1 (gy=-12): Gebäude & Werkstätten
  const row1Stations = [
    ['chalet', 'prop', -12],
    ['bakery', 'station', -8],
    ['teahouse', 'station', -5],
    ['patisserie', 'station', -2],
    ['gift_workshop', 'station', 1],
    ['wreath_shop', 'station', 4],
    ['apple_stand', 'station', 7],
    ['almond_hut', 'station', 10],
    ['wichtel_post', 'station', 13]
  ];
  for (const [type, kind, gx] of row1Stations) {
    if (kind === 'station') addZoo({ kind: 'station', type, gx, gy: -12, wrapped: false, queue: [], ready: [], craftedCount: 0 });
    else addZoo({ kind: 'prop', type, gx, gy: -12 });
  }

  // Reihe 2 (gy=-9): restliche Gebäude, Wahrzeichen, Hof-Objekte & Felder
  addZoo({ kind: 'station', type: 'toy_workshop', gx: -12, gy: -9, wrapped: false, queue: [], ready: [], craftedCount: 0 });
  addZoo({ kind: 'prop', type: 'farmStand', gx: -9, gy: -9 });
  addZoo({ kind: 'prop', type: 'christmasTree', gx: -6, gy: -9 });
  addZoo({ kind: 'prop', type: 'wishlistBoard', gx: -3, gy: -9 });
  addZoo({ kind: 'prop', type: 'sleigh', gx: 0, gy: -9 });
  addZoo({ kind: 'prop', type: 'mailbox', gx: 3, gy: -9 });
  addZoo({ kind: 'prop', type: 'dailyChest', gx: 5, gy: -9 });

  const zooCrops = [
    [null, 0], ['wheat', 1], ['berries', 1], ['matcha', 1], ['cocoa', 0.5], ['candycane', 1], ['oranges', 1], ['spices', 1]
  ];
  zooCrops.forEach(([crop, frac], i) => {
    const grow = crop ? (content.items[crop]?.growTime ?? 60) * 1000 : 0;
    addZoo({ kind: 'field', type: 'field', gx: 7 + i, gy: -9, crop, plantedAt: crop ? nowMs - Math.round(grow * frac) : nowMs });
  });

  // Reihe 3 (gy=-6): Alle 5 Gehege mit Tieren in allen Zuständen
  const zooPens = [
    ['chicken_pen', -12, 6],
    ['owl_pen', -8, 6],
    ['sheep_pen', -4, 6],
    ['reindeer_pen', 1, 4],
    ['donkey_pen', 6, 4]
  ];
  const stOrder = ['ready', 'producing', 'hungry', 'ready', 'producing', 'hungry'];
  for (const [type, gx, count] of zooPens) {
    const animals = Array.from({ length: count }, (_, idx) => {
      const state = stOrder[idx % stOrder.length];
      return {
        id: `za_${seq}_${idx}`,
        nick: `Schau ${idx + 1}`,
        state,
        readyAt: state === 'producing' ? nowMs + 120_000 : nowMs,
        lastPet: 0
      };
    });
    addZoo({ kind: 'pen', type, gx, gy: -6, animals });
  }

  // Reihe 4 (links neben Start-Hof, gx=-13..-2): Dekos (inkl. beide Tannen-Varianten) & Wegplatten
  addZoo({ kind: 'deco', type: 'pine', gx: -13, gy: 0 }, 'zoo_v_pine_2');
  addZoo({ kind: 'deco', type: 'pine', gx: -12, gy: 0 }, 'zoo_v_pine_1');
  const rowDeco1 = [['pine_large', -10], ['snowman', -7], ['lantern', -5], ['giftpile', -3]];
  for (const [type, gx] of rowDeco1) addZoo({ kind: 'deco', type, gx, gy: 0 });
  const rowDeco2 = [['light_reindeer', -12], ['big_nutcracker', -10], ['bench', -8], ['lightarch', -5], ['gingerbread_gate', -12, 3]];
  for (const [type, gx, gy = 2] of rowDeco2) addZoo({ kind: 'deco', type, gx, gy });

  const paths = ['path_snow', 'path_gravel', 'path_planks', 'path_cobble', 'path_flagstone', 'path_star'];
  paths.forEach((type, i) => addZoo({ kind: 'deco', type, gx: -9 + i, gy: 4 }));

  // Reihe 5 (gy=6 & 9): Alle 7 Hindernis-Typen + Stein-/Tannen-Varianten nebeneinander
  addZoo({ kind: 'obstacle', type: 'rock_small', gx: -12, gy: 6 }, 'zoo_v_rock_small_1');
  addZoo({ kind: 'obstacle', type: 'rock_small', gx: -11, gy: 6 }, 'zoo_v_rock_small_2');
  addZoo({ kind: 'obstacle', type: 'rock_large', gx: -9, gy: 6 }, 'zoo_v_rock_large_1');
  addZoo({ kind: 'obstacle', type: 'rock_large', gx: -6, gy: 6 }, 'zoo_v_rock_large_2');
  addZoo({ kind: 'obstacle', type: 'drift_small', gx: -3, gy: 6 });

  addZoo({ kind: 'obstacle', type: 'pine_small', gx: -12, gy: 9 }, 'zoo_v_pine_small_2');
  addZoo({ kind: 'obstacle', type: 'pine_small', gx: -11, gy: 9 }, 'zoo_v_pine_small_1');
  addZoo({ kind: 'obstacle', type: 'ice_small', gx: -9, gy: 9 });
  addZoo({ kind: 'obstacle', type: 'ice_large', gx: -7, gy: 9 });
  addZoo({ kind: 'obstacle', type: 'drift_large', gx: -4, gy: 9 });

  // Reihe 6 (Ostseite, gx=12..16): Inhalte Stufe 14–19 (Manufakturen, Gehege & Wahrzeichen)
  for (const [type, gx, gy] of [
    ['candle_workshop', 12, -2],
    ['chocolate_factory', 15, -2],
    ['gingerbread_house', 12, 1],
    ['bell_foundry', 15, 1]
  ]) {
    addZoo({ kind: 'station', type, gx, gy, wrapped: false, queue: [], ready: [], craftedCount: 0 });
  }
  for (const [type, gx, gy, count] of [
    ['bee_pen', 12, 4, 6],
    ['husky_pen', 12, 8, 6]
  ]) {
    const animals = Array.from({ length: count }, (_, idx) => {
      const state = stOrder[idx % stOrder.length];
      return {
        id: `za_${seq}_${idx}`,
        nick: `Schau ${idx + 1}`,
        state,
        readyAt: state === 'producing' ? nowMs + 120_000 : nowMs,
        lastPet: 0
      };
    });
    addZoo({ kind: 'pen', type, gx, gy, animals });
  }
  addZoo({ kind: 'deco', type: 'giant_candle', gx: 12, gy: 13 });
  addZoo({ kind: 'deco', type: 'nativity_scene', gx: 14, gy: 13 });
  addZoo({ kind: 'deco', type: 'bell_tower', gx: 12, gy: 14 });

  // Reihe 7 (Suedwest, gy=12..14): Baustein 22 Weihnachtsmarkt-Fest (Stufe 20)
  addZoo({ kind: 'deco', type: 'market_stall', gx: -12, gy: 13 });
  addZoo({ kind: 'deco', type: 'star_carousel', gx: -9, gy: 13 });
  addZoo({ kind: 'deco', type: 'market_plaza', gx: -6, gy: 12 });

  // Alle 25 Landstücke (5×5) freigeschaltet + gut gefülltes Lager
  const ownedPlots = [];
  for (let r = 0; r < content.map.plots.rows; r++) {
    for (let c = 0; c < content.map.plots.cols; c++) ownedPlots.push(`${c},${r}`);
  }
  const inv = {
    ...s.inventory,
    wheat: 25, berries: 20, egg: 15, wool: 10, butterplaetzchen: 8, starmilk: 8,
    apples: 10, honeycomb: 6, oranges: 6, spices: 6, coal: 6, rock_crystal: 4, silver_ore: 4, gold_ore: 2,
    shovel: 12, pickaxe: 12, mallet: 12, land_deed: 12, nail: 12, board: 12, ice_auger: 2, mine_lamp: 3
  };

  return {
    schemaVersion: 10,
    createdAt: nowMs,
    clockMaxMs: nowMs,
    rngState: 0x5eed1234,
    nextId: 1000,
    villageName: 'Winterhof Schau',
    playerName: 'Hannes',
    coins: 50000,
    xp: 96000,
    level: 20,
    inventory: inv,
    storage: { silo: 500, barn: 500 },
    objects,
    storedDecos: {},
    ownedPlots,
    nextDriftAt: nowMs + content.drifts.everySeconds * 1000,
    orders: [],
    stand: Array.from({ length: content.stand.slots }, () => null),
    villagerOffer: { npc: 'hilde', item: 'wheat', qty: 3, coins: 15, xp: 6, expiresAt: nowMs + 1_800_000 },
    nextOfferAt: nowMs + content.villagerOffers.intervalSeconds * 1000,
    gondola: {
      status: 'docked',
      untilAt: nowMs + content.gondola.windowSeconds * 1000,
      bonusClaimed: false,
      deliveries: 2,
      crates: [
        { item: 'wheat', qty: 4, coins: 15, xp: 10, filled: false },
        { item: 'berries', qty: 3, coins: 18, xp: 12, filled: false },
        { item: 'egg', qty: 2, coins: 22, xp: 14, filled: false },
        { item: 'wool', qty: 2, coins: 28, xp: 16, filled: false },
        { item: 'butterplaetzchen', qty: 2, coins: 46, xp: 24, filled: false },
        { item: 'starmilk', qty: 2, coins: 34, xp: 18, filled: false }
      ]
    },
    fishing: {
      unlockedSpots: 3,
      spots: [
        { id: 1, status: 'ready', readyAt: nowMs - 10_000, catchItem: 'carp_gold', treasure: { kind: 'lost_gift', coins: 90, xp: 30, item: 'shingle' } },
        { id: 2, status: 'fishing', readyAt: nowMs + 90_000, catchItem: 'trout_alpine', treasure: null },
        { id: 3, status: 'idle', readyAt: 0, catchItem: null, treasure: null }
      ],
      totalCaught: 4,
      treasuresFound: 1
    },
    mine: {
      status: 'ready',
      readyAt: nowMs - 5_000,
      pendingLoot: { coal: 2, rock_crystal: 1, silver_ore: 1, gold_ore: 1 },
      tripsCompleted: 2,
      totalFinds: 8
    },
    festival: {
      cycleIndex: 1,
      cycleStartedAt: nowMs - 3_600_000,
      status: 'active',
      stars: 12,
      cycleStars: 12,
      totalStars: 12,
      tasksDone: 3,
      tasks: [
        { id: 'ft_schau_1', booth: 'gluhwein', lines: [{ item: 'wheat', qty: 4 }], stars: 3, coins: 22, xp: 14, availableAt: nowMs - 1000 },
        { id: 'ft_schau_2', booth: 'lebkuchen', lines: [{ item: 'butterplaetzchen', qty: 1 }], stars: 3, coins: 42, xp: 24, availableAt: nowMs - 1000 },
        { id: 'ft_schau_3', booth: 'spielzeug', lines: [{ item: 'egg', qty: 2 }, { item: 'berries', qty: 3 }], stars: 5, coins: 58, xp: 34, availableAt: nowMs - 1000 },
        { id: 'ft_schau_4', booth: 'sterne', lines: [{ item: 'starmilk', qty: 2 }], stars: 3, coins: 38, xp: 22, availableAt: nowMs - 1000 }
      ],
      claimedRewards: []
    },
    daily: { lastDay: null, streak: 0 },
    discovered: Object.keys(inv),
    stats: {},
    claimedGoals: [],
    claimedGifts: [],
    lastTipAt: 0,
    settings: { sfx: true, music: false, lighting: 'day' }
  };
}

function injectPreviewZoo(html, zooState, versionTag) {
  const payload = JSON.stringify(zooState).replace(/</g, '\\u003c');
  const script = `<script>(function(){try{var k='winterhof_vorschau_ver',v=${JSON.stringify(versionTag)};if(localStorage.getItem(k)!==v){localStorage.setItem('winterhof_save_v8',${JSON.stringify(payload)});localStorage.setItem(k,v);}}catch(e){}})();</script>`;
  const idx = html.indexOf('<script type="module"');
  if (idx < 0) throw new Error('index.html: Modul-Skript für Vorschau-Injektion fehlt');
  return html.slice(0, idx) + script + html.slice(idx);
}

function main() {
  run(process.execPath, ['./scripts/schatten_backen.mjs']);
  run(process.execPath, ['./node_modules/@assetpack/core/bin/index.js']);
  run(process.execPath, ['./node_modules/vite/bin/vite.js', 'build']);

  const dist = path.join(root, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('dist/index.html fehlt');

  const content = JSON.parse(fs.readFileSync(path.join(root, 'src/content/winterhof.json'), 'utf8'));
  const zoo = buildZooState(content, Date.now());

  const commit = out('git', ['rev-parse', '--short', 'HEAD']);
  const authorName = out('git', ['log', '-1', '--format=%an']);
  const authorEmail = out('git', ['log', '-1', '--format=%ae']);
  const dirty = out('git', ['status', '--porcelain', '--', 'src', 'index.html']) ? '+lokal' : '';
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const versionTag = `${commit}${dirty} ${stamp}`;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'winterhof-vorschau-'));
  try {
    fs.cpSync(dist, tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
    fs.writeFileSync(path.join(tmp, 'version.txt'), `${versionTag}\n`);
    const html = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');
    fs.writeFileSync(path.join(tmp, 'index.html'), injectPreviewZoo(html, zoo, versionTag), 'utf8');

    run('git', ['init', '-q', '-b', 'gh-pages'], tmp);
    run('git', ['config', 'core.autocrlf', 'false'], tmp);
    run('git', ['add', '-A'], tmp);
    run('git', ['-c', `user.name=${authorName}`, '-c', `user.email=${authorEmail}`, 'commit', '-q', '-m', `Vorschau ${versionTag}`], tmp);
    run('git', ['push', '-q', '-f', REPO, 'gh-pages'], tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\nVorschau mit Schau-Wiese hochgeladen (${versionTag}). In 1–2 Minuten unter ${URL}`);
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry && entry.endsWith(`${path.sep}vorschau.mjs`)) main();
