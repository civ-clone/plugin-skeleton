import ActiveUnit from '@civ-clone/base-player-action-active-unit/ActiveUnit';
import Chronicle from '../Chronicle';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Scribe from '../Scribe';
import Strategy from '@civ-clone/core-strategy/Strategy';
import Unit from '@civ-clone/core-unit/Unit';

const chronicleFor = (unit: Unit): Chronicle | null =>
  (unit.actions().find((action) => action instanceof Chronicle) as
    | Chronicle
    | undefined) ?? null;

/** A computer player's Scribe in one of its cities chronicles it there. */
export class UseScribe extends Strategy {
  handles(action: PlayerAction): boolean {
    return (
      action instanceof ActiveUnit &&
      action.value() instanceof Scribe &&
      chronicleFor(action.value()) !== null
    );
  }

  attempt(action: PlayerAction<Unit>): boolean {
    const chronicle = chronicleFor(action.value());

    if (chronicle === null) {
      return false;
    }

    action.value().action(chronicle);

    return true;
  }
}

export default UseScribe;
