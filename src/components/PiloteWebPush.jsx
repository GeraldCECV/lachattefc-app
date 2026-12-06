import { useEffect, useRef, useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';

const scope = '/push/direct/';
const appeler = nom => httpsCallable(getFunctions(undefined, 'us-central1'), nom);
const decodeCle = cle => Uint8Array.from(atob(cle.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

function attendreActivation(registration) {
  const worker = registration.active || registration.waiting || registration.installing;
  if (!worker) return Promise.reject(new Error('Le canal direct n’a pas pu être installé.'));
  return new Promise((resolve, reject) => {
    const terminer = erreur => {
      clearTimeout(delai);
      worker.removeEventListener('statechange', verifier);
      if (erreur) reject(erreur);
      else resolve(registration);
    };
    const verifier = () => {
      if (worker.state === 'activated') terminer();
      if (worker.state === 'redundant') terminer(new Error('Le canal direct est indisponible.'));
    };
    const delai = window.setTimeout(() => terminer(new Error('Installation trop longue. Recharge le profil.')), 8000);
    worker.addEventListener('statechange', verifier);
    verifier();
  });
}

function besoinInstallationIOS() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !navigator.standalone && !window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
}

const messages = {
  chargement: 'Chargement du canal direct…',
  installer: 'Sur iPhone, ouvre La Chatte FC depuis son icône sur l’écran d’accueil.',
  incompatible: 'Ouvre La Chatte FC dans Chrome sur Android ou dans l’appli installée sur iPhone.',
  indisponible: 'Le canal direct est indisponible. Recharge le profil pour réessayer.',
  bloque: 'Autorise les notifications dans les réglages de cet appareil, puis recharge le profil.',
  pret: 'Le canal direct peut être activé sur cet appareil.',
  actif: 'Abonnement direct actif sur cet appareil.',
  expire: 'L’abonnement direct a expiré. Tu peux le renouveler sur cet appareil.',
};

export default function PiloteWebPush() {
  const [visible, setVisible] = useState(false);
  const [statut, setStatut] = useState('chargement');
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState(null);
  const canal = useRef(null);

  useEffect(() => {
    let annule = false;
    async function preparer() {
      const { data } = await appeler('configWebPushPilote')();
      if (annule || !data.publicKey) return;
      setVisible(true);
      if (besoinInstallationIOS()) return setStatut('installer');
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        return setStatut('incompatible');
      }
      if (Notification.permission === 'denied') return setStatut('bloque');
      const registration = await attendreActivation(await navigator.serviceWorker.register(scope + 'worker.js', { scope }));
      const abonnement = await registration.pushManager.getSubscription();
      if (annule) return;
      canal.current = { registration, cle: decodeCle(data.publicKey) };
      setStatut(abonnement && Notification.permission === 'granted' ? 'actif' : 'pret');
    }
    preparer().catch(() => { if (!annule) setStatut('indisponible'); });
    return () => { annule = true; };
  }, []);

  const activer = async () => {
    setOccupe(true);
    setMessage(null);
    try {
      const { registration, cle } = canal.current;
      const ancien = statut === 'expire' ? await registration.pushManager.getSubscription() : null;
      if (ancien) await ancien.unsubscribe();
      await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
      setStatut('actif');
    } catch (e) {
      if (Notification.permission === 'denied') setStatut('bloque');
      else setMessage('Activation impossible. Vérifie que le navigateur autorise les notifications.');
    } finally {
      setOccupe(false);
    }
  };

  const tester = async () => {
    setOccupe(true);
    setMessage(null);
    try {
      const abonnement = await canal.current.registration.pushManager.getSubscription();
      if (!abonnement) return setStatut('pret');
      const { data } = await appeler('testerWebPushPilote')(abonnement.toJSON());
      if (data.etat === 'accepte') {
        setMessage(`Le service push a accepté le test (HTTP ${data.code}). Vérifie sa réception sur cet appareil.`);
      } else if (data.etat === 'expire') {
        setStatut('expire');
      } else {
        const detail = data.code ? ` (HTTP ${data.code})` : '';
        setMessage(`Le service push n’a pas accepté le test${detail}.`);
      }
    } catch (e) {
      setMessage(e.message || 'Impossible de lancer le test Web Push.');
    } finally {
      setOccupe(false);
    }
  };

  if (!visible) return null;
  const action = statut === 'actif' ? 'Tester le push direct'
    : statut === 'expire' ? 'Renouveler le canal direct'
      : statut === 'pret' ? 'Activer le canal direct' : null;
  return (
    <section className="card" style={{ margin: '0 16px 16px', padding: 14 }}>
      <h2 style={{ fontSize: 13, marginBottom: 8 }}>Web Push direct · Pilote</h2>
      <p style={{ fontSize: 12, marginBottom: 8 }}>{messages[statut]}</p>
      {action && (
        <button type="button" className="btn btn-secondary" disabled={occupe} onClick={statut === 'actif' ? tester : activer}>
          {occupe ? 'En cours…' : action}
        </button>
      )}
      {message && <p role="status" style={{ fontSize: 12, marginTop: 8 }}>{message}</p>}
    </section>
  );
}
