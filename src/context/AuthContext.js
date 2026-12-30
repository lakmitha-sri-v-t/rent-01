import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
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
import { showAlert } from '../utils/alert';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const registering = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser && registering.current) return;
      if (firebaseUser) {
        try {
          const doc = await getDocument(COLLECTIONS.USERS, firebaseUser.uid);
          if (doc) {
            if (!doc.role) {
              const profileWithRole = {
                ...doc,
                uid: firebaseUser.uid,
                role: 'landlord',
              };
              await setDocument(COLLECTIONS.USERS, firebaseUser.uid, {
                uid: firebaseUser.uid,
                role: 'landlord',
              });
              setProfile(profileWithRole);
            } else {
              setProfile(doc);
            }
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
          console.error('Failed to load the RentRoost user profile:', err);
          showAlert(
            'Profile unavailable',
            err.message || 'Could not load your account profile. Check your connection and try again.'
          );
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
    registering.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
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
      await updateProfile(cred.user, { displayName: name.trim() });
      return cred.user;
    } finally {
      registering.current = false;
    }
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
    if (!user) {
      throw new Error('You must be signed in to save your profile. Please log in again.');
    }
    await setDocument(
      COLLECTIONS.USERS,
      user.uid,
      updates,
      true
    );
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
