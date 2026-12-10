"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loreStores = exports.LoreStoreRegistry = exports.LoreStore = void 0;
const DataObject_1 = require("@civ-clone/core-data-object/DataObject");
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const Extension_1 = require("@civ-clone/core-game/Extension");
/** How much lore a player has. It is the plugin's own saved state, kept in the `skeleton:lore` extension. */
class LoreStore extends DataObject_1.DataObject {
    constructor(player, registry, value = 0) {
        super();
        this._loreStoreRegistry = registry;
        this._player = player;
        this._value = value;
        this.addKey('player', 'value');
    }
    add(value) {
        this._value += value;
    }
    player() {
        return this._player;
    }
    registry() {
        return this._loreStoreRegistry;
    }
    value() {
        return this._value;
    }
}
exports.LoreStore = LoreStore;
LoreStore.transient = ['_id', '_keys', '_loreStoreRegistry'];
class LoreStoreRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(LoreStore);
    }
    /** The player's store, made the first time it is asked for, so a game loaded from before has one too. */
    forPlayer(player) {
        const existing = this.entries().find((store) => store.player() === player);
        if (existing) {
            return existing;
        }
        const store = new LoreStore(player, this);
        this.register(store);
        return store;
    }
}
exports.LoreStoreRegistry = LoreStoreRegistry;
exports.loreStores = (0, Extension_1.defineExtension)('skeleton:lore', {
    create: () => new LoreStoreRegistry(),
    disposition: 'state',
    collaborator: '_loreStoreRegistry',
});
exports.default = LoreStore;
//# sourceMappingURL=LoreStore.js.map