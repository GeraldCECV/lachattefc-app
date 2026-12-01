export function bilanJournee(journees, joueurId) {
  const finalisees = journees.filter(j => j.statut === 'resultats' && Object.keys(j.pointsJoueurs || {}).length)
    .sort((a, b) => Number(a.numero) - Number(b.numero));
  const journee = finalisees.at(-1);
  const pts = journee?.pointsJoueurs[joueurId];
  if (!Number.isFinite(pts) || journee.absJoueurs?.includes(joueurId)) return null;

  const joueurs = new Set(finalisees.flatMap(j => Object.keys(j.pointsJoueurs)));
  const centimes = new Map([...joueurs].map(id => [id, 0]));
  let points = 0;
  const film = finalisees.map(j => {
    for (const id of joueurs) {
      centimes.set(id, centimes.get(id) + Math.round((j.gainsJoueurs?.[id] ?? 0) * 100));
    }
    const gain = centimes.get(joueurId);
    const pointsJournee = j.pointsJoueurs[joueurId] ?? 0;
    points += pointsJournee;
    return {
      numero: Number(j.numero),
      rang: 1 + [...centimes.values()].filter(total => total > gain).length,
      points,
      gain: gain / 100,
      pointsJournee,
      gainJournee: j.gainsJoueurs?.[joueurId] ?? 0,
    };
  });

  const precedent = film.at(-2);
  return {
    journee,
    film,
    points: pts,
    rang: 1 + Object.values(journee.pointsJoueurs).filter(total => total > pts).length,
    gain: journee.gainsJoueurs?.[joueurId] ?? 0,
    mouvement: precedent ? precedent.rang - film.at(-1).rang : 0,
  };
}
