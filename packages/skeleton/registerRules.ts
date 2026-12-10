import {
  Action as UnitActionRule,
  hasMovesLeft,
  isCurrentTile,
} from '@civ-clone/core-unit/Rules/Action';
import LoreStore, { LoreStoreRegistry, loreStores } from './LoreStore';
import BuildScribe from './Strategies/BuildScribe';
import Chronicle from './Chronicle';
import City from '@civ-clone/core-city/City';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Lore from './Lore';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Priority from '@civ-clone/core-rule/Priority';
import PriorityRule from '@civ-clone/core-strategy/Rules/Priority';
import ProcessYield from '@civ-clone/core-city/Rules/ProcessYield';
import NonCombatant from '@civ-clone/base-unit-trait-non-combatant/NonCombatant';
import Scribe from './Scribe';
import Strategy from '@civ-clone/core-strategy/Strategy';
import Tile from '@civ-clone/core-world/Tile';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import UseScribe from './Strategies/UseScribe';
import Yield from '@civ-clone/core-yield/Yield';
import { buildCost } from '@civ-clone/core-city-build/Rules/BuildCost';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import processCityYields from '@civ-clone/base-player/lib/processCityYields';
import { unitTraits } from '@civ-clone/core-unit/Rules/UnitTraits';
import { unitYield } from '@civ-clone/core-unit/Rules/Yield';

/** What a Scribe costs to build, in shields. */
export const SCRIBE_COST = 20;

/** Where the plugin's strategies come among a computer player's: before the set's, for the actions they handle. */
export const STRATEGY_PRIORITY = 100;

const ownCityAt = (game: Game, unit: Unit, tile: Tile): City | null => {
  const city = game.cities.getByTile(tile);

  return city !== null && city.player() === unit.player() ? city : null;
};

/** The plugin's rules, classes and strategies, in `game`. */
export const register = (game: Game): void => {
  const stores = (): LoreStoreRegistry => game.extension(loreStores),
    storeOf = (player: Player): LoreStore => stores().forPlayer(player),
    strategies: Strategy[] = [
      new BuildScribe(game.rules, game.cities, game.cityBuilds, game.units),
      new UseScribe(game.rules),
    ];

  game.classes.register(Lore, LoreStore);

  game.availableCityBuildItems.register(Scribe);

  game.rules.register(
    // Every city produces a point of lore a turn.
    new CityYield(
      'skeleton:city/yield/lore',
      new Effect((): Yield => new Lore(1, 'skeleton'))
    ),
    // Collected each turn, as a player's food, shields and trade are, into the player's store.
    new TurnStart(
      'skeleton:player/turn-start/process-lore',
      new Effect((player: Player): void =>
        processCityYields(player, [Lore], game.cities, game.rules)
      )
    ),
    new ProcessYield(
      'skeleton:city/process-yield/lore',
      new Criterion((cityYield: Yield): boolean => cityYield instanceof Lore),
      new Effect((cityYield: Yield, city: City): void =>
        storeOf(city.player()).add(cityYield.value())
      )
    ),
    ...buildCost(Scribe, SCRIBE_COST, 'skeleton:city/build-cost'),
    ...unitYield(Scribe, 0, 1, 1, 1),
    // It can't take a city: the sets offer that to any land unit that isn't a non-combatant.
    ...unitTraits('skeleton:unit/trait', Scribe, NonCombatant),
    // A Scribe in one of its player's cities can chronicle it.
    new UnitActionRule(
      'skeleton:unit/action/chronicle',
      hasMovesLeft,
      isCurrentTile,
      new Criterion((unit: Unit): boolean => unit instanceof Scribe),
      new Criterion(
        (unit: Unit, to: Tile): boolean => ownCityAt(game, unit, to) !== null
      ),
      new Effect(
        (unit: Unit, to: Tile, from: Tile): Chronicle =>
          new Chronicle(
            from,
            to,
            unit,
            ownCityAt(game, unit, to)!,
            storeOf(unit.player()),
            game.rules
          )
      )
    ),
    // The plugin's strategies come first, for the actions they handle: they are registered after the set's, which would
    //  otherwise take every city's choice and every unit's turn before them.
    ...strategies.map(
      (strategy) =>
        new PriorityRule(
          `skeleton:strategy/priority/${strategy.constructor.name}`,
          new Criterion(
            (action: PlayerAction, candidate: Strategy): boolean =>
              candidate === strategy
          ),
          new Effect((): Priority => new Priority(STRATEGY_PRIORITY))
        )
    )
  );

  game.strategies.register(...strategies);
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
