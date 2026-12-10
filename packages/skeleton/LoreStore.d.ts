import { DataObject } from '@civ-clone/core-data-object/DataObject';
import { EntityRegistry } from '@civ-clone/core-registry/EntityRegistry';
import Player from '@civ-clone/core-player/Player';
/** How much lore a player has. It is the plugin's own saved state, kept in the `skeleton:lore` extension. */
export declare class LoreStore extends DataObject {
  static readonly transient: string[];
  private _loreStoreRegistry;
  private _player;
  private _value;
  constructor(player: Player, registry: LoreStoreRegistry, value?: number);
  add(value: number): void;
  player(): Player;
  registry(): LoreStoreRegistry;
  value(): number;
}
export declare class LoreStoreRegistry extends EntityRegistry<LoreStore> {
  constructor();
  /** The player's store, made the first time it is asked for, so a game loaded from before has one too. */
  forPlayer(player: Player): LoreStore;
}
export declare const loreStores: import('@civ-clone/core-game/Extension').Extension<LoreStoreRegistry>;
export default LoreStore;
