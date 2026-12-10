import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Scribe from '../Scribe';
import Strategy from '@civ-clone/core-strategy/Strategy';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';

/** A computer player's city builds a Scribe when the player has none, and no city of theirs is building one. */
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
      cityBuild = action.value() as CityBuild;

    return (
      cityBuild.available().some((item) => item.item() === Scribe) &&
      !this._units
        .getByPlayer(player)
        .some((unit): boolean => unit instanceof Scribe) &&
      !this._cities
        .getByPlayer(player)
        .some(
          (city): boolean =>
            this._cityBuilds.getByCity(city).building()?.item() === Scribe
        )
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
