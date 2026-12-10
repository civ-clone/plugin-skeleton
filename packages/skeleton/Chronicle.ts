import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Action from '@civ-clone/core-unit/Action';
import City from '@civ-clone/core-city/City';
import LoreStore from './LoreStore';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';

/** How much lore a Scribe records. */
export const CHRONICLED = 10;

/** A Scribe records its city's lore: its player's store gains `CHRONICLED`, and the Scribe is used up. */
export class Chronicle extends Action {
  private _city: City;
  private _store: LoreStore;

  constructor(
    from: Tile,
    to: Tile,
    unit: Unit,
    city: City,
    store: LoreStore,
    ruleRegistry: RuleRegistry = ruleRegistryInstance
  ) {
    super(from, to, unit, ruleRegistry);

    this._city = city;
    this._store = store;
  }

  city(): City {
    return this._city;
  }

  // `Action.forUnit` rebuilds an action from `(from, to, unit, ruleRegistry)`, which would put the `RuleRegistry` where
  //  the `City` goes.
  forUnit(unit: Unit): Chronicle {
    return new Chronicle(
      this.from(),
      this.to(),
      unit,
      this._city,
      this._store,
      this.ruleRegistry()
    );
  }

  perform(): void {
    this._store.add(CHRONICLED);

    this.unit().destroy();

    this.ruleRegistry().process(Moved, this.unit(), this);
  }
}

export default Chronicle;
