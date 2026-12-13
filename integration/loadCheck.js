// What's wrong with the lore stores after a load, from what `play.ts`'s `load` scenario reports: each player's lore as
//  the save was loaded (`loreAtLoad`) and some turns later (`loreLater`), by player id, how many stores there were
//  then (`storesLater`), and which players had a city then (`withCitiesLater`).
//
// A store a load left unlinked, or made again, is what this is for: every player at the load still has their store,
//  and one player one store. A player who joins after the load (a civil war's, say) gets a store of their own, which
//  is no store made again. A player at the load with a city later gathers more, a point a city each turn; one with no
//  city later (destroyed, say) needn't have.
const loadProblems = ({
  loreAtLoad,
  loreLater,
  storesLater,
  withCitiesLater,
}) => [
  ...Object.keys(loreAtLoad)
    .filter((id) => !(id in loreLater))
    .map((id) => `${id}'s store is gone`),
  ...Object.keys(loreAtLoad)
    .filter(
      (id) =>
        id in loreLater &&
        withCitiesLater.includes(id) &&
        !(loreLater[id] > loreAtLoad[id])
    )
    .map((id) => `${id} has cities and gathered no more`),
  ...(storesLater === Object.keys(loreLater).length
    ? []
    : [`${storesLater} stores for ${Object.keys(loreLater).length} players`]),
];

// The players with a store later who had none at the load: those who joined after it.
const joinedAfterLoad = ({ loreAtLoad, loreLater }) =>
  Object.keys(loreLater).filter((id) => !(id in loreAtLoad));

module.exports = { loadProblems, joinedAfterLoad };
