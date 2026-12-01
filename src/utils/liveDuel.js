export function scenariosLive({ matchs, resultats, classement, moi, pointsMatch }) {
  if (!moi) return [];
  const devant = classement.filter(joueur => joueur.rang < moi.rang).at(-1);

  return matchs.flatMap(match => {
    const score = resultats?.[match.key];
    if (score?.status !== 'IN_PLAY' || score.neutralise ||
        !/^\d+$/.test(score.h) || !/^\d+$/.test(score.a)) return [];

    const actuel = { h: Number(score.h), a: Number(score.a) };
    return ['h', 'a'].flatMap(cote => {
      const suivant = { ...score, ...actuel, [cote]: actuel[cote] + 1 };
      const projection = classement.map(joueur => ({
        ...joueur,
        points: joueur.pointsProvisoires
          - (pointsMatch(joueur.id, match.key, match.isScorer) ?? 0)
          + (pointsMatch(joueur.id, match.key, match.isScorer, suivant) ?? 0),
      }));
      const monTotal = projection.find(joueur => joueur.id === moi.id).points;
      const rang = 1 + projection.filter(joueur => joueur.points > monTotal).length;
      const rival = rang < moi.rang
        ? projection.find(joueur => joueur.id === devant?.id && joueur.points < monTotal)
        : moi.rang === 1 && rang > 1
          ? projection.filter(joueur => joueur.points > monTotal).sort((a, b) => b.points - a.points)[0]
          : null;
      return rival ? [{ match, cote, actuel, suivant, rang, rival, moi }] : [];
    });
  });
}
