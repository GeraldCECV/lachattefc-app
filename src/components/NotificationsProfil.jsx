import { useEffect, useRef, useState } from 'react';
import { activerNotifications, statutNotifications, testerAppareil } from '../services/pushNotifications';

const libelles = {
  installer: 'Sur iPhone ou iPad, touche Partager → Sur l’écran d’accueil, puis ouvre La Chatte FC depuis cette icône.',
  incompatible: 'Les notifications web sont indisponibles dans ce navigateur. Essaie Chrome sur Android ou l’appli installée sur iPhone.',
  bloque: 'Notifications bloquées. Autorise-les pour La Chatte FC dans les réglages de ton appareil ou du navigateur.',
  attente: 'Connexion au service de notifications…',
  indisponible: 'Service de notifications indisponible. Recharge la page et vérifie ta connexion.',
  actif: 'Abonnement actif sur cet appareil.',
  inactif: 'Notifications à activer sur cet appareil.',
};

export default function NotificationsProfil({ uid }) {
  const [statut, setStatut] = useState(statutNotifications);
  const [action, setAction] = useState(null);
  const [message, setMessage] = useState(null);
  const testId = useRef(null);

  useEffect(() => {
    const debut = Date.now();
    const verifier = () => {
      const courant = statutNotifications();
      setStatut(courant === 'attente' && Date.now() - debut > 12000 ? 'indisponible' : courant);
    };
    const timer = window.setInterval(verifier, 1000);
    window.addEventListener('focus', verifier);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', verifier);
    };
  }, []);

  const agir = async (type) => {
    setAction(type);
    setMessage(null);
    try {
      if (type === 'activer') {
        if (await activerNotifications(uid)) setMessage('Tu peux maintenant tester la réception.');
      } else {
        testId.current ||= crypto.randomUUID();
        const resultat = await testerAppareil(uid, testId.current);
        testId.current = null;
        setMessage(resultat.statut === 'accepte'
          ? 'Test accepté. Vérifie la notification sur cet appareil.'
          : 'Cet appareil ne figure plus parmi les abonnés. Réactive les notifications.');
      }
      setStatut(statutNotifications());
    } catch (error) {
      if (!['functions/unavailable', 'functions/deadline-exceeded'].includes(error.code)) testId.current = null;
      setMessage(error.message || 'Action impossible. Réessaie dans un instant.');
    } finally {
      setAction(null);
    }
  };

  return (
    <section className="card" style={{ margin: '0 16px 16px', padding: 14 }}>
      <h2 style={{ fontSize: 13, marginBottom: 8 }}>🔔 Notifications</h2>
      <p style={{ fontSize: 12, marginBottom: 8 }}>{libelles[statut]}</p>
      {['actif', 'inactif'].includes(statut) && (
        <button type="button" className="btn btn-secondary" disabled={Boolean(action)}
          onClick={() => agir(statut === 'actif' ? 'test' : 'activer')}>
          {action ? 'En cours…' : statut === 'actif' ? 'Tester cet appareil' : 'Activer les notifications'}
        </button>
      )}
      {message && <p role="status" style={{ fontSize: 12, marginTop: 8 }}>{message}</p>}
    </section>
  );
}
