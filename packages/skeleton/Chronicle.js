"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Chronicle = exports.CHRONICLED = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Action_1 = __importDefault(require("@civ-clone/core-unit/Action"));
const Moved_1 = __importDefault(require("@civ-clone/core-unit/Rules/Moved"));
/** How much lore a Scribe records. */
exports.CHRONICLED = 10;
/** A Scribe records its city's lore: its player's store gains `CHRONICLED`, and the Scribe is used up. */
class Chronicle extends Action_1.default {
    constructor(from, to, unit, city, store, ruleRegistry = RuleRegistry_1.instance) {
        super(from, to, unit, ruleRegistry);
        this._city = city;
        this._store = store;
    }
    city() {
        return this._city;
    }
    // `Action.forUnit` rebuilds an action from `(from, to, unit, ruleRegistry)`, which would put the `RuleRegistry` where
    //  the `City` goes.
    forUnit(unit) {
        return new Chronicle(this.from(), this.to(), unit, this._city, this._store, this.ruleRegistry());
    }
    perform() {
        this._store.add(exports.CHRONICLED);
        this.unit().destroy();
        this.ruleRegistry().process(Moved_1.default, this.unit(), this);
    }
}
exports.Chronicle = Chronicle;
exports.default = Chronicle;
//# sourceMappingURL=Chronicle.js.map