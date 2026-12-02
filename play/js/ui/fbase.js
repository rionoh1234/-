// Firebase 저장소(2026-12-03, 사용자 'APK에서도 계정으로 이어 하기'): Claude 앱 밖(github.io·APK)에서 쓰는 클라우드. Claude 앱 안에서는 기존 window.claude db를 그대로 씀.
// 게임 코드가 부르는 db.doc(경로).get/set/update 모양을 그대로 흉내 냄 → ui/core.js의 저장·주인 표시·기기 캐시 로직을 그대로 같이 씀.
// 경로: accounts/{아이디} → users/{uid}, locks/{아이디} → users/{uid}/meta/lock, backup/season{n}_{아이디} → users/{uid}/backup/season{n}. 접근 규칙은 본인 uid 아래만 읽고 쓰기.
// 아이디 = 이메일(2026-12-03 사용자 '아이디를 이메일 형식으로, 복구는 이메일로'): Firebase 이메일/비밀번호 로그인을 그대로 씀. 비밀번호 찾기는 Firebase 재설정 메일(무료) — 메일의 링크에서 새 비밀번호를 정함.
const FB_CONFIG = { apiKey: 'AIzaSyALhQjy7imgCKHzrcQgVDhHHcHRSUK7p3I', authDomain: 'starband-1bf07.firebaseapp.com', projectId: 'starband-1bf07', appId: '1:628852575503:web:bd77c59e9adf70e3b9c27a' };   // 웹 앱 starband-web(공개되어도 되는 값 — 보호는 접근 규칙이 함). null로 두면 이 기기에만 저장
const FB_SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const FB = { on: false, auth: null, fs: null };
const fbMail = (v) => String(v || '').trim().toLowerCase();
const fbMailOk = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const fbScript = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
async function fbConnect(ms) {
  if (!FB_CONFIG) return false;
  try {
    const sdk = async () => { if (!window.firebase) { await fbScript(FB_SDK + 'firebase-app-compat.js'); await Promise.all([fbScript(FB_SDK + 'firebase-auth-compat.js'), fbScript(FB_SDK + 'firebase-firestore-compat.js')]); } return true; };
    if (!await withTimeout(sdk(), ms || 4000)) return false;
    if (!firebase.apps.length) firebase.initializeApp(FB_CONFIG);
    FB.auth = firebase.auth(); FB.fs = firebase.firestore(); FB.auth.languageCode = 'ko';   // 재설정 메일을 한국어로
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
  if (/invalid-credential|invalid-login-credentials|wrong-password|user-not-found/.test(c)) return '이메일 또는 비밀번호가 다릅니다';
  if (c === 'auth/invalid-email') return '이메일 형식이 아닙니다';
  if (c === 'auth/weak-password') return '비밀번호는 6자 이상';
  if (c === 'auth/email-already-in-use') return '이미 가입된 이메일입니다';
  if (c === 'auth/network-request-failed') return '연결이 느립니다. 다시 시도하세요';
  if (c === 'auth/too-many-requests') return '시도가 너무 많습니다. 잠시 뒤 다시 하세요';
  return '실패 (' + (c || 'error') + ')';
}
// 예전 아이디 계정(v0508~0509: 로그인 이메일 u{hex}@starband.app, 비밀번호 pwHash) → 이메일 전환. 이메일 열거 보호 때문에 바로 못 바꾸고 새 주소로 간 확인 메일의 링크를 눌러야 바뀜(verifyBeforeUpdateEmail)
const fbLegacyMail = (id) => 'u' + Array.from(new TextEncoder().encode(id)).map(b => b.toString(16).padStart(2, '0')).join('') + '@starband.app';
const fbIsMe = (id) => { const u = FB.auth.currentUser; return !!u && (u.email === id || u.email === fbLegacyMail(id)); };
async function fbLegacyLogin(id, pw) {   // → { d, legacy, id } 또는 { err }
  const mail = fbLegacyMail(id);
  try { await FB.auth.signInWithEmailAndPassword(mail, await pwHash(id, pw)); }
  catch (e) { try { await FB.auth.signInWithEmailAndPassword(mail, pw); } catch (e2) { return { err: '아이디 또는 비밀번호가 다릅니다' }; } }   // 전환 도중(비밀번호만 바뀌고 메일 링크는 아직)
  const sn = await withTimeout(fbDb.doc('accounts/' + id).get(), 8000); if (!sn) return { err: '연결이 느립니다. 다시 시도하세요' };
  return { d: sn.exists ? sn.data() : null, legacy: true, id };
}
function fbUpgradeScreen(m, pw, next) {
  m.innerHTML = `<div class="login"><div class="lt">이메일로 전환</div><div class="lg-msg">이제 아이디 대신 이메일로 로그인합니다. 쓸 이메일을 입력하면 확인 메일이 가고, 메일의 링크를 누르면 전환이 끝납니다.</div>
    <input id="up-mail" type="email" placeholder="이메일" autocomplete="email" maxlength="80">${pw.length < 6 ? '<input id="up-pw" type="password" placeholder="새 비밀번호 (6자 이상)" autocomplete="new-password" maxlength="40">' : ''}
    <button class="btn p" id="up-go">확인 메일 보내기</button><button class="btn" id="up-later">나중에</button><div class="lg-msg" id="up-msg"></div></div>`;
  const msg = (t) => { $('#up-msg').textContent = t; };
  $('#up-later').onclick = next;
  $('#up-go').onclick = async () => {
    const mail = fbMail($('#up-mail').value), np = $('#up-pw') ? $('#up-pw').value : pw;
    if (!fbMailOk(mail)) return msg('이메일 형식이 아닙니다'); if (np.length < 6) return msg('비밀번호는 6자 이상');
    $('#up-go').disabled = true; msg('');
    try { await FB.auth.currentUser.updatePassword(np); await FB.auth.currentUser.verifyBeforeUpdateEmail(mail);   // 비밀번호를 그대로(해시 없이) 쓰는 이메일 방식으로 맞춤
      m.innerHTML = `<div class="login"><div class="lt">메일을 보냈습니다</div><div class="lg-msg">메일함(스팸함 포함)에서 링크를 누르면 전환이 끝납니다. 그다음부터는 그 이메일과 비밀번호로 로그인하세요.</div><button class="btn p" id="up-ok">게임 시작</button></div>`; $('#up-ok').onclick = next; }
    catch (e) { msg(fbErr(e)); $('#up-go').disabled = false; }
  };
}
async function fbLogin(email, pw) {   // → { d } 또는 { err }. '@' 없는 입력은 예전 아이디 계정
  if (!email.includes('@')) return fbLegacyLogin(idKey(email), pw);
  try { await FB.auth.signInWithEmailAndPassword(email, pw); } catch (e) { return { err: fbErr(e) }; }
  const sn = await withTimeout(fbDb.doc('accounts/' + email).get(), 8000); if (!sn) return { err: '연결이 느립니다. 다시 시도하세요' };
  return { d: sn.exists ? sn.data() : null };
}
async function fbCreate(email, pw, st) {   // → {} 또는 { err }
  try { await FB.auth.createUserWithEmailAndPassword(email, pw); } catch (e) { return { err: fbErr(e) }; }
  try { await fbDb.doc('accounts/' + email).set({ id: email, json: G.serialize(st), lastTs: st.lastTs, v: st.v || 3, created: Date.now() }); } catch (e) { }   // 실패해도 다음 저장(merge)이 문서를 만듦
  return {};
}
function fbFindScreen(m) {   // 비밀번호 찾기: 재설정 메일 보내기(가입 여부는 알려 주지 않음 — Firebase 이메일 열거 보호)
  m.innerHTML = `<div class="login"><div class="lt">비밀번호 찾기</div>
    <input id="rc-mail" type="email" placeholder="가입한 이메일" autocomplete="email" maxlength="80">
    <button class="btn p" id="rc-go">재설정 메일 보내기</button><button class="btn" id="rc-back">로그인으로</button><div class="lg-msg" id="rc-msg"></div></div>`;
  const msg = (t) => { $('#rc-msg').textContent = t; };
  $('#rc-back').onclick = () => location.reload();
  $('#rc-go').onclick = async () => {
    const email = fbMail($('#rc-mail').value); if (!fbMailOk(email)) return msg('이메일 형식이 아닙니다');
    $('#rc-go').disabled = true; msg('');
    try { await FB.auth.sendPasswordResetEmail(email); msg('메일을 보냈습니다. 메일의 링크에서 새 비밀번호를 정한 뒤 여기서 로그인하세요. 메일이 안 보이면 스팸함도 확인하세요.'); }
    catch (e) { msg(fbErr(e)); }
    $('#rc-go').disabled = false;
  };
}
async function fbAutoLogin(a) {
  if (!fbIsMe(a.id)) return undefined;
  try { const sn = await withTimeout(fbDb.doc('accounts/' + a.id).get(), 8000); if (!sn) return offlineOpen(a); return await openAccount(a.id, sn.exists ? sn.data() : null); }
  catch (e) { return offlineOpen(a); }
}
