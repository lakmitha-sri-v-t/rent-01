import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '../config/firebase';

export const COLLECTIONS = {
  USERS: 'rr_users',
  PROPERTIES: 'rr_properties',
  FLATS: 'rr_flats',
  TENANTS: 'rr_tenants',
  PAYMENTS: 'rr_payments',
  DEPOSITS: 'rr_deposits',
  AGREEMENTS: 'rr_agreements',
  EXPENSES: 'rr_expenses',
  MAINTENANCE: 'rr_maintenance',
  NOTIFICATIONS: 'rr_notifications',
};

function requireAuth() {
  if (!auth.currentUser) {
    throw new Error('You must be signed in to save records. Please log in again.');
  }
  return auth.currentUser;
}

export async function createDocument(colName, data) {
  requireAuth();
  const refCol = collection(db, colName);
  const res = await addDoc(refCol, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return res.id;
}

export async function setDocument(colName, id, data, merge = true) {
  requireAuth();
  await setDoc(
    doc(db, colName, id),
    { ...data, updatedAt: serverTimestamp() },
    { merge }
  );
}

export async function getDocument(colName, id) {
  const snap = await getDoc(doc(db, colName, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateDocument(colName, id, data) {
  requireAuth();
  await updateDoc(doc(db, colName, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteDocument(colName, id) {
  requireAuth();
  await deleteDoc(doc(db, colName, id));
}

export async function listByField(colName, field, value) {
  const q = query(collection(db, colName), where(field, '==', value));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribeByField(colName, field, value, onData, onError) {
  const q = query(collection(db, colName), where(field, '==', value));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(items);
    },
    (err) => {
      if (onError) {
        onError(err);
      } else {
        console.error(`Firestore subscription failed for ${colName}:`, err);
      }
    }
  );
}

export async function uploadFileAsync(uri, storagePath, contentType) {
  const response = await fetch(uri);
  const blob = await response.blob();
  const fileRef = ref(storage, storagePath);
  const metadata = contentType ? { contentType } : undefined;
  await uploadBytes(fileRef, blob, metadata);
  return await getDownloadURL(fileRef);
}

export async function createNotification({
  userId,
  title,
  message,
  type = 'info',
  relatedId = null,
}) {
  if (!userId) return null;
  try {
    return await createDocument(COLLECTIONS.NOTIFICATIONS, {
      userId,
      title,
      message,
      type,
      relatedId,
      read: false,
      date: new Date().toISOString(),
    });
  } catch (err) {
    // Notifications should not block primary save actions.
    console.warn('Notification create failed:', err?.message || err);
    return null;
  }
}
