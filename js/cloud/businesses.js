// Saves businesses online with Firebase. There is no sign-in screen: the first save gives
// this browser an anonymous account, and firestore.rules lets only that account read its data.
import { FIREBASE_CONFIG, USE_EMULATORS } from "../data/firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/13.5.1";

export const cloudEnabled = FIREBASE_CONFIG.apiKey !== "";

let connection = null;

/** Loads Firebase the first time it is needed. After a failure the next call tries again. */
function connect() {
  connection ??= start().catch((error) => {
    connection = null;
    throw error;
  });
  return connection;
}

async function start() {
  const [{ initializeApp }, auth, firestore] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore-lite.js`),
  ]);
  const app = initializeApp(FIREBASE_CONFIG);
  const session = auth.getAuth(app);
  const database = firestore.getFirestore(app);
  if (USE_EMULATORS) {
    auth.connectAuthEmulator(session, "http://127.0.0.1:9099", { disableWarnings: true });
    firestore.connectFirestoreEmulator(database, "127.0.0.1", 8085);
  }
  await session.authStateReady();
  return { auth, session, firestore, database };
}

const businessesOf = ({ firestore, database, session }) =>
  firestore.collection(database, "users", session.currentUser.uid, "businesses");

/** Everything this browser has saved, or an empty list if it has never saved. */
export async function listBusinesses() {
  const cloud = await connect();
  if (!cloud.session.currentUser) return [];
  const { docs } = await cloud.firestore.getDocs(businessesOf(cloud));
  return docs.map((doc) => ({ id: doc.id, name: doc.data().name, state: doc.data().state }));
}

/** Saves a business and returns it. Without an id it is saved as a new one. */
export async function saveBusiness({ id, name, state }) {
  const cloud = await connect();
  if (!cloud.session.currentUser) await cloud.auth.signInAnonymously(cloud.session);
  const { doc, setDoc, serverTimestamp } = cloud.firestore;
  const ref = id ? doc(businessesOf(cloud), id) : doc(businessesOf(cloud));
  await setDoc(ref, { name, state, updatedAt: serverTimestamp() });
  return { id: ref.id, name, state };
}

export async function deleteBusiness(id) {
  const cloud = await connect();
  await cloud.firestore.deleteDoc(cloud.firestore.doc(businessesOf(cloud), id));
}
