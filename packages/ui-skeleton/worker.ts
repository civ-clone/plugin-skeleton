import Lore from '@civ-clone/skeleton/Lore';
import Scribe from '@civ-clone/skeleton/Scribe';
import { contribute } from '@civ-clone/ui-worker-client/contributions';

// The skeleton's worker part (civ-clone/web-renderer#1819), loaded in a game that has the plugin: Lore is a concept in
//  the Civilopedia, linked to the Scribe that records it.
contribute('@civ-clone/ui-skeleton', {
  civilopedia: () => [{ Item: Lore, kind: 'concept', links: [Scribe] }],
});
