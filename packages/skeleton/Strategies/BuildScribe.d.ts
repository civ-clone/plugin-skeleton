import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Strategy from '@civ-clone/core-strategy/Strategy';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
/**
 * A computer player's city builds a Scribe when the player has none and no city of theirs is building one, once the
 *  city has a unit in it: never before its first defender.
 *  The cheap checks come first, and what the city can build, which asks the rules, last.
 */
export declare class BuildScribe extends Strategy {
  private _cities;
  private _cityBuilds;
  private _units;
  constructor(
    ruleRegistry: RuleRegistry,
    cities: CityRegistry,
    cityBuilds: CityBuildRegistry,
    units: UnitRegistry
  );
  handles(action: PlayerAction): boolean;
  attempt(action: PlayerAction<CityBuild>): boolean;
}
export default BuildScribe;
