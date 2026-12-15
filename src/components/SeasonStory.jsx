import { libelleJournee } from '../utils/libelleJournee'
import { useEffect, useMemo, useRef, useState } from 'react';
import JerseyAvatar from './JerseyAvatar';
import { translateTeam } from '../utils/teamName';

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export default function SeasonStory({ data, player, club, onClose, journeeInitiale }) {
  const depart = data.findIndex(item => item.numero === journeeInitiale);
  const ouvrirSurJournee = depart >= 0;
  const [index, setIndex] = useState(Math.max(0, depart));
  const [playing, setPlaying] = useState(!ouvrirSurJournee);
  const [intro, setIntro] = useState(!ouvrirSurJournee);
  const [recap, setRecap] = useState(false);
  const [detail, setDetail] = useState(ouvrirSurJournee);
  const [impact, setImpact] = useState(0);
  const runRef = useRef(0);
  const firstName = player?.nom?.split(' ')[0] || player?.initiales || 'Joueur';
  const current = data[index] || data[0];
  const previous = data[Math.max(0, index - 1)];
  const faitsMarquants = useMemo(() => data.reduce((bilan, item, i) => {
    if (i === 0 || item.pointsJournee > bilan.meilleureJournee.pointsJournee) {
      bilan.meilleureJournee = item;
    }
    if (item.rang > 0 && (!bilan.meilleurRang || item.rang < bilan.meilleurRang.rang)) {
      bilan.meilleurRang = item;
    }
    const precedent = data[i - 1];
    const places = precedent?.rang > 0 && item.rang > 0 ? precedent.rang - item.rang : 0;
    if (places > bilan.remontee.places) bilan.remontee = { places, numero: item.numero };
    return bilan;
  }, { meilleureJournee: null, meilleurRang: null, remontee: { places: 0 } }), [data]);
  const dernier = data.at(-1);
  const scenes = useMemo(() => {
    if (!data.length) return [];
    const selection = new Map([[0, 'Le coup d’envoi']]);
    const meilleure = data.indexOf(faitsMarquants.meilleureJournee);
    if (meilleure >= 0) selection.set(meilleure, 'Ta meilleure journée');
    const remontee = data.findIndex(item => item.numero === faitsMarquants.remontee.numero);
    if (remontee >= 0) selection.set(remontee, 'Ta plus forte remontée');
    if (!selection.has(data.length - 1)) selection.set(data.length - 1, 'Aujourd’hui');
    return [...selection].sort(([a], [b]) => a - b);
  }, [data, faitsMarquants]);
  const scene = scenes.findIndex(([i]) => i === index);
  const mouvement = index > 0 && previous?.rang && current?.rang ? previous.rang - current.rang : 0;
  const formatRang = rang => rang === 1 ? '1er' : rang ? `${rang}e` : '—';


  useEffect(() => {
    if (!playing || !data.length) return undefined;
    const run = ++runRef.current;
    const play = async () => {
      setIntro(true);
      setRecap(false);
      setIndex(0);
      await wait(1350);
      if (run !== runRef.current) return;
      setIntro(false);
      for (const [i] of scenes) {
        if (run !== runRef.current) return;
        setIndex(i);
        setImpact(value => value + 1);
        await wait(1750);
      }
      if (run === runRef.current) {
        setRecap(true);
        setPlaying(false);
      }
    };
    play();
    return () => { runRef.current += 1; };
  }, [playing, data, scenes]);

  if (!current) return null;

  const replay = () => {
    runRef.current += 1;
    setDetail(false);
    setPlaying(false);
    requestAnimationFrame(() => setPlaying(true));
  };
  const afficherJournees = () => {
    runRef.current += 1;
    setPlaying(false);
    setIntro(false);
    setRecap(false);
    setDetail(true);
    setIndex(0);
    setImpact(value => value + 1);
  };
  const changerJournee = delta => {
    setIndex(i => Math.max(0, Math.min(data.length - 1, i + delta)));
    setImpact(value => value + 1);
  };
  const afficherBilan = () => {
    runRef.current += 1;
    setPlaying(false);
    setIntro(false);
    setRecap(true);
  };

  return (
    <div className="season-story-modal" role="dialog" aria-modal="true" aria-label={`Film de la saison de ${firstName}`}>
      <style>{`
        .season-story-modal{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:12px;background:rgba(0,5,2,.92);backdrop-filter:blur(14px)}
        .season-story{position:relative;width:min(100%,430px);max-height:calc(100dvh - 24px);overflow:hidden;border:1px solid rgba(219,190,111,.38);border-radius:28px;background:#050d09;color:#f8f3e8;box-shadow:0 35px 110px #000;isolation:isolate}
        .season-story:after{content:"";position:absolute;inset:0;z-index:30;pointer-events:none;box-shadow:inset 0 0 85px rgba(0,0,0,.75);border-radius:inherit}
        .ss-close{position:absolute;right:14px;top:14px;z-index:40;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(5,13,9,.72);color:#fff;font-size:20px}
        .ss-grain{position:absolute;inset:-50%;z-index:29;pointer-events:none;opacity:.045;background:repeating-radial-gradient(circle at 17% 22%,#fff 0 1px,transparent 1px 4px);background-size:7px 7px;animation:ss-grain .22s steps(2) infinite}
        .ss-intro{position:absolute;inset:0;z-index:25;display:grid;place-items:center;text-align:center;background:radial-gradient(circle at 50% 42%,#1a3a28,#030805 70%);transition:opacity .65s,visibility .65s}
        .ss-intro.hidden{opacity:0;visibility:hidden}.ss-intro-shirt{animation:ss-shirt 1.2s cubic-bezier(.15,.8,.2,1) both;filter:drop-shadow(0 20px 24px #000)}
        .ss-intro h2{margin:14px 0 3px;font-size:34px;animation:ss-rise .7s .3s both}.ss-intro p{margin:0;color:#d9bd72;font-size:10px;font-weight:900;letter-spacing:.22em;text-transform:uppercase;animation:ss-rise .7s .5s both}
        .ss-hero{position:relative;height:238px;padding:22px;overflow:hidden;background:radial-gradient(circle at 75% 44%,rgba(30,94,145,.3),transparent 27%),radial-gradient(circle at 82% 46%,rgba(206,35,53,.18),transparent 42%),linear-gradient(155deg,#10271b,#06100b 70%)}
        .ss-hero:before,.ss-hero:after{content:"";position:absolute;top:-25%;width:45%;height:120%;background:linear-gradient(rgba(239,217,142,.16),transparent 72%);filter:blur(9px)}.ss-hero:before{left:-10%;transform:rotate(-18deg);animation:ss-beam 5s infinite alternate}.ss-hero:after{right:-10%;transform:rotate(18deg);animation:ss-beam 5.6s 1s infinite alternate-reverse}
        .ss-brand{position:relative;z-index:2;color:#d9bd72;font-size:10px;font-weight:900;letter-spacing:.15em;text-transform:uppercase}.ss-copy{position:absolute;left:22px;bottom:22px;z-index:2;max-width:58%}.ss-copy small{color:#84938a;text-transform:uppercase;letter-spacing:.12em;font-size:9px;font-weight:900}.ss-copy h2{margin:5px 0 8px;font-size:27px;line-height:1}.ss-copy p{margin:0;color:#d9bd72;font-size:11px;font-weight:800}
        .ss-shirt{position:absolute;right:12px;bottom:5px;z-index:2;animation:ss-float 3.2s ease-in-out infinite;filter:drop-shadow(0 17px 18px #000)}
        .ss-body{padding:18px 21px 16px;background:linear-gradient(rgba(14,31,21,.93),#050d09)}.ss-head{display:flex;justify-content:space-between;align-items:flex-start}.ss-kicker{color:#d9bd72;font-size:9px;font-weight:900;letter-spacing:.13em;text-transform:uppercase}.ss-rank{font-family:Impact,Haettenschweiler,sans-serif;font-size:66px;line-height:.88;animation:ss-impact .58s cubic-bezier(.15,.8,.2,1)}.ss-message{max-width:155px;margin-top:6px;color:#94d88d;font-size:12px;font-weight:900}.ss-j{padding:8px 10px;border:1px solid rgba(217,189,114,.25);border-radius:13px;color:#d9bd72;font-size:18px;font-weight:900;background:rgba(217,189,114,.07)}
        .ss-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:14px}.ss-stat{padding:10px 8px;border:1px solid rgba(255,255,255,.06);border-radius:13px;background:#0d1c13;animation:ss-card .55s cubic-bezier(.15,.8,.2,1) both}.ss-stat:nth-child(2){animation-delay:.05s}.ss-stat:nth-child(3){animation-delay:.1s}.ss-stat small{display:block;color:#748178;font-size:8px;text-transform:uppercase;white-space:nowrap}.ss-stat strong{display:block;margin-top:4px;font-size:16px}.ss-stat .gold{color:#d9bd72}
        .ss-controls{display:flex;gap:10px;align-items:center;padding:0 21px 18px}.ss-controls button{min-height:42px;padding:0 15px;border:1px solid #edd68c;border-radius:13px;background:linear-gradient(135deg,#ead181,#b88b3a);color:#0b110c;font-weight:900}.ss-track{height:5px;flex:1;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden}.ss-fill{height:100%;background:linear-gradient(90deg,#b88b3a,#f1dc91);transition:width .7s cubic-bezier(.2,.8,.2,1)}.ss-count{color:#85938a;font-size:10px}.ss-live{padding:7px;text-align:center;color:#526158;font-size:8px;text-transform:uppercase;letter-spacing:.1em}
        @keyframes ss-grain{to{transform:translate(2%,-2%)}}@keyframes ss-shirt{0%{opacity:0;transform:scale(.5) translateY(35px) rotate(-8deg)}75%{transform:scale(1.08) translateY(-4px)}100%{opacity:1;transform:none}}@keyframes ss-rise{from{opacity:0;transform:translateY(18px);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}@keyframes ss-float{50%{transform:translateY(-8px) rotate(-1.5deg)}}@keyframes ss-beam{to{transform:rotate(6deg) translateX(35px);opacity:.18}}@keyframes ss-impact{0%{opacity:0;transform:translateY(25px) scale(.72);filter:blur(8px)}70%{transform:translateY(-3px) scale(1.07)}100%{opacity:1;transform:none;filter:none}}@keyframes ss-card{from{opacity:0;transform:translateY(15px) rotateX(20deg)}to{opacity:1;transform:none}}
        @media(max-width:390px){.season-story-modal{padding:5px}.season-story{border-radius:21px}.ss-hero{height:220px}.ss-body{padding-left:17px;padding-right:17px}.ss-controls{padding-left:17px;padding-right:17px}.ss-rank{font-size:58px}}
        @media(prefers-reduced-motion:reduce){.season-story-modal *{animation:none!important;transition:none!important}}
        .season-story{overflow-y:auto;max-height:min(820px,calc(100dvh - 24px))}
        .ss-intro h2,.ss-recap h2{font-family:var(--D);text-transform:uppercase;letter-spacing:.035em}
        .ss-intro h2{font-size:clamp(42px,11vw,64px)}
        .ss-delta{display:inline-block;margin-top:8px;padding:3px 8px;border:1px solid currentColor;border-radius:20px;font-size:12px;font-weight:900;color:#a8e994}
        .ss-delta.down{color:#ffa3a3}
        .ss-recap{position:relative;padding:23px 20px 19px;background:radial-gradient(ellipse at 75% 0%,#694e243f,transparent 58%),#0a1610}
        .ss-recap h2{font-size:38px;line-height:1;margin:7px 0 15px}
        .ss-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:13px}
        .ss-fact{padding:9px 10px;border-left:2px solid #d9bd72;background:#ffffff09}
        .ss-fact small{display:block;color:#a8b7ae;font-size:11px}
        .ss-fact strong{font-size:17px}
        .ss-controls .ss-skip{border-color:#d9bd7255;background:#0d1c13;color:#ecd68c}
        .ss-controls button:disabled{opacity:.42;cursor:default}
        .ss-mode{padding:0 21px 12px;text-align:center}
        .ss-mode button{min-height:40px;padding:4px 12px;border:0;background:transparent;color:#ecd68c;font-weight:800;text-decoration:underline}
        .ss-highlight{position:relative;overflow:hidden;padding:18px 20px 20px;background:radial-gradient(ellipse at 86% 30%,#3f553066,transparent 65%),#0a1610}
        .ss-highlight h3{margin:5px 0 14px;font:400 clamp(29px,8vw,48px)/.95 var(--D);text-transform:uppercase;letter-spacing:.04em}
        .ss-scoreline{display:flex;align-items:center;gap:12px}
        .ss-scoreline .ss-rank{color:#f4dd90}
        .ss-before{color:#b4c1b8;font:400 36px/1 var(--D)}
        .ss-highlight-enter{animation:ss-impact .58s cubic-bezier(.15,.8,.2,1) both}
        @media(max-height:700px){.ss-hero{height:170px}.ss-shirt{transform:scale(.8);transform-origin:bottom right;animation:none}}
      `}</style>
      <section className="season-story">
        <div className="ss-grain" />
        <button className="ss-close" type="button" onClick={onClose} aria-label="Fermer">×</button>
        <div className={`ss-intro ${intro ? '' : 'hidden'}`}>
          <div><div className="ss-intro-shirt"><JerseyAvatar club={club} initials={player?.initiales} size={160} /></div><h2>{firstName}</h2><p>Ta saison en accéléré</p></div>
        </div>
        <header className="ss-hero">
          <div className="ss-brand">La Chatte FC · Saison 26/27</div>
          <div className="ss-copy"><small>Progression du joueur</small><h2>{player?.nom}</h2><p>{translateTeam(club) || 'La Chatte FC'}</p></div>
          <div className="ss-shirt"><JerseyAvatar club={club} initials={player?.initiales} size={150} /></div>
        </header>
        {recap ? <main className="ss-recap">
          <div className="ss-kicker">{data.length} journée{data.length > 1 ? 's' : ''} finalisée{data.length > 1 ? 's' : ''}</div>
          <h2>Ton bilan de saison</h2>
          <div className="ss-rank">{formatRang(dernier.rang)}</div>
          <div className="ss-facts">
            <div className="ss-fact"><small>Points cumulés</small><strong>{dernier.points} pts</strong></div>
            <div className="ss-fact"><small>Gains cumulés</small><strong>{dernier.gain.toFixed(2).replace('.', ',')} €</strong></div>
            <div className="ss-fact"><small>Meilleure journée</small><strong>{libelleJournee(faitsMarquants.meilleureJournee.numero)} · {faitsMarquants.meilleureJournee.pointsJournee} pts</strong></div>
            {faitsMarquants.remontee.places > 0
              ? <div className="ss-fact"><small>Plus forte remontée</small><strong>{libelleJournee(faitsMarquants.remontee.numero)} · +{faitsMarquants.remontee.places}</strong></div>
              : <div className="ss-fact"><small>Meilleur rang</small><strong>{formatRang(faitsMarquants.meilleurRang?.rang)}</strong></div>}
          </div>
        </main> : <main className="ss-highlight">
          <div className="ss-highlight-enter" key={impact}>
            <div className="ss-kicker">{libelleJournee(current, 'Journée ')}</div>
            <h3>{detail ? `Bilan · ${libelleJournee(current)}` : scenes[scene]?.[1]}</h3>
            <div className="ss-scoreline">
              {mouvement !== 0 && <span className="ss-before">{formatRang(previous.rang)} →</span>}
              <strong className="ss-rank">{formatRang(current.rang)}</strong>
            </div>
            {mouvement !== 0 && <span className={`ss-delta${mouvement < 0 ? ' down' : ''}`}>{mouvement > 0 ? '↑' : '↓'} {Math.abs(mouvement)} place{Math.abs(mouvement) === 1 ? '' : 's'}</span>}
          </div>
          <div className="ss-stats" key={`stats-${impact}`}><div className="ss-stat"><small>Points cumulés</small><strong>{current.points}</strong></div><div className="ss-stat"><small>Gains cumulés</small><strong className="gold">{current.gain.toFixed(2).replace('.', ',')} €</strong></div><div className="ss-stat"><small>Cette journée</small><strong>+{current.pointsJournee} pts</strong></div></div>
        </main>}
        <footer className="ss-controls">
          {detail ? <>
            <button type="button" className="ss-skip" disabled={index === 0} onClick={() => changerJournee(-1)}>‹ Précédente</button>
            <span className="ss-count" style={{ flex: 1, textAlign: 'center' }}>{index + 1}/{data.length}</span>
            <button type="button" className="ss-skip" disabled={index === data.length - 1} onClick={() => changerJournee(1)}>Suivante ›</button>
          </> : <>
          {recap ? <button type="button" onClick={replay}>▶ Rejouer</button> : <button className="ss-skip" type="button" onClick={afficherBilan}>Voir le bilan</button>}
          <div className="ss-track"><div className="ss-fill" style={{width:`${recap ? 100 : ((scene+1)/scenes.length)*100}%`}}/></div>
          <span className="ss-count">{recap ? scenes.length : scene+1}/{scenes.length}</span>
          </>}
        </footer>
        <div className="ss-mode">
          <button type="button" onClick={detail ? replay : afficherJournees}>{detail ? 'Rejouer les moments forts' : 'Journée par journée'}</button>
        </div>
        <div className="ss-live">Données officielles synchronisées avec Firebase</div>
      </section>
    </div>
  );
}
