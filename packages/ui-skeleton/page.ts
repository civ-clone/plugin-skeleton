/// <reference path="./images.d.ts" />
import { GameScope } from '@civ-clone/ui-platform/lib/registry';
import {
  playerStats,
  yieldStatPill,
} from '@civ-clone/ui-hud/components/PlayerDetails';
import { pluginArt } from '@civ-clone/ui-assets/lib/pluginArt';
import scribe from './art/scribe.png';
import { yieldKinds } from '@civ-clone/ui-assets/lib/yieldKinds';

/**
 * The skeleton's page part (civ-clone/web-renderer#1823), started in a game that has the plugin: Lore gets a row in
 *  the city screen, after Research, and a pill in the top bar with what the empire gathers a turn, and the Scribe has
 *  its sprite on the square pixel-art map (#1822). Other packs draw it as a marker. Everything is registered through
 *  `scope`, so it goes when the game is left.
 */
export default (scope: GameScope): void => {
  scope.register(yieldKinds, 'Lore', { order: 65, row: true });
  scope.register(playerStats, 'lore', {
    order: 45,
    pill: yieldStatPill('Lore'),
  });
  scope.register(pluginArt, 'skeleton', {
    packs: ['civ1-pixelart'],
    sprites: { 'units/scribe': scribe },
  });
};
