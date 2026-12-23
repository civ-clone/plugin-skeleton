#!/usr/bin/env node
// Plays the skeleton in a checkout of civ-clone/web-renderer, as a player who installs it would (#1824):
//
//   node integration/run.js <web-renderer checkout>
//
// It copies `packages/skeleton` into the checkout's `node_modules/@civ-clone/skeleton` (built first: `npm run build`),
// regenerates the checkout's plugin list, so the add-on is found as any installed one is, and plays each scenario of
// `play.ts` as a process of its own. The checkout must be installed (`pnpm install`); nothing of it is committed.

const { execFileSync } = require('child_process');
const { joinedAfterLoad, loadProblems } = require('./loadCheck');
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
  installedIn = (name) =>
    path.join(webRenderer, 'node_modules', '@civ-clone', name),
  installed = installedIn('skeleton');

// Real directories, not links: their imports must resolve from the checkout's `node_modules`, so the game has one
//  copy of each engine and UI package.
// Each run's copy is the packages as they are now: a file an earlier run copied that they no longer have (a compiled
//  `page.js` since dropped) is taken out, file by file, or the build would take it.
const filesIn = (directory) =>
  fs.existsSync(directory)
    ? fs
        .readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
          path.relative(directory, path.join(entry.parentPath, entry.name))
        )
    : [];

['skeleton', 'ui-skeleton'].forEach((name) => {
  // A link (an installed release, or a linked checkout) would be written through, into whatever it points at.
  if (
    fs.existsSync(installedIn(name)) &&
    fs.lstatSync(installedIn(name)).isSymbolicLink()
  ) {
    process.stderr.write(
      `${installedIn(
        name
      )} is a link: install the checkout's packages over it by hand, or use another checkout.\n`
    );
    process.exit(2);
  }

  const source = path.join(here, 'packages', name),
    target = installedIn(name),
    copied = (file) => !file.split(path.sep).includes('tests'),
    wanted = new Set(filesIn(source).filter(copied));

  filesIn(target)
    .filter((file) => !wanted.has(file))
    .forEach((file) => fs.unlinkSync(path.join(target, file)));

  wanted.forEach((file) => {
    fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    fs.copyFileSync(path.join(source, file), path.join(target, file));
  });
});

['buildPluginList.js', 'buildTranslationList.js'].forEach((script) =>
  execFileSync(process.execPath, [script], {
    cwd: webRenderer,
    stdio: 'ignore',
  })
);

// The UI package imports only what web-renderer's packages export, each as a peer (its own suite, which checks every
//  installed outside UI package).
const packagesCheck = (() => {
  try {
    return execFileSync('npm', ['run', '--silent', 'test:packages'], {
      cwd: webRenderer,
      encoding: 'utf8',
    });
  } catch (error) {
    return (error.stdout || '') + (error.stderr || '');
  }
})();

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

const play = (scenario, file, env = {}) => {
  const output = execFileSync(process.execPath, [bundle, scenario, file], {
    cwd: webRenderer,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...env },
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

const values = (lore) => Object.values(lore);

// Every other set the add-on is offered for, played for a while with it ticked: "addable to any rules". Its classes
//  meeting another set's of the same name would throw as they registered.
const otherSets = plain.offeredFor
  .filter((set) => set !== ticked.chosenSet)
  .map((set) => [
    set,
    play('ticked', path.join(directory, `${set}.json`), {
      SKELETON_SET: set,
      // As long as the default set's game: a Scribe waits for its city's first defender.
      SKELETON_TURNS: '60',
    }),
  ]);

const checks = [
  ['the add-on is offered', plain.offered.includes('skeleton'), true],
  [
    'unticked, a game has nothing of it',
    plain.present,
    { scribe: false, rules: 0 },
  ],
  [
    'and saves no lore',
    // Other add-ons on by default (Civilizations) may be named: only this one mustn't be.
    [
      (plain.addOns ?? []).includes('skeleton'),
      plain.inManifest,
      plain.savedLore,
    ],
    [false, null, 0],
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
    "each Chronicle adds 10 to its own player's lore, and to no one else's",
    ticked.miscredited,
    0,
  ],
  // A point a turn from each city, collected once, and CHRONICLED for each Chronicle: nothing counted twice or lost.
  [
    "each player's lore is a point for each of their cities each turn, and 10 for each Chronicle",
    Object.keys(ticked.lore).filter(
      (id) =>
        ticked.lore[id] !==
        (ticked.cityTurns[id] ?? 0) + 10 * (ticked.chroniclesBy[id] ?? 0)
    ),
    [],
  ],
  [
    'every player has lore',
    [
      values(ticked.lore).length >= 3,
      values(ticked.lore).every((value) => value > 0),
      ticked.stores,
    ],
    [true, true, values(ticked.lore).length],
  ],
  [
    'its save names the add-on and holds the lore',
    [ticked.addOns, ticked.inManifest !== null, ticked.savedLore],
    [['skeleton'], true, ticked.stores],
  ],
  [
    'the game names its UI package, for the page to start',
    ticked.uiPackages,
    ['@civ-clone/ui-skeleton'],
  ],
  [
    'whose imports of the renderer are of what it exports, as peers',
    /^PASS packages/m.test(packagesCheck) ||
      packagesCheck.trim().split('\n').slice(-12).join('\n'),
    true,
  ],
  ['no worker errors', [plain.workerErrors, ticked.workerErrors], [[], []]],
  ['a save made with it loads with it', loaded.failure, null],
  // By player: a store a load left unlinked, or made again, would show as one more.
  ['with the lore each player had', loaded.loreAtLoad, ticked.lore],
  // The players at the load, whose stores the save held; a player who joins later has a store of their own.
  [
    "and plays on, each player's store gathering more, with no store made again",
    [loadProblems(loaded), loaded.storesLater - joinedAfterLoad(loaded).length],
    [[], ticked.stores],
  ],
  [
    'it is offered for other sets too, and they are played',
    otherSets.length > 0,
    true,
  ],
  ...otherSets.map(([set, report]) => [
    `on ${set} too, Scribes are built and used, with no worker errors`,
    [
      report.present.scribe,
      report.chronicled > 0,
      report.miscredited,
      report.workerErrors,
    ],
    [true, true, 0, []],
  ]),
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
  }/${checks.length}; ${ticked.chronicled} chronicled, lore ${values(
    ticked.lore
  ).join('/')})\n`
);
process.exit(failed === 0 ? 0 : 1);
