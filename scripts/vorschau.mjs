// Handy-Vorschau hochladen (Entsch. 23 & 112):
// Baut die 3D-Welt und lädt dist/ nach gh-pages von winterhof-vorschau hoch.
// Feste Adresse: https://bauerjohannes2-max.github.io/winterhof-vorschau/
// Injiziert ausschließlich in der Vorschau einen lebendigen Mini-Hof-Startstand
// (3 Hühner im Start-Gehege, aktive Backstube & Weizenfelder in verschiedenen Stufen).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = 'https://github.com/bauerjohannes2-max/winterhof-vorschau.git';
const URL = 'https://bauerjohannes2-max.github.io/winterhof-vorschau/';
const root = process.cwd();
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: 'inherit', shell: false });
const out = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8' }).trim();

export function buildMiniFarmPreviewState(content, nowMs) {
  const s = content.start;
  const wheatGrow = content.items.wheat?.growTime ?? 20;
  const objects = [];

  for (const o of s.objects) {
    const base = { id: o.id, type: o.type, gx: o.gx, gy: o.gy };
    if (o.kind === 'field') {
      const crop = o.crop ?? 'wheat';
      let plantedAt = nowMs - wheatGrow * 1000;
      if (o.id === 'f_1') plantedAt = nowMs - wheatGrow * 250;
      else if (o.id === 'f_2') plantedAt = nowMs - wheatGrow * 650;
      objects.push({ ...base, kind: 'field', crop, plantedAt });
    } else if (o.kind === 'pen') {
      objects.push({
        ...base,
        kind: 'pen',
        animals: [
          { id: 'a_1', nick: 'Flöckchen', state: 'ready', readyAt: nowMs - 1000, lastPet: 0 },
          { id: 'a_2', nick: 'Schneeflocke', state: 'producing', readyAt: nowMs + 90_000, lastPet: 0 },
          { id: 'a_3', nick: 'Goldie', state: 'producing', readyAt: nowMs + 120_000, lastPet: 0 }
        ]
      });
    } else if (o.kind === 'station') {
      const queue =
        o.type === 'bakery'
          ? [{ item: 'butterplaetzchen', startedAt: nowMs, readyAt: nowMs + 3_600_000 }]
          : [];
      objects.push({ ...base, kind: 'station', wrapped: false, queue, ready: [], craftedCount: 0 });
    } else if (o.kind === 'deco') {
      objects.push({ ...base, kind: 'deco' });
    } else {
      objects.push({ ...base, kind: 'prop' });
    }
  }

  for (const obs of content.map.obstacles ?? []) {
    objects.push({ id: obs.id, kind: 'obstacle', type: obs.type, gx: obs.gx, gy: obs.gy });
  }

  return {
    schemaVersion: 10,
    createdAt: nowMs,
    clockMaxMs: nowMs,
    rngState: 0x5eed1234,
    nextId: 1000,
    villageName: 'Winterhof 3D-Vorschau',
    playerName: 'Hannes',
    coins: s.coins ?? 145,
    xp: 40,
    level: 2,
    inventory: { ...s.inventory },
    storage: { silo: content.storage.silo.base, barn: content.storage.barn.base },
    objects,
    storedDecos: {},
    ownedPlots: [...content.map.plots.start],
    nextDriftAt: nowMs + content.drifts.everySeconds * 1000,
    orders: [],
    stand: Array.from({ length: content.stand.slots }, () => null),
    villagerOffer: null,
    nextOfferAt: nowMs + content.villagerOffers.intervalSeconds * 1000,
    gondola: { status: 'locked', untilAt: 0, bonusClaimed: false, deliveries: 0, crates: [] },
    fishing: { unlockedSpots: 0, spots: [], totalCaught: 0, treasuresFound: 0 },
    mine: { status: 'locked', readyAt: 0, pendingLoot: {}, tripsCompleted: 0, totalFinds: 0 },
    festival: {
      cycleIndex: 0,
      cycleStartedAt: nowMs,
      status: 'locked',
      stars: 0,
      cycleStars: 0,
      totalStars: 0,
      tasksDone: 0,
      tasks: [],
      claimedRewards: []
    },
    daily: { lastDay: null, streak: 0 },
    discovered: Object.keys(s.inventory ?? {}),
    stats: {},
    claimedGoals: [],
    claimedGifts: [],
    lastTipAt: 0,
    settings: { sfx: true, music: false, lighting: 'day' }
  };
}

function injectPreviewState(html, previewState, versionTag) {
  const payload = JSON.stringify(previewState).replace(/</g, '\\u003c');
  const script = `<script>(function(){try{var k='winterhof_vorschau_ver',v=${JSON.stringify(versionTag)};if(localStorage.getItem(k)!==v){localStorage.setItem('winterhof_save_v8',${JSON.stringify(payload)});localStorage.setItem(k,v);}}catch(e){}})();</script>`;
  const idx = html.indexOf('<script type="module"');
  if (idx < 0) throw new Error('index.html: Modul-Skript für Vorschau-Injektion fehlt');
  return html.slice(0, idx) + script + html.slice(idx);
}

function main() {
  run(process.execPath, ['./node_modules/vite/bin/vite.js', 'build']);

  const dist = path.join(root, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('dist/index.html fehlt');

  const content = JSON.parse(fs.readFileSync(path.join(root, 'src/content/winterhof.json'), 'utf8'));
  const preview = buildMiniFarmPreviewState(content, Date.now());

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
    fs.writeFileSync(path.join(tmp, 'index.html'), injectPreviewState(html, preview, versionTag), 'utf8');

    run('git', ['init', '-q', '-b', 'gh-pages'], tmp);
    run('git', ['config', 'core.autocrlf', 'false'], tmp);
    run('git', ['add', '-A'], tmp);
    run('git', ['-c', `user.name=${authorName}`, '-c', `user.email=${authorEmail}`, 'commit', '-q', '-m', `Vorschau ${versionTag}`], tmp);
    run('git', ['push', '-q', '-f', REPO, 'gh-pages'], tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n3D-Vorschau hochgeladen (${versionTag}). In 1–2 Minuten unter ${URL}`);
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry && entry.endsWith(`${path.sep}vorschau.mjs`)) main();
