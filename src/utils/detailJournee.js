import { calcPoints1N2, calcPointsScorer, getDcChoicesFor, isCitrouilleMauditeOn, isJackpotOn, issueMatch } from '../scoring.js';
import { LIVE_ORDER, trierMatchsLive } from './liveMatchOrder.js';

const SCORE = /^\d+-\d+$/;

export function detailJournee(journee, uid, pronos, missiles) {
  const boxing = journee.type === 'boxing-day';
  const joueurs = Object.keys(pronos);
  const missilesAppliques = new Map(
    (boxing ? [] : missiles)
      .filter(missile => missile.applique && missile.cible && missile.matchKey && missile.pronoImpose)
      .map(missile => [`${missile.cible}/${missile.matchKey}`, missile.pronoImpose]),
  );
  const matchs = [
    { ...journee.matchScorer, key: 'scorer', champ: 'matchScorer', scorer: true },
    ...(journee.matchesL1 || []).map((match, index) => ({
      ...match, key: `l1_${index}`, champ: 'matchesL1', index,
      scorer: journee.scorerOnly || match?.scorer,
    })),
    ...(journee.matchesBoxing || []).map((match, index) => ({
      ...match, key: `boxing_${index}`, champ: 'matchesBoxing', index, scorer: true,
    })),
    { ...journee.matchEuro, key: 'euro', champ: 'matchEuro', scorer: false },
  ].filter(match => match.dom && match.ext)
    .map((match, ordreInitial) => ({ ...match, ordreInitial }));

  function choix(joueurId, match) {
    const bulletin = pronos[joueurId];
    const missile = missilesAppliques.get(`${joueurId}/${match.key}`);
    const dc = !match.scorer && !missile ? getDcChoicesFor(bulletin, match.key) : null;
    const valeur = match.index === undefined ? bulletin?.[match.champ] : bulletin?.[match.champ]?.[match.index];
    return { valeur: dc?.join('/') ?? missile ?? valeur, dc, missile };
  }

  return trierMatchsLive(matchs, journee.resultats, LIVE_ORDER.CHRONOLOGIQUE).map(match => {
    const prono = choix(uid, match);
    const bulletin = pronos[uid];
    const resultat = journee.resultats?.[match.key];
    const bonuses = [
      prono.missile && 'Missile reçu',
      prono.dc && 'Double Chance',
      !match.scorer && isJackpotOn(bulletin, match.key) && 'Jackpot',
      !match.scorer && isCitrouilleMauditeOn(bulletin, match.key) && 'Citrouille maudite',
    ].filter(Boolean);
    const detail = { ...match, prono: prono.valeur, resultat: null, points: null, bonuses };
    if (resultat?.neutralise) {
      const malus = match.champ === 'matchesL1' && resultat.malusCitrouille && bulletin?.citrouilleMauditeMatch === match.key;
      return { ...detail, resultat: 'Neutralisé', points: bulletin ? (malus ? -1 : 0) : null };
    }

    if (resultat?.h == null || resultat?.a == null || resultat.h === '' || resultat.a === '') {
      return { ...detail, resultat: resultat?.status === 'POSTPONED' ? 'Reporté' : null };
    }
    const [dom, ext] = [resultat.h, resultat.a].map(Number);
    if (![dom, ext].every(Number.isInteger)) return detail;

    const issue = issueMatch(dom, ext);
    const bonneIssue = valeur => SCORE.test(valeur || '') && issueMatch(...valeur.split('-').map(Number)) === issue;
    const bons = joueurs.filter(joueur => {
      const selection = choix(joueur, match);
      if (match.scorer) return bonneIssue(selection.valeur);
      return selection.dc ? selection.dc.includes(issue) : selection.valeur === issue;
    }).length;
    const valeur = prono.dc ? (prono.dc.includes(issue) ? issue : null) : prono.valeur;
    let points = null;
    if (bulletin) {
      points = match.scorer
        ? calcPointsScorer(valeur, dom, ext, bons, joueurs.length)
        : calcPoints1N2(bulletin, valeur, issue, bons, joueurs.length, match.key);
    }
    const [domProno, extProno] = bonneIssue(valeur) ? valeur.split('-').map(Number) : [];
    const surprise = match.scorer
      ? domProno !== undefined && domProno - extProno !== dom - ext
      : valeur === issue;
    if (surprise && bons / joueurs.length <= 0.25) bonuses.push('Surprise');
    return { ...detail, resultat: `${dom}–${ext}`, points };
  });
}
