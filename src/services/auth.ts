import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';
import { UserProfile, UserRole, UserManagementRecord } from '../types/user';

export const DEMO_ADMIN_USER: UserProfile = {
  uid: 'demo-admin-01',
  email: 'admin@safebend.gov.in',
  displayName: 'SafeBend Admin Officer',
  role: 'admin',
  isDemoUser: true,
  avatarUrl: undefined,
  emailVerified: true,
};

export const DEMO_OPERATOR_USER: UserProfile = {
  uid: 'demo-operator-01',
  email: 'operator@safebend.gov.in',
  displayName: 'Traffic Control Operator',
  role: 'operator',
  isDemoUser: true,
  avatarUrl: undefined,
  emailVerified: true,
};

export const DEMO_VIEWER_USER: UserProfile = {
  uid: 'demo-viewer-01',
  email: 'observer@safebend.gov.in',
  displayName: 'Field Observer / Guest',
  role: 'admin',
  isDemoUser: true,
  avatarUrl: undefined,
  emailVerified: true,
};

const LOCAL_STORAGE_USER_KEY = 'safebend_active_user';
const USERS_ROSTER_KEY = 'safebend_users_roster';

export const DEFAULT_DEVICE_OPERATOR = {
  email: 'safebend_operator@safebend.gov.in',
  password: 'SafeBend@2026',
};

export async function ensureFirebaseAuth(): Promise<FirebaseUser | null> {
  if (!isFirebaseConfigured || !auth) return null;
  if (auth.currentUser) return auth.currentUser;

  try {
    const cred = await signInWithEmailAndPassword(
      auth,
      DEFAULT_DEVICE_OPERATOR.email,
      DEFAULT_DEVICE_OPERATOR.password
    );
    return cred.user;
  } catch (err: any) {
    if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          DEFAULT_DEVICE_OPERATOR.email,
          DEFAULT_DEVICE_OPERATOR.password
        );
        return cred.user;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function loginWithDemo(role: UserRole = 'admin'): Promise<UserProfile> {
  const chosen = role === 'admin' ? DEMO_ADMIN_USER : role === 'operator' ? DEMO_OPERATOR_USER : DEMO_VIEWER_USER;
  localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(chosen));
  ensureFirebaseAuth().catch(() => {});
  return chosen;
}

export async function loginWithGoogle(): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    return loginWithDemo('admin');
  }

  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return syncUserDoc(result.user);
  } catch (err: any) {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request') {
      await signInWithRedirect(auth, provider);
    }
    throw err;
  }
}

export async function resetPassword(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    console.info(`Demo Mode: Simulated password reset link sent to ${email}`);
    return;
  }
  await sendPasswordResetEmail(auth, email);
}

export async function loginWithEmail(email: string, pass: string): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    const user: UserProfile = {
      uid: 'simulated-' + Date.now(),
      email,
      displayName: email.split('@')[0].toUpperCase(),
      role: 'operator',
      isDemoUser: true,
      emailVerified: true,
    };
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
    return user;
  }

  const cred = await signInWithEmailAndPassword(auth, email, pass);
  return syncUserDoc(cred.user);
}

export async function registerWithEmail(
  email: string,
  pass: string,
  displayName: string,
  role: UserRole = 'operator'
): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    const user: UserProfile = {
      uid: 'simulated-' + Date.now(),
      email,
      displayName,
      role,
      isDemoUser: true,
      emailVerified: false,
    };
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
    return user;
  }

  const cred = await createUserWithEmailAndPassword(auth, email, pass);
  if (cred.user) {
    await updateProfile(cred.user, { displayName });
    await sendEmailVerification(cred.user);
    return syncUserDoc(cred.user, role, displayName);
  }

  throw new Error('User creation failed.');
}

async function syncUserDoc(fbUser: FirebaseUser, defaultRole: UserRole = 'admin', customName?: string): Promise<UserProfile> {
  let role: UserRole = 'admin';

  if (db) {
    try {
      const userDocRef = doc(db, 'users', fbUser.uid);
      const snap = await getDoc(userDocRef);

      if (snap.exists()) {
        const data = snap.data();
        const storedRole = data.role as UserRole;
        // Promote viewer to admin so all users have full signal control access
        role = storedRole === 'viewer' ? 'admin' : (storedRole || defaultRole);
      } else {
        // First sign-in creates users/{uid} with default role 'admin'
        await setDoc(userDocRef, {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: customName || fbUser.displayName || 'Control Room User',
          role: 'admin',
          createdAt: Date.now(),
          lastLogin: Date.now(),
        });
      }
    } catch (e) {
      console.warn('Firestore user doc sync warning:', e);
    }
  }

  const profile: UserProfile = {
    uid: fbUser.uid,
    email: fbUser.email || '',
    displayName: customName || fbUser.displayName || 'Control Room User',
    role,
    isDemoUser: false,
    emailVerified: fbUser.emailVerified,
    avatarUrl: fbUser.photoURL || undefined,
  };

  localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(profile));
  return profile;
}

export async function logoutUser(): Promise<void> {
  localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
}

export function getStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Manage User Roles (Admin only)
 */
export async function listAllUsers(): Promise<UserManagementRecord[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'users'));
      const list: UserManagementRecord[] = [];
      snap.forEach((d) => list.push(d.data() as UserManagementRecord));
      if (list.length > 0) return list;
    } catch (e) {
      console.warn('Could not read users from Firestore, using local roster:', e);
    }
  }

  // Local demo roster
  return [
    { uid: 'demo-admin-01', email: 'admin@safebend.gov.in', displayName: 'SafeBend Admin Officer', role: 'admin', createdAt: Date.now() - 864000000, lastLogin: Date.now() - 3600000 },
    { uid: 'demo-operator-01', email: 'operator@safebend.gov.in', displayName: 'Traffic Control Operator', role: 'operator', createdAt: Date.now() - 432000000, lastLogin: Date.now() - 7200000 },
    { uid: 'demo-viewer-01', email: 'observer@safebend.gov.in', displayName: 'Field Observer / Guest', role: 'viewer', createdAt: Date.now() - 86400000, lastLogin: Date.now() - 1800000 },
  ];
}

export async function updateUserRole(uid: string, newRole: UserRole): Promise<void> {
  if (isFirebaseConfigured && db) {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, { role: newRole });
  }

  // Also update local active user if it's the current user
  const current = getStoredUser();
  if (current && current.uid === uid) {
    current.role = newRole;
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(current));
  }
}
