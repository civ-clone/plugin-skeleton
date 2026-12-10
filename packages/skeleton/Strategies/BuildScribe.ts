import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Scribe from '../Scribe';
import Strategy from '@civ-clone/core-strategy/Strategy';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';

/**
 * A computer player's city builds a Scribe when the player has none and no city of theirs is building one, once the
 *  city has a unit in it: never before its first defender.
 *  The cheap checks come first, and what the city can build, which asks the rules, last.
 */
export class BuildScribe extends Strategy {
  private _cities: CityRegistry;
  private _cityBuilds: CityBuildRegistry;
  private _units: UnitRegistry;

  constructor(
    ruleRegistry: RuleRegistry,
    cities: CityRegistry,
    cityBuilds: CityBuildRegistry,
    units: UnitRegistry
  ) {
    super(ruleRegistry);

    this._cities = cities;
    this._cityBuilds = cityBuilds;
    this._units = units;
  }

  handles(action: PlayerAction): boolean {
    if (!(action.value() instanceof CityBuild)) {
      return false;
    }

    const player = action.player(),
      cityBuild = action.value() as CityBuild,
      cities = this._cities.getByPlayer(player);

    return (
      this._units.getByTile(cityBuild.city().tile()).length > 0 &&
      !this._units
        .getByPlayer(player)
        .some((unit): boolean => unit instanceof Scribe) &&
      !cities.some(
        (city): boolean =>
          this._cityBuilds.getByCity(city).building()?.item() === Scribe
      ) &&
      cityBuild.available().some((item) => item.item() === Scribe)
    );
  }

  attempt(action: PlayerAction<CityBuild>): boolean {
    if (!this.handles(action)) {
      return false;
    }

    action.value().build(Scribe);

    return true;
  }
}

export default BuildScribe;
