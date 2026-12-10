#!/usr/bin/env node
// Plays the skeleton in a checkout of civ-clone/web-renderer, as a player who installs it would (#1824):
//
//   node integration/run.js <web-renderer checkout>
//
// It copies `packages/skeleton` into the checkout's `node_modules/@civ-clone/skeleton` (built first: `npm run build`),
// regenerates the checkout's plugin list, so the add-on is found as any installed one is, and plays each scenario of
// `play.ts` as a process of its own. The checkout must be installed (`pnpm install`); nothing of it is committed.

const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const webRenderer = path.resolve(process.argv[2] ?? '');

if (!fs.existsSync(path.join(webRenderer, 'buildPluginList.js'))) {
  process.stderr.write(
    'usage: node integration/run.js <web-renderer checkout>\n'
  );
  process.exit(2);
}

const here = path.resolve(__dirname, '..'),
  installed = path.join(webRenderer, 'node_modules', '@civ-clone', 'skeleton');

// A real directory, not a link: its imports must resolve from the checkout's `node_modules`, so the game has one copy
//  of each engine package.
fs.mkdirSync(installed, { recursive: true });
fs.cpSync(path.join(here, 'packages', 'skeleton'), installed, {
  recursive: true,
  filter: (source) => !source.includes(`${path.sep}tests`),
});

execFileSync(process.execPath, ['buildPluginList.js'], {
  cwd: webRenderer,
  stdio: 'ignore',
});

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'skeleton-')),
  bundle = path.join(directory, 'play.js');

// Beside the installed package, so that the driver's imports resolve from the checkout, as the plugin's do: one copy
//  of each module.
const driver = path.join(installed, '.integration', 'play.ts');

fs.mkdirSync(path.dirname(driver), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'play.ts'), driver);

require(path.join(webRenderer, 'node_modules', 'esbuild')).buildSync({
  entryPoints: [driver],
  bundle: true,
  keepNames: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile: bundle,
  logLevel: 'error',
  alias: { 'web-renderer': webRenderer },
});

const play = (scenario, file) => {
  const output = execFileSync(process.execPath, [bundle, scenario, file], {
    cwd: webRenderer,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

  return JSON.parse(output.trim().split('\n').slice(-1)[0]);
};

const plainFile = path.join(directory, 'plain.json'),
  tickedFile = path.join(directory, 'ticked.json'),
  plain = play('plain', plainFile),
  ticked = play('ticked', tickedFile),
  loaded = play('load', tickedFile),
  loadedPlain = play('load', plainFile),
  missing = play('load-missing', tickedFile),
  missingPlain = play('load-missing', plainFile);

const sum = (values) => values.reduce((total, value) => total + value, 0);

const checks = [
  ['the add-on is offered', plain.offered.includes('skeleton'), true],
  [
    'unticked, a game has nothing of it',
    plain.present,
    { scribe: false, rules: 0 },
  ],
  [
    'and saves no lore',
    [plain.addOns, plain.inManifest, plain.savedLore],
    [null, null, 0],
  ],
  [
    'ticked, its unit and rules are in the game',
    [ticked.present.scribe, ticked.present.rules > 0],
    [true, true],
  ],
  [
    'computer players build Scribes and chronicle with them',
    ticked.chronicled > 0,
    true,
  ],
  [
    'every player has lore',
    ticked.lore.length >= 3 && ticked.lore.every((value) => value > 0),
    true,
  ],
  [
    'its save names the add-on and holds the lore',
    [ticked.addOns, ticked.inManifest !== null, ticked.savedLore],
    [['skeleton'], true, ticked.lore.length],
  ],
  ['no worker errors', [plain.workerErrors, ticked.workerErrors], [[], []]],
  ['a save made with it loads with it', loaded.failure, null],
  ['with the lore it had', sum(loaded.loreAtLoad), sum(ticked.lore)],
  [
    'and plays on, gathering more',
    sum(loaded.loreLater) > sum(loaded.loreAtLoad),
    true,
  ],
  [
    'a save made with it is refused without it',
    typeof missing.failure === 'string',
    true,
  ],
  [
    'a save made without it is unaffected, with it installed or not',
    [loadedPlain.failure, loadedPlain.present, missingPlain.failure],
    [null, { scribe: false, rules: 0 }, null],
  ],
];

let failed = 0;

checks.forEach(([label, actual, expected]) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);

  failed += ok ? 0 : 1;

  process.stdout.write(
    `${ok ? '  ok  ' : '  FAIL'} ${label}${
      ok
        ? ''
        : `: ${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`
    }\n`
  );
});

process.stdout.write(
  `\n${failed === 0 ? 'PASS' : 'FAIL'} skeleton in web-renderer (${
    checks.length - failed
  }/${checks.length}; ${ticked.chronicled} chronicled, lore ${ticked.lore.join(
    '/'
  )})\n`
);
process.exit(failed === 0 ? 0 : 1);
