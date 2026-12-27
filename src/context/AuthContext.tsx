import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { UserProfile, UserRole } from '../types/user';
import {
  getStoredUser,
  loginWithDemo,
  loginWithGoogle,
  resetPassword,
  loginWithEmail,
  registerWithEmail,
  logoutUser,
  DEMO_ADMIN_USER,
  ensureFirebaseAuth,
} from '../services/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  register: (email: string, pass: string, name: string, role?: UserRole) => Promise<void>;
  loginDemo: (role?: UserRole) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const active = getStoredUser();
    setUser(active || DEMO_ADMIN_USER);

    if (isFirebaseConfigured && auth) {
      ensureFirebaseAuth().catch((err) => console.warn('Auto ensureFirebaseAuth warning:', err));
      const unsub = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser((prev) => ({
            uid: fbUser.uid,
            email: fbUser.email || prev?.email || '',
            displayName: fbUser.displayName || prev?.displayName || 'Control Room User',
            role: prev && !prev.isDemoUser ? (prev.role === 'viewer' ? 'admin' : prev.role) : 'admin',
            isDemoUser: false,
            emailVerified: fbUser.emailVerified,
            avatarUrl: fbUser.photoURL || undefined,
          }));
        }
        setIsLoading(false);
      });
      return () => unsub();
    }

    setIsLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const u = await loginWithEmail(email, pass);
      setUser(u);
    } finally {
      setIsLoading(false);
    }
  };

  const loginGoogle = async () => {
    setIsLoading(true);
    try {
      const u = await loginWithGoogle();
      setUser(u);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, pass: string, name: string, role: UserRole = 'operator') => {
    setIsLoading(true);
    try {
      const u = await registerWithEmail(email, pass, name, role);
      setUser(u);
    } finally {
      setIsLoading(false);
    }
  };

  const loginDemo = async (role: UserRole = 'admin') => {
    setIsLoading(true);
    try {
      const u = await loginWithDemo(role);
      setUser(u);
    } finally {
      setIsLoading(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    await resetPassword(email);
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginGoogle,
        register,
        loginDemo,
        sendPasswordReset,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
