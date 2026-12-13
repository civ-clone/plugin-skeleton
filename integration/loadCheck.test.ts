import { joinedAfterLoad, loadProblems } from './loadCheck';
import { expect } from 'chai';

const atLoad = { 'Player-1': 10, 'Player-2': 12, 'Player-3': 8, 'Player-4': 9 };

describe('the integration check of a load', (): void => {
  it('allows a player who joins after the load, and one who loses their cities', (): void => {
    // As the run that failed once: a fifth player joined, with a store of their own, and one player's lore didn't grow.
    const report = {
      loreAtLoad: atLoad,
      loreLater: {
        'Player-1': 20,
        'Player-2': 25,
        'Player-3': 8,
        'Player-4': 15,
        'Player-5': 2,
      },
      storesLater: 5,
      withCitiesLater: ['Player-1', 'Player-2', 'Player-4', 'Player-5'],
    };

    expect(loadProblems(report)).to.deep.equal([]);
    expect(joinedAfterLoad(report)).to.deep.equal(['Player-5']);
    expect(report.storesLater - joinedAfterLoad(report).length).to.equal(4);
  });

  it("finds a player with cities whose lore didn't grow", (): void => {
    expect(
      loadProblems({
        loreAtLoad: atLoad,
        loreLater: { ...atLoad, 'Player-1': 20, 'Player-2': 25 },
        storesLater: 4,
        withCitiesLater: ['Player-1', 'Player-2', 'Player-3', 'Player-4'],
      })
    ).to.deep.equal([
      'Player-3 has cities and gathered no more',
      'Player-4 has cities and gathered no more',
    ]);
  });

  it('finds a store made again, and a store gone', (): void => {
    const { 'Player-4': gone, ...rest } = atLoad;

    expect(
      loadProblems({
        loreAtLoad: atLoad,
        loreLater: Object.fromEntries(
          Object.entries(rest).map(([id, lore]) => [id, lore + 5])
        ),
        storesLater: 4,
        withCitiesLater: Object.keys(rest),
      })
    ).to.deep.equal(["Player-4's store is gone", '4 stores for 3 players']);
    expect(gone).to.equal(9);
  });
});
