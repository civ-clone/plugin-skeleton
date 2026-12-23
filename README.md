# plugin-skeleton

The thinnest [civ-clone](https://civ.one) plugin that crosses every layer, in a repository of its own
(civ-clone/web-renderer#1824). It proves an outside plugin can add a whole mechanic, and is the pattern to copy for
one.

As an add-on, ticked in New Game's Rules section, it adds:

- **Lore,** a yield every city produces, a point a turn, gathered into each player's store;
- **the Scribe,** a unit any city can build;
- **Chronicle,** the Scribe's action in one of its player's cities: the player gains 10 lore, and the Scribe is used
  up;
- **strategies** with which computer players build a Scribe when they have none, and use it;
- **saved state:** each player's lore, kept in a `defineExtension` registry, saved and loaded with the game.

## Packages

| Package                                          | What it is                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| [`@civ-clone/skeleton`](packages/skeleton)       | The engine plugin, declared an add-on (`civ-clone.addOn`).           |
| [`@civ-clone/ui-skeleton`](packages/ui-skeleton) | What the renderer shows of it: names, the yield, a Civilopedia page. |

The engine packages it builds on are peer dependencies, so a game has one copy of each.

## Building and testing

pnpm waits a day before installing a new release, except our own packages (`@civ-clone`), which are often only
minutes old. The workspace file that says so is gitignored, so write it first, as CI does:

```bash
cat > pnpm-workspace.yaml <<'YAML'
minimumReleaseAge: 1440
minimumReleaseAgeStrict: true
minimumReleaseAgeExclude:
  - '@civ-clone/*'
YAML
pnpm install
npm run build
npm test
```

`npm test` runs the packages' own tests. The proof is played in a checkout of civ-clone/web-renderer, installed with
`pnpm install`:

```bash
node integration/run.js ../web-renderer
```

It installs the plugin there as any installed plugin is found, and plays: unticked, a game has nothing of it; ticked,
computer players build and use Scribes; a save made with it loads with it and is refused without it; a save made
without it is unaffected. Nothing in the checkout is committed.
