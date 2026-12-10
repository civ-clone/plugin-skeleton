"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UseScribe = void 0;
const ActiveUnit_1 = __importDefault(require("@civ-clone/base-player-action-active-unit/ActiveUnit"));
const Chronicle_1 = __importDefault(require("../Chronicle"));
const Scribe_1 = __importDefault(require("../Scribe"));
const Strategy_1 = __importDefault(require("@civ-clone/core-strategy/Strategy"));
const chronicleFor = (unit) => {
    var _a;
    return (_a = unit.actions().find((action) => action instanceof Chronicle_1.default)) !== null && _a !== void 0 ? _a : null;
};
/** A computer player's Scribe in one of its cities chronicles it there. */
class UseScribe extends Strategy_1.default {
    handles(action) {
        return (action instanceof ActiveUnit_1.default &&
            action.value() instanceof Scribe_1.default &&
            chronicleFor(action.value()) !== null);
    }
    attempt(action) {
        const chronicle = chronicleFor(action.value());
        if (chronicle === null) {
            return false;
        }
        action.value().action(chronicle);
        return true;
    }
}
exports.UseScribe = UseScribe;
exports.default = UseScribe;
//# sourceMappingURL=UseScribe.js.map