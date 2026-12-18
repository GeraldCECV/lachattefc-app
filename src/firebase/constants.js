import { db, auth } from './config.js';
import { doc, setDoc, collection, writeBatch } from 'firebase/firestore';

// Les 14 joueurs extraits du code de Baptiste
export const JOUEURS = [
  { id: 'kmel', nom: 'Kamel Menlaikhaf', initiales: 'KM', role: 'admin' },
  { id: 'sim', nom: 'Simon Galloyer', initiales: 'SG', role: 'joueur' },
  { id: 'mat', nom: 'Mathieu Plet', initiales: 'MP', role: 'admin' },
  { id: 'tibo', nom: 'Thibault Plet', initiales: 'TP', role: 'joueur' },
  { id: 'jo', nom: 'Jonathan', initiales: 'JO', role: 'joueur' },
  { id: 'batist', nom: 'Baptiste Claire', initiales: 'BC', role: 'admin' },
  { id: 'krim', nom: 'Karim', initiales: 'KR', role: 'joueur' },
  { id: 'raf', nom: 'Rafael Sortais', initiales: 'RS', role: 'joueur' },
  { id: 'jerem', nom: 'Jérémie Galloyer', initiales: 'JG', role: 'joueur' },
  { id: 'juz', nom: 'Juz', initiales: 'JZ', role: 'joueur' },
  { id: 'max', nom: 'Maxence', initiales: 'MX', role: 'joueur' },
  { id: 'gerald', nom: 'Gérald', initiales: 'GE', role: 'admin' },
  { id: 'nico', nom: 'Nicolas', initiales: 'NC', role: 'joueur' },
  { id: 'thomas', nom: 'Thomas', initiales: 'TH', role: 'joueur' },
  { id: 'michael', nom: 'Michael Daigneau', initiales: 'MD', role: 'joueur' },
  { id: 'vincent', nom: 'Vincent Fouqueray', initiales: 'VF', role: 'joueur' },
];

// Bonus de départ par saison (selon le règlement)
export const BONUS_DEPART = {
  missile: 3,
  jackpot: 3,
  doubleChance: 4,
};

// Barème des gains par journée (règlement Article 8) — 16 joueurs, pot 80€
export const GAINS_BOXING_DAY = { 1: 12, 2: 9, 3: 7, 4: 4 };

export const GAINS_JOURNEE = {
  1: 24,
  2: 16,
  3: 12,
  4: 9,
  5: 7,
  6: 5,
  7: 4,
  8: 3,
};
export const GAIN_TOTAL_J = 80;

// Les 18 clubs de Ligue 1 saison 2026/27
export const CLUBS_L1_2627 = [
  'Angers SCO',
  'AJ Auxerre',
  'Stade Brestois 29',
  'Le Havre AC',
  'Le Mans FC',
  'RC Lens',
  'LOSC Lille',
  'FC Lorient',
  'Olympique Lyonnais',
  'Olympique de Marseille',
  'AS Monaco',
  'OGC Nice',
  'Paris FC',
  'Paris Saint-Germain',
  'Stade Rennais FC',
  'RC Strasbourg',
  'Toulouse FC',
  'ESTAC Troyes',
];

// Paris Annexe — mises par catégorie (Article à définir dans le règlement)
export const MISES_PARIS_ANNEXE = {
  podium: 2,
  ldc: 1,
  europa: 1,
  buteur: 1,
  passeur: 1,
};

// Règles de points
export const POINTS = {
  // Match 1N2 normal
  bonResult: 1,
  bonResultSurprise: 2, // ≤25% des joueurs
  // Match scorer
  scorerExact: 3,
  scorerBonEcart: 2,
  scorerBonneIssue: 1,
  scorerSurprise: 2, // ≤25% bonne issue
  scorerMax: 3,
  // Pénalité absence
  absencePenalite: -1,
  // Seuil surprise
  seuilSurprise: 0.25,
};

export const miseJournee = (journee) => journee?.type === 'boxing-day' ? 2 : 5;

export const miseCumulee = (joueur) => joueur?.misesTotal ?? (joueur?.journeesJouees ?? 0) * miseJournee();

export function gainsBoxingDay(points) {
  const classement = Object.entries(points).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const gains = {};
  let premier = 0;
  while (premier < classement.length) {
    let fin = premier + 1;
    while (fin < classement.length && classement[fin][1] === classement[premier][1]) fin++;
    let centimes = 0;
    for (let rang = premier + 1; rang <= fin; rang++) {
      centimes += (GAINS_BOXING_DAY[rang] || 0) * 100;
    }
    const nombre = fin - premier;
    for (let i = premier; i < fin; i++) {
      gains[classement[i][0]] =
        (Math.floor(centimes / nombre) + Number(i - premier < centimes % nombre)) / 100;
    }
    premier = fin;
  }
  return gains;
}
