import { doc, updateDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth, db } from '../firebase/config';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const callable = name => httpsCallable(getFunctions(undefined, 'us-central1'), name);
let session;
let fileIdentites = Promise.resolve();

export function statutNotifications() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !navigator.standalone && !window.matchMedia('(display-mode: standalone)').matches) return 'installer';
  if (!('Notification' in window) || !('PushManager' in window)) return 'incompatible';
  if (Notification.permission === 'denied') return 'bloque';
  if (!window.OneSignalReady || !window.OneSignal) return 'attente';
  return abonnementActuel() ? 'actif' : 'inactif';
}

function abonnementActuel() {
  const push = window.OneSignal?.User?.PushSubscription;
  return Notification.permission === 'granted' && push?.optedIn && push.id && push.token ? push.id : null;
}

function mettreEnFile(action) {
  const operation = fileIdentites.then(action);
  fileIdentites = operation.catch(() => {});
  return operation;
}

function lierCompte(uid) {
  if (session?.uid === uid) return session.operation;
  const operation = mettreEnFile(async () => {
    const { data } = await callable('identiteNotifications')();
    if (auth.currentUser?.uid !== uid) throw new Error('Le compte a changé.');
    const sdk = window.OneSignal;
    await sdk.login(data.alias);
    return sdk;
  });
  session = { uid, operation };
  operation.catch(() => { if (session?.operation === operation) session = null; });
  return operation;
}

async function noterAbonnement(uid) {
  const id = abonnementActuel();
  if (auth.currentUser?.uid !== uid) return;
  await updateDoc(doc(db, 'joueurs', uid), {
    pushSubscribed: Boolean(id),
    pushOneSignalId: id,
    pushPermission: Notification.permission,
    pushCheckedAt: new Date().toISOString(),
    pushSdkLoadFailed: false,
  }).catch(error => console.warn('Diagnostic push indisponible:', error.message));
}

export function synchroniserPushAuDemarrage(uid) {
  if (['installer', 'incompatible', 'bloque'].includes(statutNotifications())) return;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  const synchroniser = async () => {
    if (!window.OneSignalReady || auth.currentUser?.uid !== uid) return;
    try {
      await lierCompte(uid);
      await noterAbonnement(uid);
    } catch (error) {
      console.warn('Synchronisation push indisponible:', error.message);
    }
  };
  if (window.OneSignalReady) void synchroniser();
  else window.OneSignalDeferred.push(synchroniser);
}

export async function activerNotifications(uid) {
  const sdk = window.OneSignal;
  // La permission doit être demandée pendant le geste utilisateur, notamment sur iOS.
  if (Notification.permission !== 'granted') await sdk.Notifications.requestPermission();
  if (Notification.permission !== 'granted') return false;
  await lierCompte(uid);
  if (!abonnementActuel()) await sdk.User.PushSubscription.optIn();
  for (let i = 0; i < 40 && !abonnementActuel(); i++) await wait(250);
  await noterAbonnement(uid);
  if (!abonnementActuel()) throw new Error('Abonnement incomplet. Réessaie dans quelques instants.');
  return true;
}

export async function testerAppareil(uid, requestId) {
  await lierCompte(uid);
  const subscriptionId = abonnementActuel();
  if (!subscriptionId) throw new Error('Active les notifications sur cet appareil.');
  return (await callable('testerNotificationAppareil')({ subscriptionId, requestId })).data;
}

export async function delierNotifications() {
  session = null;
  await mettreEnFile(async () => {
    if (window.OneSignalReady) await window.OneSignal.logout();
  });
}
