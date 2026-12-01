import { useState } from 'react';
import { createPortal } from 'react-dom';
import JerseyAvatar from './JerseyAvatar';
import SeasonStory from './SeasonStory';
import TeamLogo from './TeamLogo';
import { translateTeam } from '../utils/teamName';
import './journee-recap-demo.css';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 });

export default function JourneeRecap({ bilan, joueur, matchs, chargement, erreur }) {
  const [filmOuvert, setFilmOuvert] = useState(false);
  const { journee, film, points, rang, gain, mouvement } = bilan;
  const titre = journee.type === 'boxing-day' ? 'Boxing Day' : `J${journee.numero}`;
  const meilleur = matchs?.reduce((top, match) => match.points > (top?.points ?? 0) ? match : top, null);
  const libelleMouvement = mouvement === 0 ? 'Même place au général'
    : `${mouvement > 0 ? '↑' : '↓'} ${Math.abs(mouvement)} place${Math.abs(mouvement) === 1 ? '' : 's'} au général`;
  const ecart = matchs ? points - matchs.reduce((total, match) => total + (match.points ?? 0), 0) : 0;
  const penalite = journee.penalites?.[joueur.id] ?? 0;

  return (
    <details className="journee-recap-demo">
      <summary>
        <span className="journee-recap-intro">
          <span>
            <span className="journee-recap-label">{titre} · Résultats officiels</span>
            <strong>Mon récap de journée</strong>
          </span>
          <JerseyAvatar club={joueur.clubCoeur} initials={joueur.initiales} size={49} />
        </span>
        <span className="journee-recap-stats">
          <span><strong>{rang === 1 ? '1er' : `${rang}e`}</strong><small>de la journée</small></span>
          <span><strong>{points} pts</strong><small>marqués</small></span>
          <span><strong>{euros.format(gain)}</strong><small>de gains</small></span>
        </span>
        <span className="journee-recap-highlight">
          <strong>{libelleMouvement}</strong>
          {meilleur && <span>{meilleur.motif} · {translateTeam(meilleur.dom)}–{translateTeam(meilleur.ext)}</span>}
        </span>
        <span className="journee-recap-action"><span className="recap-ouvrir">Revoir ma journée ↓</span><span className="recap-fermer">Replier le récap ↑</span></span>
      </summary>

      <div className="journee-recap-detail">
        <h2>Mes points, match par match</h2>
        {chargement && <p>Chargement des matchs…</p>}
        {erreur && <p>Détail des matchs indisponible.</p>}
        {matchs && (matchs.length ? (
          <ul>
            {matchs.map(match => (
              <li key={match.key}>
                <div>
                  <div className="journee-recap-fixture">
                    <TeamLogo name={match.dom} size={19} /><TeamLogo name={match.ext} size={19} />
                    <strong>{translateTeam(match.dom)} – {translateTeam(match.ext)} · {match.score}</strong>
                  </div>
                  <small>{[match.choix && `Joué ${match.choix}`, match.motif].filter(Boolean).join(' · ')}</small>
                </div>
                <strong className="journee-recap-points">{match.points == null ? '—' : `${match.points} pt${Math.abs(match.points) > 1 ? 's' : ''}`}</strong>
              </li>
            ))}
            {ecart !== 0 && <li><span>{ecart === penalite ? 'Pénalité de la journée' : 'Écart avec le total officiel'}</span><strong>{ecart > 0 ? '+' : ''}{ecart} pt{Math.abs(ecart) > 1 ? 's' : ''}</strong></li>}
          </ul>
        ) : <p>Aucun détail de match disponible pour cette journée.</p>)}
        <button type="button" className="btn btn-secondary" onClick={() => setFilmOuvert(true)}>Voir cette journée dans le film de ma saison</button>
      </div>

      {filmOuvert && createPortal(
        <SeasonStory data={film} player={joueur} club={joueur.clubCoeur} journeeInitiale={Number(journee.numero)} onClose={() => setFilmOuvert(false)} />,
        document.body
      )}
    </details>
  );
}
