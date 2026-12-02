// Firebase 저장소(2026-12-03, 사용자 'APK에서도 계정으로 이어 하기'): Claude 앱 밖(github.io·APK)에서 쓰는 클라우드. Claude 앱 안에서는 기존 window.claude db를 그대로 씀.
// 게임 코드가 부르는 db.doc(경로).get/set/update 모양을 그대로 흉내 냄 → ui/core.js의 저장·주인 표시·기기 캐시 로직을 그대로 같이 씀.
// 경로: accounts/{아이디} → users/{uid}, locks/{아이디} → users/{uid}/meta/lock, backup/season{n}_{아이디} → users/{uid}/backup/season{n}. 접근 규칙은 본인 uid 아래만 읽고 쓰기.
// 로그인: 아이디 → 이메일 u{UTF-8 16진수}@starband.app(한글 아이디도 됨), 비밀번호 → pwHash(아이디, 비밀번호). 예전 계정 문서의 h가 곧 Firebase 비밀번호라 옮길 때 원래 비밀번호를 몰라도 됨.
// 문서에 h(=Firebase 비밀번호)는 저장하지 않음.
const FB_CONFIG = { apiKey: 'AIzaSyALhQjy7imgCKHzrcQgVDhHHcHRSUK7p3I', authDomain: 'starband-1bf07.firebaseapp.com', projectId: 'starband-1bf07', appId: '1:628852575503:web:bd77c59e9adf70e3b9c27a' };   // 웹 앱 starband-web(공개되어도 되는 값 — 보호는 접근 규칙이 함). null로 두면 이 기기에만 저장
const FB_SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const FB = { on: false, auth: null, fs: null };
const fbEmail = (id) => 'u' + Array.from(new TextEncoder().encode(id)).map(b => b.toString(16).padStart(2, '0')).join('') + '@starband.app';
const fbScript = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
async function fbConnect(ms) {
  if (!FB_CONFIG) return false;
  try {
    const sdk = async () => { if (!window.firebase) { await fbScript(FB_SDK + 'firebase-app-compat.js'); await Promise.all([fbScript(FB_SDK + 'firebase-auth-compat.js'), fbScript(FB_SDK + 'firebase-firestore-compat.js')]); } return true; };
    if (!await withTimeout(sdk(), ms || 4000)) return false;
    if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
    FB.auth = firebase.auth(); FB.fs = firebase.firestore();
    await withTimeout(new Promise(r => { const off = FB.auth.onAuthStateChanged(() => { off(); r(true); }); }), 5000);   // 이 기기에 남은 로그인 복원을 기다림
    FB.on = true; CLOUD.db = fbDb; return true;
  } catch (e) { CLOUD.err = 'fb-load'; return false; }
}
const fbNone = { get: () => Promise.resolve({ exists: false, data: () => undefined }), set: () => Promise.resolve(), update: () => Promise.resolve() };   // 로그인 전이거나 Firebase에 없는 경로(save/main 등)
const fbDb = { doc(p) {
  const u = FB.auth && FB.auth.currentUser; if (!u) return fbNone;
  const [col, key] = String(p).split('/');
  const path = col === 'accounts' ? 'users/' + u.uid : col === 'locks' ? 'users/' + u.uid + '/meta/lock' : col === 'backup' ? 'users/' + u.uid + '/backup/' + String(key).split('_')[0] : null;
  if (!path) return fbNone;
  const ref = FB.fs.doc(path);
  return { get: () => ref.get(), set: (d) => ref.set(d), update: (d) => ref.set(d, { merge: true }) };   // update도 merge로: 계정 문서가 아직 없을 때(만들기 도중 끊김) 저장이 실패하지 않게
} };
function fbErr(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|invalid-login-credentials|wrong-password|user-not-found|invalid-email/.test(c)) return '아이디 또는 비밀번호가 다릅니다';
  if (c === 'auth/email-already-in-use') return '이미 있는 아이디입니다';
  if (c === 'auth/network-request-failed') return '연결이 느립니다. 다시 시도하세요';
  if (c === 'auth/too-many-requests') return '시도가 너무 많습니다. 잠시 뒤 다시 하세요';
  return '실패 (' + (c || 'error') + ')';
}
async function fbLogin(id, pw) {   // → { h, d } 또는 { err }
  const h = await pwHash(id, pw);
  try { await FB.auth.signInWithEmailAndPassword(fbEmail(id), h); } catch (e) { return { err: fbErr(e) }; }
  const sn = await withTimeout(fbDb.doc('accounts/' + id).get(), 8000); if (!sn) return { err: '연결이 느립니다. 다시 시도하세요' };
  return { h, d: sn.exists ? sn.data() : null };
}
async function fbCreate(id, pw, st) {   // → { h } 또는 { err }
  const h = await pwHash(id, pw);
  try { await FB.auth.createUserWithEmailAndPassword(fbEmail(id), h); } catch (e) { return { err: fbErr(e) }; }
  try { await fbDb.doc('accounts/' + id).set({ id, json: G.serialize(st), lastTs: st.lastTs, v: st.v || 3, created: Date.now() }); } catch (e) { }   // 실패해도 다음 저장(merge)이 문서를 만듦
  return { h };
}
async function fbAutoLogin(a) {
  const u = FB.auth.currentUser; if (!u || u.email !== fbEmail(a.id)) return undefined;
  try { const sn = await withTimeout(fbDb.doc('accounts/' + a.id).get(), 8000); if (!sn) return offlineOpen(a); return await openAccount(a.id, sn.exists ? sn.data() : null); }
  catch (e) { return offlineOpen(a); }
}
