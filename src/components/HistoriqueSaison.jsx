import { useEffect, useId, useRef, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { detailJournee } from '../utils/detailJournee';
import { libelleJournee } from '../utils/libelleJournee';
import { translateTeam } from '../utils/teamName';
import TeamLogo from './TeamLogo';
import './historique-saison.css';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 });
const rang = place => place == null ? '—' : `${place}${place === 1 ? 'er' : 'e'}`;
const signe = valeur => valeur > 0 ? `+${valeur}` : String(valeur).replace('-', '−');

export default function HistoriqueSaison({ journees, joueurId, onVoirFilm }) {
  const [selection, setSelection] = useState(null);
  const [detailOuvert, setDetailOuvert] = useState(false);
  const [tentative, setTentative] = useState(0);
  const [detailCharge, setDetailCharge] = useState(null);
  const cache = useRef(new Map());
  const frise = useRef(null);
  const detailId = useId();
  const indexSelection = journees.findIndex(j => j.id === selection);
  const index = indexSelection < 0 ? journees.length - 1 : indexSelection;
  const journee = journees[index];
  const id = journee?.id;

  useEffect(() => {
    const barre = frise.current;
    const active = barre?.querySelector('[aria-pressed="true"]');
    if (active) barre.scrollLeft += active.getBoundingClientRect().left - barre.getBoundingClientRect().left
      - (barre.clientWidth - active.clientWidth) / 2;
  }, [id]);

  useEffect(() => {
    if (!detailOuvert || !id || !joueurId) return;
    const cle = `${joueurId}/${id}`;
    const enCache = cache.current.get(cle);
    if (enCache) {
      setDetailCharge(enCache);
      return;
    }

    let active = true;
    setDetailCharge({ cle, chargement: true });

    async function charger() {
      try {
        const [jour, bulletins, missiles] = await Promise.all([
          getDoc(doc(db, 'journees', id)),
          getDocs(collection(db, 'journees', id, 'pronos')),
          getDocs(collection(db, 'journees', id, 'missiles')),
        ]);
        if (jour.data()?.statut !== 'resultats') throw new Error('Résultats indisponibles');
        const pronos = Object.fromEntries(bulletins.docs.map(bulletin => [bulletin.id, bulletin.data()]));
        const matchs = detailJournee(jour.data(), joueurId, pronos, missiles.docs.map(missile => missile.data()));
        const resultat = { cle, matchs };
        if (active) {
          cache.current.set(cle, resultat);
          setDetailCharge(resultat);
        }
      } catch {
        if (active) setDetailCharge({ cle, erreur: true });
      }
    }

    charger();
    return () => { active = false; };
  }, [detailOuvert, id, joueurId, tentative]);

  if (!journee) return null;

  const precedente = journees[index - 1];
  const mouvement = precedente?.rang != null && journee.rang != null ? precedente.rang - journee.rang : null;
  const detail = detailCharge?.cle === `${joueurId}/${id}` ? detailCharge : null;
  const totalParMatch = detail?.matchs?.reduce((total, match) => total + (match.points ?? 0), 0);
  const ajustement = totalParMatch == null || journee.absent ? 0 : journee.pointsJournee - totalParMatch;

  function choisir(prochaine) {
    setSelection(prochaine.id);
    setDetailOuvert(false);
  }

  return (
    <section className="historique-saison" aria-label="Historique de ma saison">
      <header className="historique-saison__en-tete">
        <h2>Mon historique</h2>
        <button type="button" className="historique-saison__film" onClick={() => onVoirFilm(journee.numero)}>
          🎬 Voir le film
        </button>
      </header>
      <div className="historique-saison__frise" ref={frise} role="group" aria-label="Choisir une journée finalisée">
        {journees.map(j => (
          <button type="button" key={j.id} aria-pressed={j.id === id} onClick={() => choisir(j)}>
            {libelleJournee(j)}
          </button>
        ))}
      </div>
      <div className="historique-saison__carte" aria-live="polite">
        <h3>{libelleJournee(journee, 'Journée ')}{journee.absent && ' · Absence'}</h3>
        <dl className="historique-saison__chiffres">
          <div><dt>Place du jour</dt><dd>{rang(journee.rangJournee)}</dd></div>
          <div><dt>Points</dt><dd>{journee.absent ? '—' : journee.pointsJournee}</dd></div>
          <div><dt>Gains</dt><dd>{euros.format(journee.gainJournee)}</dd></div>
        </dl>
        <p className="historique-saison__general">
          <strong>{rang(journee.rang)} au général</strong>
          {mouvement !== null && <span>{mouvement === 0 ? 'Même place' : `${signe(mouvement)} ${Math.abs(mouvement) === 1 ? 'place' : 'places'}`}</span>}
        </p>
        <button type="button" className="historique-saison__ouvrir" aria-expanded={detailOuvert}
          aria-controls={detailId} onClick={() => setDetailOuvert(valeur => !valeur)}>
          Détail des matchs <span aria-hidden="true">{detailOuvert ? '−' : '+'}</span>
        </button>
        <div id={detailId} hidden={!detailOuvert} aria-busy={detailOuvert && (!detail || detail.chargement)}>
          {detailOuvert && (!detail || detail.chargement) && <p role="status">Chargement des matchs…</p>}
          {detailOuvert && detail?.erreur && (
            <p role="status">Détail indisponible. <button type="button" onClick={() => setTentative(n => n + 1)}>Réessayer</button></p>
          )}
          {detailOuvert && detail?.matchs?.length === 0 && <p>Aucun détail de match pour cette journée.</p>}
          {detailOuvert && detail?.matchs?.length > 0 && (
            <ul className="historique-saison__matchs">
              {detail.matchs.map(match => (
                <li key={match.key}>
                  <div className="historique-saison__affiche">
                    <TeamLogo name={match.dom} size={19} />
                    <span>{translateTeam(match.dom)} – {translateTeam(match.ext)}</span>
                    <TeamLogo name={match.ext} size={19} />
                  </div>
                  <span className="historique-saison__score">
                    Prono {match.prono || '—'} · Résultat {match.resultat || '—'}
                    {match.bonuses.length > 0 && ` · ${match.bonuses.join(' · ')}`}
                  </span>
                  <strong className="historique-saison__points" data-negatif={match.points < 0}>
                    {match.points == null ? '—' : `${signe(match.points)} pt${Math.abs(match.points) > 1 ? 's' : ''}`}
                  </strong>
                </li>
              ))}
              {ajustement !== 0 && (
                <li className="historique-saison__ajustement">
                  <span>{ajustement === -1 && precedente?.absent ? 'Pénalité d’absence' : 'Ajustement au total officiel'}</span>
                  <strong>{signe(ajustement)} pt{Math.abs(ajustement) === 1 ? '' : 's'}</strong>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
