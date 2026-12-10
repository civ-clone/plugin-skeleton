"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.STRATEGY_PRIORITY = exports.SCRIBE_COST = void 0;
const Action_1 = require("@civ-clone/core-unit/Rules/Action");
const LoreStore_1 = __importStar(require("./LoreStore"));
const BuildScribe_1 = __importDefault(require("./Strategies/BuildScribe"));
const Chronicle_1 = __importDefault(require("./Chronicle"));
const Yield_1 = __importDefault(require("@civ-clone/core-city/Rules/Yield"));
const Criterion_1 = __importDefault(require("@civ-clone/core-rule/Criterion"));
const Effect_1 = __importDefault(require("@civ-clone/core-rule/Effect"));
const Lore_1 = __importDefault(require("./Lore"));
const Priority_1 = __importDefault(require("@civ-clone/core-rule/Priority"));
const Priority_2 = __importDefault(require("@civ-clone/core-strategy/Rules/Priority"));
const ProcessYield_1 = __importDefault(require("@civ-clone/core-city/Rules/ProcessYield"));
const NonCombatant_1 = __importDefault(require("@civ-clone/base-unit-trait-non-combatant/NonCombatant"));
const Scribe_1 = __importDefault(require("./Scribe"));
const TurnStart_1 = __importDefault(require("@civ-clone/core-player/Rules/TurnStart"));
const UseScribe_1 = __importDefault(require("./Strategies/UseScribe"));
const BuildCost_1 = require("@civ-clone/core-city-build/Rules/BuildCost");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const processCityYields_1 = __importDefault(require("@civ-clone/base-player/lib/processCityYields"));
const UnitTraits_1 = require("@civ-clone/core-unit/Rules/UnitTraits");
const Yield_2 = require("@civ-clone/core-unit/Rules/Yield");
/** What a Scribe costs to build, in shields. */
exports.SCRIBE_COST = 20;
/** Where the plugin's strategies come among a computer player's: before the set's, for the actions they handle. */
exports.STRATEGY_PRIORITY = 100;
const ownCityAt = (game, unit, tile) => {
    const city = game.cities.getByTile(tile);
    return city !== null && city.player() === unit.player() ? city : null;
};
/** The plugin's rules, classes and strategies, in `game`. */
const register = (game) => {
    const stores = () => game.extension(LoreStore_1.loreStores), storeOf = (player) => stores().forPlayer(player), strategies = [
        new BuildScribe_1.default(game.rules, game.cities, game.cityBuilds, game.units),
        new UseScribe_1.default(game.rules),
    ];
    game.classes.register(Lore_1.default, LoreStore_1.default);
    game.availableCityBuildItems.register(Scribe_1.default);
    game.rules.register(
    // Every city produces a point of lore a turn.
    new Yield_1.default('skeleton:city/yield/lore', new Effect_1.default(() => new Lore_1.default(1, 'skeleton'))), 
    // Collected each turn, as a player's food, shields and trade are, into the player's store.
    new TurnStart_1.default('skeleton:player/turn-start/process-lore', new Effect_1.default((player) => (0, processCityYields_1.default)(player, [Lore_1.default], game.cities, game.rules))), new ProcessYield_1.default('skeleton:city/process-yield/lore', new Criterion_1.default((cityYield) => cityYield instanceof Lore_1.default), new Effect_1.default((cityYield, city) => storeOf(city.player()).add(cityYield.value()))), ...(0, BuildCost_1.buildCost)(Scribe_1.default, exports.SCRIBE_COST, 'skeleton:city/build-cost'), ...(0, Yield_2.unitYield)(Scribe_1.default, 0, 1, 1, 1), 
    // It can't take a city: the sets offer that to any land unit that isn't a non-combatant.
    ...(0, UnitTraits_1.unitTraits)('skeleton:unit/trait', Scribe_1.default, NonCombatant_1.default), 
    // A Scribe in one of its player's cities can chronicle it.
    new Action_1.Action('skeleton:unit/action/chronicle', Action_1.hasMovesLeft, Action_1.isCurrentTile, new Criterion_1.default((unit) => unit instanceof Scribe_1.default), new Criterion_1.default((unit, to) => ownCityAt(game, unit, to) !== null), new Effect_1.default((unit, to, from) => new Chronicle_1.default(from, to, unit, ownCityAt(game, unit, to), storeOf(unit.player()), game.rules))), 
    // The plugin's strategies come first, for the actions they handle: they are registered after the set's, which would
    //  otherwise take every city's choice and every unit's turn before them.
    ...strategies.map((strategy) => new Priority_2.default(`skeleton:strategy/priority/${strategy.constructor.name}`, new Criterion_1.default((action, candidate) => candidate === strategy), new Effect_1.default(() => new Priority_1.default(exports.STRATEGY_PRIORITY)))));
    game.strategies.register(...strategies);
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map