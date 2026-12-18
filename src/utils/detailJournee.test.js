import { describe, expect, it } from 'vitest';
import { detailJournee } from './detailJournee';

const match = (dom, utcDate) => ({ dom, ext: 'Extérieur', utcDate });

describe('détail officiel reconstitué par match', () => {
  it('conserve les clés de pronostic lorsque les horaires changent', () => {
    const journee = {
      matchesL1: [match('Dimanche', '2026-12-13T20:00:00Z'), null, match('Samedi', '2026-12-12T20:00:00Z')],
      resultats: { l1_0: { h: 2, a: 0 }, l1_2: { h: 0, a: 1 } },
    };
    const pronos = {
      moi: { matchesL1: ['N', null, '2'], jackpotMatches: ['l1_0'], dcSelections: [{ matchKey: 'l1_0', choices: ['1', 'N'] }] },
      autre: { matchesL1: ['1', null, '2'] },
    };
    expect(detailJournee(journee, 'moi', pronos, [])).toMatchObject([
      { key: 'l1_2', prono: '2', points: 1 },
      { key: 'l1_0', prono: '1/N', points: 2, bonuses: ['Double Chance', 'Jackpot'] },
    ]);
  });

  it('applique le missile et le malus sur le match neutralisé', () => {
    const journee = {
      matchesL1: [match('Lyon'), match('Lorient')],
      resultats: { l1_0: { h: 2, a: 0 }, l1_1: { neutralise: true, malusCitrouille: true } },
    };
    const pronos = { moi: { matchesL1: ['2', '1'], citrouilleMauditeMatch: 'l1_1' } };
    const missiles = [{ applique: true, cible: 'moi', matchKey: 'l1_0', pronoImpose: '1' }];
    expect(detailJournee(journee, 'moi', pronos, missiles)).toMatchObject([
      { key: 'l1_0', prono: '1', points: 1, bonuses: ['Missile reçu'] },
      { key: 'l1_1', resultat: 'Neutralisé', points: -1 },
    ]);
  });

  it('lit les scores du Boxing Day et ignore les missiles sur ces matchs', () => {
    const journee = {
      type: 'boxing-day',
      matchesBoxing: [match('Everton')],
      resultats: { boxing_0: { h: 2, a: 1 } },
    };
    const pronos = { moi: { matchesBoxing: ['2-1'] } };
    const missiles = [{ applique: true, cible: 'moi', matchKey: 'boxing_0', pronoImpose: '1-1' }];
    expect(detailJournee(journee, 'moi', pronos, missiles)).toMatchObject([
      { key: 'boxing_0', prono: '2-1', resultat: '2–1', points: 3, bonuses: [] },
    ]);
  });
});
