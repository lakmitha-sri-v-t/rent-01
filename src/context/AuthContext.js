import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { COLLECTIONS, getDocument, setDocument } from '../services/firestoreService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const doc = await getDocument(COLLECTIONS.USERS, firebaseUser.uid);
          if (doc) {
            setProfile(doc);
          } else {
            const fallback = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: firebaseUser.displayName || 'RentRoost User',
              phone: '',
              role: 'landlord',
              address: '',
            };
            await setDocument(COLLECTIONS.USERS, firebaseUser.uid, fallback);
            setProfile(fallback);
          }
        } catch (err) {
          setProfile({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            name: firebaseUser.displayName || 'RentRoost User',
            role: 'landlord',
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const register = async ({ name, email, password, phone, role = 'landlord' }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    const userDoc = {
      uid: cred.user.uid,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || '',
      role,
      address: '',
      city: '',
      createdAt: new Date().toISOString(),
    };
    await setDocument(COLLECTIONS.USERS, cred.user.uid, userDoc);
    setProfile(userDoc);
    return cred.user;
  };

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  };

  const logout = async () => {
    await signOut(auth);
  };

  const forgotPassword = async (email) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const updateUserProfile = async (updates) => {
    if (!user) return;
    await setDocument(COLLECTIONS.USERS, user.uid, updates, true);
    if (updates.name) {
      await updateProfile(user, { displayName: updates.name });
    }
    setProfile((prev) => ({ ...prev, ...updates }));
  };

  const refreshProfile = async () => {
    if (!user) return;
    const doc = await getDocument(COLLECTIONS.USERS, user.uid);
    if (doc) setProfile(doc);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isLandlord: (profile?.role || 'landlord') === 'landlord',
        isTenant: profile?.role === 'tenant',
        register,
        login,
        logout,
        forgotPassword,
        updateUserProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
