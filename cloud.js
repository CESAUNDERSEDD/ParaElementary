// Sends results to Firestore when the game runs on your own website.
// This config identifies the project. It is not a password: the Firestore rules decide who can read what.
// Leader email addresses belong in the Firestore rules, never in this file.
window.CLOUD = (() => {
  const CONFIG = {
    apiKey: 'AIzaSyBHKdpPxo2KDjBmZnpxYIfy_9pv1wU5DFg',
    authDomain: 'paraelementary-a9c64.firebaseapp.com',
    projectId: 'paraelementary-a9c64',
    storageBucket: 'paraelementary-a9c64.firebasestorage.app',
    messagingSenderId: '1031308582151',
    appId: '1:1031308582151:web:15b08ec352f4610db1f9a2'
  };
  const SDK = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-';
  let A, F, leaderAuth, leaderDb;

  // The full results sit in one text field, because Firestore can't store lists inside lists.
  // The other fields (school, names, last_score...) are there so people can read them in the console.
  const unpack = s => ({ id: s.id, exists: typeof s.exists === 'function' ? s.exists() : true, data: () => { try { return JSON.parse(s.data()?.json || '{}'); } catch { return {}; } } });

  async function start() {
    const app = await import(SDK + 'app.js'); [A, F] = await Promise.all([import(SDK + 'auth.js'), import(SDK + 'firestore.js')]);
    // Players: a silent, anonymous sign-in that keeps each browser's results separate
    const have = n => app.getApps().find(a => a.name === n), player = have('player') || app.initializeApp(CONFIG, 'player'), auth = A.getAuth(player);
    await auth.authStateReady();
    if (!auth.currentUser) await A.signInAnonymously(auth);
    const pdb = F.getFirestore(player);
    // Leaders: a separate Google sign-in that ends when the tab closes
    const boss = have('leader') || app.initializeApp(CONFIG, 'leader');
    leaderAuth = A.getAuth(boss); leaderDb = F.getFirestore(boss);
    await A.setPersistence(leaderAuth, A.browserSessionPersistence);
    await leaderAuth.authStateReady();
    return {
      me: auth.currentUser.uid,
      boss: !!leaderAuth.currentUser && await allowed(),
      db: {
        doc: p => ({ get: async () => unpack(await F.getDoc(F.doc(pdb, p))), set: (v, info) => F.setDoc(F.doc(pdb, p), { ...info, json: JSON.stringify(v), at: F.serverTimestamp() }) }),
        collection: c => ({ get: async () => ({ docs: (await F.getDocs(F.collection(leaderDb, c))).docs.map(unpack) }) })
      }
    };
  }
  const allowed = async () => { try { await F.getDocs(F.query(F.collection(leaderDb, 'runs'), F.limit(1))); return true; } catch (e) { if (e.code === 'permission-denied') return false; throw e; } };
  // Returns '' when it worked, or a sentence to show
  async function signIn() {
    try {
      const g = new A.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' });
      const r = await A.signInWithPopup(leaderAuth, g);
      if (await allowed()) return '';
      const mail = r.user.email; await A.signOut(leaderAuth);
      return `${mail} isn’t on the leader list yet.`;
    } catch (e) {
      return { 'auth/popup-closed-by-user': 'Sign-in was closed before it finished.', 'auth/cancelled-popup-request': 'Sign-in was closed before it finished.', 'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.', 'auth/unauthorized-domain': 'This website needs to be added under Authorized domains in Firebase.' }[e.code] || 'Sign-in didn’t work. Check your connection and try again.';
    }
  }
  return { start, signIn, signOut: () => A.signOut(leaderAuth) };
})();
