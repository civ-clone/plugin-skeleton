import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Action from '@civ-clone/core-unit/Action';
import City from '@civ-clone/core-city/City';
import LoreStore from './LoreStore';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/** How much lore a Scribe records. */
export declare const CHRONICLED = 10;
/** A Scribe records its city's lore: its player's store gains `CHRONICLED`, and the Scribe is used up. */
export declare class Chronicle extends Action {
  private _city;
  private _store;
  constructor(
    from: Tile,
    to: Tile,
    unit: Unit,
    city: City,
    store: LoreStore,
    ruleRegistry?: RuleRegistry
  );
  city(): City;
  forUnit(unit: Unit): Chronicle;
  perform(): void;
}
export default Chronicle;
