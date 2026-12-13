// One game, as a worker plays it, for `run.js`: the default set with the skeleton installed, through the worker's own
//  receivers as the page drives them. Each scenario is a process of its own, as each game is a worker: plugins can't be
//  unloaded.
//
//   plain <file>         the add-on installed and not ticked: play, save
//   ticked <file>        ticked: play, save
//   load <file>          load <file>, play on, report
//   load-missing <file>  load <file> in a worker that doesn't have the add-on
import { readFileSync, writeFileSync } from 'fs';
import Game from '@civ-clone/ui-worker-client/Game';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { instance as engine } from '@civ-clone/core-engine/Engine';
import { extensionNamed } from '@civ-clone/core-game/Extension';
import pluginSets from 'web-renderer/src/js/pluginSets';
import { pluginsFrom } from '@civ-clone/ui-worker-client/Plugins';
import { typeNameOf } from '@civ-clone/core-data-object/DataObject';

const [scenario, file] = process.argv.slice(2) as [string, string],
  TURNS = Number(process.env.SKELETON_TURNS ?? 60);

let chronicled = 0,
  // Chronicles that didn't add exactly CHRONICLED to their own player's store, or that changed another's.
  miscredited = 0,
  turns = 0;

// Counts what the plugin's Scribes chronicle, once the plugin is in the game: importing it any sooner would put its
//  rules in a game that doesn't have it.
const countChronicles = async (): Promise<void> => {
  const { Chronicle, CHRONICLED } = await import(
      '@civ-clone/skeleton/Chronicle'
    ),
    perform = Chronicle.prototype.perform,
    { default: TurnStart } = await import(
      '@civ-clone/core-player/Rules/TurnStart'
    ),
    { default: Effect } = await import('@civ-clone/core-rule/Effect');

  defaultGame.rules.register(
    new TurnStart(
      'skeleton-integration:player/turn-start/city-turns',
      new Effect((player: any): void => {
        const id = String(player.id());

        cityTurns[id] =
          (cityTurns[id] ?? 0) + defaultGame.cities.getByPlayer(player).length;
      })
    )
  );

  Chronicle.prototype.perform = function (this: typeof Chronicle.prototype) {
    const owner = String(this.unit().player().id()),
      before = lore();

    perform.call(this);

    const after = lore();

    chronicled++;
    chroniclesBy[owner] = (chroniclesBy[owner] ?? 0) + 1;

    if (
      Object.keys(after).some(
        (id) =>
          (after[id] ?? 0) - (before[id] ?? 0) !==
          (id === owner ? CHRONICLED : 0)
      )
    ) {
      miscredited++;
    }
  };
};

// Each player's city-turns, counted as each player's turn starts: what the cities' lore, a point each a turn, comes to.
const cityTurns: { [player: string]: number } = {};

// Each player's Chronicles.
const chroniclesBy: { [player: string]: number } = {};

engine.on('turn:start', (): void => {
  turns++;
});

const receivers = new Map<string, (data: any, meta?: any) => void>(),
  sent: { channel: string; data: any }[] = [],
  replies: { channel: string; data: any; id: number }[] = [],
  transport: any = {
    receive: (channel: string, handler: (data: any) => void) => {
      receivers.set(channel, handler);

      return () => {};
    },
    receiveOnce: () => () => {},
    reply: (channel: string, data: any, id: number) => {
      replies.push({ channel, data, id });
    },
    request: () => new Promise(() => {}),
    send: (channel: string, data: any) => {
      sent.push({ channel, data });
    },
  },
  until = async (done: () => boolean, tries = 60000): Promise<boolean> => {
    for (let i = 0; i < tries; i++) {
      if (done()) {
        return true;
      }

      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    return false;
  },
  ask = async (channel: string, data: unknown): Promise<any> => {
    const id = 1000 + replies.length + sent.length;

    receivers.get(channel)!(data, { id });

    let answered: { data: any } | undefined, refused: any;

    await until(() => {
      answered = replies.find((candidate) => candidate.id === id);
      refused = sent.find(
        (candidate) =>
          candidate.channel === 'requestFailed' && candidate.data?.id === id
      );

      return answered !== undefined || refused !== undefined;
    });

    if (answered === undefined) {
      throw new Error(refused?.data?.message ?? `${channel} wasn't answered`);
    }

    return answered.data;
  },
  saved = (): any => {
    receivers.get('save')!({ name: 'skeleton' });

    const message = [...sent]
      .reverse()
      .find(({ channel }) => channel === 'saveGame');

    return message ? JSON.parse(message.data.data) : null;
  },
  loadFinished = (): boolean =>
    sent.some(
      ({ channel, data }) =>
        channel === 'loadFailed' ||
        (channel === 'notification' &&
          typeof data === 'string' &&
          data.startsWith('loaded'))
    ),
  loadFailure = (): string | null =>
    sent.find(({ channel }) => channel === 'loadFailed')?.data?.message ?? null,
  // What of the plugin is in this game.
  present = () => ({
    scribe: defaultGame.availableCityBuildItems
      .entries()
      .some((Item) => typeNameOf(Item) === 'Scribe'),
    rules: defaultGame.rules
      .entries()
      .filter((rule) => (rule.id() ?? '').startsWith('skeleton:')).length,
  }),
  // Each store's lore, by its player's id: a store a load left unlinked, or made twice, shows as one more.
  lore = (): { [player: string]: number } => {
    const handle = extensionNamed('skeleton:lore');

    return handle === null
      ? {}
      : Object.fromEntries(
          (defaultGame.extension(handle) as any)
            .entries()
            .map((store: { player(): { id(): string }; value(): number }) => [
              String(store.player().id()),
              store.value(),
            ])
        );
  },
  storeCount = (): number => {
    const handle = extensionNamed('skeleton:lore');

    return handle === null
      ? 0
      : (defaultGame.extension(handle) as any).entries().length;
  },
  scribesBuilt = (): number =>
    defaultGame.units
      .entries()
      .filter((unit) => typeNameOf(unit.constructor as never) === 'Scribe')
      .length,
  report = (what: object): void => {
    process.stdout.write(`\n${JSON.stringify(what)}\n`);
    process.exit(0);
  },
  workerErrors = () =>
    sent
      .filter(({ channel }) => channel === 'workerError')
      .map(({ data }) => data);

console.error = () => {};
console.warn = () => {};

const withoutSkeleton = {
  ...pluginSets,
  addOns: pluginSets.addOns.filter(({ id }) => id !== 'skeleton'),
};

new Game(
  transport,
  pluginsFrom(
    (scenario === 'load-missing' ? withoutSkeleton : pluginSets) as never
  )
);

(async (): Promise<void> => {
  receivers.get('setOption')!({ name: 'automateLocalPlayer', value: true });

  if (scenario === 'plain' || scenario === 'ticked') {
    const offered = await ask('pluginSets', []);

    if (scenario === 'ticked') {
      await ask('choosePluginSet', {
        // The default set, or the one named, as the add-on is offered for each.
        id: process.env.SKELETON_SET ?? pluginSets.default,
        addOns: ['skeleton'],
      });

      await countChronicles();
    }

    Object.entries({
      width: 40,
      // Even, as a staggered isometric world (the Civ2 sets') must be to wrap north to south.
      height: 26,
      difficulty: 'Chieftain',
      seats: [{ kind: 'human' }, { kind: 'computer' }, { kind: 'computer' }],
    }).forEach(([option, value]) =>
      receivers.get('setOption')!({ name: option, value })
    );

    receivers.get('start')!(null);

    if (!(await until(() => turns >= TURNS))) {
      throw new Error(
        `the game never reached turn ${TURNS}: ${JSON.stringify(
          workerErrors()
        )}`
      );
    }

    const written = saved();

    writeFileSync(file, JSON.stringify(written));

    report({
      offered: (offered.addOns ?? []).map(({ id }: { id: string }) => id),
      offeredFor:
        pluginSets.addOns.find(({ id }) => id === 'skeleton')?.sets ?? [],
      present: present(),
      chosenSet: process.env.SKELETON_SET ?? pluginSets.default,
      chronicled,
      miscredited,
      cityTurns,
      chroniclesBy,
      stores: storeCount(),
      scribesStanding: scribesBuilt(),
      lore: lore(),
      addOns: written.addOns ?? null,
      inManifest: written.engine.plugins['@civ-clone/skeleton'] ?? null,
      savedLore: written.registries['skeleton:lore']?.length ?? 0,
      uiPackages: (() => {
        // The first hand-over, as the page reads it: the hierarchy is a reference into its objects.
        const data = sent.find(({ channel }) => channel === 'gameData')?.data;

        return data?.objects?.[data.hierarchy?.['#ref']]?.uiPackages ?? null;
      })(),
      workerErrors: workerErrors(),
    });

    return;
  }

  const read = JSON.parse(readFileSync(file, 'utf8'));

  receivers.get('load')!({ data: JSON.stringify(read) });

  await until(loadFinished);

  const failure = loadFailure();

  if (failure !== null) {
    report({ failure, present: present() });

    return;
  }

  const loreAtLoad = lore(),
    turnsAtLoad = turns;

  await until(() => turns >= turnsAtLoad + 5);

  report({
    failure,
    present: present(),
    loreAtLoad,
    loreLater: lore(),
    storesLater: storeCount(),
    // The players with a city now, whose lore must have grown since the load.
    withCitiesLater: defaultGame.players
      .entries()
      .filter((player) => defaultGame.cities.getByPlayer(player).length > 0)
      .map((player) => String(player.id())),
    workerErrors: workerErrors(),
  });
})().catch((error: Error) => {
  process.stdout.write(
    `\n${JSON.stringify({ error: error.message, stack: error.stack })}\n`
  );
  process.exit(1);
});
