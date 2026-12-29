// Połączenie gry z bazą Firebase (Firestore + anonimowe logowanie).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, setPersistence, browserSessionPersistence, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

export async function connect() {
  if (firebaseConfig.apiKey === 'WKLEJ') { console.warn('Uzupełnij firebase-config.js'); return null; }
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  await setPersistence(auth, browserSessionPersistence); // każda karta = osobny gracz
  await auth.authStateReady();
  const user = auth.currentUser || (await signInAnonymously(auth)).user;
  const fs = getFirestore(app);

  const one = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
  const many = q => ({ docs: q.docs.map(one) });
  const docRef = ref => ({
    get: async () => one(await getDoc(ref)),
    set: v => setDoc(ref, v),
    update: v => updateDoc(ref, v),
    delete: () => deleteDoc(ref),
    onSnapshot: (next, error) => onSnapshot(ref, s => next(one(s)), error),
    collection: name => colRef(collection(ref, name))
  });
  const colRef = ref => ({
    doc: id => docRef(doc(ref, id)),
    get: async () => many(await getDocs(ref)),
    onSnapshot: (next, error) => onSnapshot(ref, q => next(many(q)), error)
  });
  return { uid: user.uid, doc: path => docRef(doc(fs, path)), collection: path => colRef(collection(fs, path)) };
}
