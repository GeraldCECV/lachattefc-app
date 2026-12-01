import { useEffect, useRef, useState } from 'react';
import { translateTeam } from '../utils/teamName';
import JerseyAvatar from './JerseyAvatar';
import './live-impact-demo.css';

const rangTexte = rang => rang === 1 ? '1er' : `${rang}e`;

export default function LiveDuel({ scenarios, resultats, moi, getProno, onVoirMatch }) {
  const precedent = useRef([]);
  const [impact, setImpact] = useState(null);

  useEffect(() => {
    const confirme = precedent.current.find(scenario => {
      const score = resultats?.[scenario.match.key];
      return score?.status === 'IN_PLAY' && !score.neutralise
        && Number(score.h) === scenario.suivant.h && Number(score.a) === scenario.suivant.a
        && scenario.moi.rang !== moi?.rang && scenario.rang === moi?.rang;
    });
    precedent.current = scenarios;
    if (confirme) setImpact(confirme);
  }, [scenarios, resultats, moi]);

  useEffect(() => {
    if (!impact) return;
    const timer = window.setTimeout(() => setImpact(null), 12000);
    return () => window.clearTimeout(timer);
  }, [impact]);

  const scoreImpact = impact && resultats?.[impact.match.key];
  const confirme = scoreImpact?.status === 'IN_PLAY'
    && !scoreImpact.neutralise && moi?.rang === impact?.rang
    && Number(scoreImpact.h) === impact?.suivant.h && Number(scoreImpact.a) === impact?.suivant.a;
  const scenario = confirme ? impact : scenarios[0];
  if (!scenario) return null;

  const { match, cote, actuel, suivant, rang, rival } = scenario;
  const avant = scenario.moi.rang;
  const ecart = avant - rang;
  const nom = rival.nom?.split(' ')[0] || rival.initiales || 'ton poursuivant';
  const club = translateTeam(cote === 'h' ? match.dom : match.ext);
  const score = confirme ? suivant : actuel;
  const enjeu = confirme
    ? ecart > 1 ? `Tu gagnes ${ecart} places` : ecart === 1 ? `Tu passes devant ${nom}` : `${nom} te passe devant`
    : ecart > 1 ? `Un but de ${club} et tu gagnes ${ecart} places`
      : ecart === 1 ? `Un but de ${club} et tu passes devant ${nom}`
        : `Un but de ${club} et ${nom} te passe devant`;

  return (
    <section className={`live-duel${confirme ? ' has-goal' : ''}`} aria-label="Le match qui compte">
      <div className="live-duel-meta">
        <span>{translateTeam(match.dom)} – {translateTeam(match.ext)}</span>
        <strong>{score.h}–{score.a}</strong>
      </div>
      <h2 aria-live="polite">{enjeu} · {rangTexte(avant)} → {rangTexte(rang)}</h2>
      <div className="live-duel-footer">
        <div className="live-duel-picks">
          <span><JerseyAvatar club={moi.clubCoeur} initials={moi.initiales} size={18} /> Toi <strong>{getProno(moi.id, match.key)?.val || '—'}</strong></span>
          <span><JerseyAvatar club={rival.clubCoeur} initials={rival.initiales} size={18} /> {nom} <strong>{getProno(rival.id, match.key)?.val || '—'}</strong></span>
        </div>
        <div className="live-duel-actions">
          <button type="button" onClick={() => onVoirMatch(match.key)}>Voir le match</button>
        </div>
      </div>
    </section>
  );
}
