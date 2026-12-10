import { GameScope } from '@civ-clone/ui-platform/lib/registry';
import {
  playerStats,
  yieldStatPill,
} from '@civ-clone/ui-hud/components/PlayerDetails';
import { yieldKinds } from '@civ-clone/ui-assets/lib/yieldKinds';

/**
 * The skeleton's page part (civ-clone/web-renderer#1823), started in a game that has the plugin: Lore gets a row in
 *  the city screen, after Research, and a pill in the top bar with what the empire gathers a turn. Everything is
 *  registered through `scope`, so it goes when the game is left.
 */
export default (scope: GameScope): void => {
  scope.register(yieldKinds, 'Lore', { order: 65, row: true });
  scope.register(playerStats, 'lore', {
    order: 45,
    pill: yieldStatPill('Lore'),
  });
};
