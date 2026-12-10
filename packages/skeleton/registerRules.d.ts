import Game from '@civ-clone/core-game/Game';
/** What a Scribe costs to build, in shields. */
export declare const SCRIBE_COST = 20;
/** Where the plugin's strategies come among a computer player's: before the set's, for the actions they handle. */
export declare const STRATEGY_PRIORITY = 100;
/** The plugin's rules, classes and strategies, in `game`. */
export declare const register: (game: Game) => void;
export default register;
