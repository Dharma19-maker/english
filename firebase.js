// Everything that talks to Google or the browser's speech engine lives here. index.html holds the app itself.
// Plain scripts, not modules, so the page still works when index.html is opened straight from a folder.
const G = (() => {
const configured = !Object.values(firebaseConfig).includes("PASTE_HERE");
const aiReady = recaptchaKey !== "PASTE_HERE"; // Google refuses AI calls without App Check
const online = location.protocol.startsWith("http"); // Google login refuses pages opened from a folder
const SDK = "https://www.gstatic.com/firebasejs/13.4.0/firebase-";
let F = null, auth, store, model, google;

async function load() {
  const parts = await Promise.all(["app", "auth", "firestore", "app-check", "ai"].map(n => import(SDK + n + ".js")));
  const f = Object.assign({}, ...parts);
  const app = f.initializeApp(firebaseConfig);
  if (location.hostname === "localhost") self.FIREBASE_APPCHECK_DEBUG_TOKEN = true; // prints a debug token in the console
  if (aiReady) f.initializeAppCheck(app, { provider: new f.ReCaptchaEnterpriseProvider(recaptchaKey), isTokenAutoRefreshEnabled: true });
  auth = f.getAuth(app);
  store = f.getFirestore(app);
  model = f.getGenerativeModel(f.getAI(app, { backend: new f.GoogleAIBackend() }), {
    model: aiModel,
    generationConfig: { responseMimeType: "application/json" }
  });
  google = new f.GoogleAuthProvider();
  google.setCustomParameters({ prompt: "select_account" });
  F = f;
}
const loading = configured && online ? load() : null;
if (loading) loading.catch(e => console.error("Google's scripts didn't load", e));

/* accounts */
const login = async () => { if (!F) throw { code: "not-loaded" }; return F.signInWithPopup(auth, google); };
const signedIn = () => !!(auth && auth.currentUser);
const logout = () => F.signOut(auth);
const onUser = f => loading && loading.then(() => F.onAuthStateChanged(auth, f), () => {});
async function removeAccount() {
  const user = auth.currentUser;
  await F.reauthenticateWithPopup(user, google); // Google asks again, so nobody else can delete it
  for (const name of ["days", "fixes", "chats", "prefs"]) {
    const all = await F.getDocs(F.collection(store, "users", user.uid, name));
    await Promise.all(all.docs.map(d => F.deleteDoc(d.ref)));
  }
  await F.deleteUser(user);
}

/* saved data */
const wrap = s => ({ id: s.id, exists: s.exists(), data: () => s.data() });
const db = {
  doc: path => {
    const r = () => F.doc(store, path);
    return { get: async () => wrap(await F.getDoc(r())), set: v => F.setDoc(r(), v), delete: () => F.deleteDoc(r()) };
  },
  latest: async (path, field, n) => (await F.getDocs(F.query(F.collection(store, path), F.orderBy(field, "desc"), F.limit(n)))).docs.map(wrap)
};

/* AI replies */
const ai = {
  async json(prompt) {
    if (!aiReady) throw { code: "no_ai" };
    try {
      const r = await model.generateContent(prompt);
      return JSON.parse(r.response.text());
    } catch (e) {
      console.error(e);
      throw { code: /429|quota|RESOURCE_EXHAUSTED/i.test(String(e && e.message)) ? "rate_limited" : "failed" };
    }
  }
};

/* speech to text, using the browser's own engine */
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
function makeMic() {
  let partial, final, state, rec = null, wanted = false, heard = 0, stopped = null;
  function listen(ok, fail) {
    // One phrase at a time, restarted until the user stops: Android repeats words in continuous mode.
    let text = "";
    rec = new Recognition();
    rec.lang = "en-IN"; rec.interimResults = true; rec.continuous = false;
    rec.onstart = () => ok && ok();
    rec.onresult = e => { text = e.results[e.results.length - 1][0].transcript.trim(); heard = Date.now(); partial({ text }); };
    rec.onerror = e => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      wanted = false;
      fail && fail({ code: /not-allowed|service-not-allowed/.test(e.error) ? "not_granted" : e.error });
    };
    rec.onend = () => {
      if (text) final({ text });
      if (wanted && Date.now() - heard < 30000) { try { return listen(); } catch (e) {} }
      wanted = false; state({ state: "idle" });
      if (stopped) { stopped(); stopped = null; }
    };
    rec.start();
  }
  return {
    start: () => new Promise((ok, fail) => { wanted = true; heard = Date.now(); try { listen(ok, fail); } catch (e) { wanted = false; fail({ code: "failed" }); } }),
    stop: () => new Promise(ok => { if (!wanted) return ok(); wanted = false; stopped = ok; rec.stop(); }),
    onPartial: f => partial = f, onFinal: f => final = f, onState: f => state = f
  };
}
const mic = Recognition ? makeMic() : null;

return { configured, online, signedIn, login, logout, onUser, removeAccount, db, ai, mic };
})();
