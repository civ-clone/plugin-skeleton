import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
import { defineExtension } from '@civ-clone/core-game/Extension';

/** How much lore a player has. It is the plugin's own saved state, kept in the `skeleton:lore` extension. */
export class LoreStore extends DataObject {
  static readonly transient = ['_id', '_keys', '_loreStoreRegistry'];

  private _loreStoreRegistry: LoreStoreRegistry;
  private _player: Player;
  private _value: number;

  constructor(player: Player, registry: LoreStoreRegistry, value: number = 0) {
    super();

    this._loreStoreRegistry = registry;
    this._player = player;
    this._value = value;

    this.addKey('player', 'value');
  }

  add(value: number): void {
    this._value += value;
  }

  player(): Player {
    return this._player;
  }

  registry(): LoreStoreRegistry {
    return this._loreStoreRegistry;
  }

  value(): number {
    return this._value;
  }
}

export class LoreStoreRegistry extends EntityRegistry<LoreStore> {
  constructor() {
    super(LoreStore);
  }

  /** The player's store, made the first time it is asked for, so a game loaded from before has one too. */
  forPlayer(player: Player): LoreStore {
    const existing = this.entries().find(
      (store: LoreStore): boolean => store.player() === player
    );

    if (existing) {
      return existing;
    }

    const store = new LoreStore(player, this);

    this.register(store);

    return store;
  }
}

export const loreStores = defineExtension('skeleton:lore', {
  create: () => new LoreStoreRegistry(),
  disposition: 'state',
  collaborator: '_loreStoreRegistry',
});

export default LoreStore;
