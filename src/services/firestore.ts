import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  query,
  orderBy,
  limit,
  Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { Bend } from '../types/bend';
import { Alert } from '../types/alert';
import { TrafficSignal } from '../types/signal';
import { INITIAL_BENDS } from '../data/demoBends';
import { INITIAL_ALERTS } from '../data/demoAlerts';

export const COLLECTIONS = {
  USERS: 'users',
  BENDS: 'bends',
  SENSOR_READINGS: 'sensorReadings',
  TRAFFIC_DATA: 'trafficData',
  ALERTS: 'alerts',
  INCIDENTS: 'incidents',
  PREDICTIONS: 'predictions',
  TRAFFIC_SIGNALS: 'trafficSignals',
  SYSTEM_STATUS: 'systemStatus',
  WEATHER: 'weather',
} as const;

/**
 * Real-time listener for Bends collection with fallback to mock data
 */
export function subscribeToBends(
  onData: (bends: Bend[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData(INITIAL_BENDS);
    return () => {};
  }

  try {
    const bendsRef = collection(db, COLLECTIONS.BENDS);
    return onSnapshot(
      bendsRef,
      (snapshot) => {
        if (snapshot.empty) {
          onData(INITIAL_BENDS);
        } else {
          const bends: Bend[] = [];
          snapshot.forEach((docSnap) => {
            bends.push(docSnap.data() as Bend);
          });
          bends.sort((a, b) => a.bendNumber - b.bendNumber);
          onData(bends);
        }
      },
      (error) => {
        console.warn('Firestore Bends subscribe error, using demo fallback:', error);
        onError?.(error);
        onData(INITIAL_BENDS);
      }
    );
  } catch (err) {
    console.warn('Firestore subscribe caught exception, fallback:', err);
    onData(INITIAL_BENDS);
    return () => {};
  }
}

/**
 * Real-time listener for Active Alerts collection with fallback
 */
export function subscribeToAlerts(
  onData: (alerts: Alert[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData(INITIAL_ALERTS);
    return () => {};
  }

  try {
    const alertsRef = collection(db, COLLECTIONS.ALERTS);
    const q = query(alertsRef, orderBy('timestamp', 'desc'), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          onData(INITIAL_ALERTS);
        } else {
          const alerts: Alert[] = [];
          snapshot.forEach((docSnap) => {
            alerts.push(docSnap.data() as Alert);
          });
          onData(alerts);
        }
      },
      (error) => {
        console.warn('Firestore Alerts subscribe error, using demo fallback:', error);
        onError?.(error);
        onData(INITIAL_ALERTS);
      }
    );
  } catch (err) {
    console.warn('Firestore Alerts caught exception:', err);
    onData(INITIAL_ALERTS);
    return () => {};
  }
}

/**
 * Update bend sensor state in Firestore (or local if offline)
 */
export async function updateBendSensorsInCloud(
  bendId: string,
  updates: Partial<Bend>
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    // Handled locally in SimulationContext
    return;
  }
  try {
    const bendDoc = doc(db, COLLECTIONS.BENDS, bendId);
    await updateDoc(bendDoc, updates);
  } catch (err) {
    console.warn('Could not write to Firestore bends, operating in demo memory:', err);
  }
}

/**
 * Update traffic signal state in Firestore (or local if offline)
 */
export async function updateTrafficSignalInCloud(
  signalId: 'entry' | 'exit',
  signalState: Partial<TrafficSignal>
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    return;
  }
  try {
    const sigDoc = doc(db, COLLECTIONS.TRAFFIC_SIGNALS, signalId);
    await setDoc(sigDoc, signalState, { merge: true });
  } catch (err) {
    console.warn('Could not write to Firestore signals:', err);
  }
}
