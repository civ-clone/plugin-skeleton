"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildScribe = void 0;
const CityBuild_1 = __importDefault(require("@civ-clone/core-city-build/CityBuild"));
const Scribe_1 = __importDefault(require("../Scribe"));
const Strategy_1 = __importDefault(require("@civ-clone/core-strategy/Strategy"));
/** A computer player's city builds a Scribe when the player has none, and no city of theirs is building one. */
class BuildScribe extends Strategy_1.default {
    constructor(ruleRegistry, cities, cityBuilds, units) {
        super(ruleRegistry);
        this._cities = cities;
        this._cityBuilds = cityBuilds;
        this._units = units;
    }
    handles(action) {
        if (!(action.value() instanceof CityBuild_1.default)) {
            return false;
        }
        const player = action.player(), cityBuild = action.value();
        return (cityBuild.available().some((item) => item.item() === Scribe_1.default) &&
            !this._units
                .getByPlayer(player)
                .some((unit) => unit instanceof Scribe_1.default) &&
            !this._cities
                .getByPlayer(player)
                .some((city) => { var _a; return ((_a = this._cityBuilds.getByCity(city).building()) === null || _a === void 0 ? void 0 : _a.item()) === Scribe_1.default; }));
    }
    attempt(action) {
        if (!this.handles(action)) {
            return false;
        }
        action.value().build(Scribe_1.default);
        return true;
    }
}
exports.BuildScribe = BuildScribe;
exports.default = BuildScribe;
//# sourceMappingURL=BuildScribe.js.map