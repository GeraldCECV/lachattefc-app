export function libelleJournee(journee, prefixe = 'J') {
  const { id, type, numero } = journee && typeof journee === 'object'
    ? journee
    : { numero: journee };

  // Le numéro peut être seul dans les statistiques et les historiques.
  if (type === 'boxing-day' || id === 'boxing-day' || Number(numero) === 14.5) {
    return 'Boxing Day';
  }

  return `${prefixe}${numero ?? '?'}`;
}
