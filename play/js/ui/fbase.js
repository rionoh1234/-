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
// ---------- 비밀번호 찾기(2026-12-03, 사용자 '비번찾기할 수 있는 것도'): 복구 코드 ----------
// 무료 요금제·서버 없이: recovery/{sha256(rc:아이디:코드)} 문서에 h(=Firebase 비밀번호)를 코드로 암호화(AES-GCM)해 둠. 문서 위치는 코드를 아는 사람만 알 수 있고 목록 읽기는 규칙으로 막음.
// 찾기: 아이디+코드 → 문서를 읽어 h를 풂 → 그 h로 로그인 → 새 비밀번호로 바꿈 → 새 코드 발급(예전 코드는 지움). 이메일 재설정은 쓰지 않음(로그인 이메일이 가짜 주소라 메일을 받을 수 없음).
const RC_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // 헷갈리는 0·1·O·I 뺀 32자 → 12자리 = 60비트
const rcSha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rcHex = (u) => Array.from(u).map(b => b.toString(16).padStart(2, '0')).join('');
const rcUnhex = (s) => new Uint8Array(String(s).match(/../g).map(x => parseInt(x, 16)));
const rcKey = async (id, code) => crypto.subtle.importKey('raw', await rcSha('rk:' + id + ':' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
const rcDocId = async (id, code) => rcHex(await rcSha('rc:' + id + ':' + code));
async function fbMakeRecovery(id, h) {   // 로그인 상태에서 새 코드를 만들고 예전 코드는 지움 → 보여 줄 코드 'XXXX-XXXX-XXXX'
  const u = FB.auth.currentUser; if (!u) throw new Error('no-user');
  const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => RC_ABC[b & 31]).join('');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await rcKey(id, code), new TextEncoder().encode(h)));
  const rid = await rcDocId(id, code);
  await FB.fs.doc('recovery/' + rid).set({ uid: u.uid, iv: rcHex(iv), ct: rcHex(ct), t: Date.now() });
  const me = FB.fs.doc('users/' + u.uid), old = (await me.get()).data();
  if (old && old.rc && old.rc !== rid) { try { await FB.fs.doc('recovery/' + old.rc).delete(); } catch (e) { } }
  await me.set({ rc: rid }, { merge: true });
  return code.match(/.{4}/g).join('-');
}
async function fbRecover(id, code, newPw) {   // → { h, d, code } 또는 { err }
  code = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (code.length !== 12) return { err: '복구 코드 12자리를 확인하세요' };
  const bad = { err: '아이디 또는 복구 코드가 다릅니다' };
  let sn; try { sn = await withTimeout(FB.fs.doc('recovery/' + await rcDocId(id, code)).get(), 8000); } catch (e) { return bad; }
  if (!sn) return { err: '연결이 느립니다. 다시 시도하세요' }; if (!sn.exists) return bad;
  let oldH; try { const d = sn.data(); oldH = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rcUnhex(d.iv) }, await rcKey(id, code), rcUnhex(d.ct))); } catch (e) { return bad; }
  try { await FB.auth.signInWithEmailAndPassword(fbEmail(id), oldH); } catch (e) { return { err: fbErr(e) }; }
  const h = await pwHash(id, newPw);
  try { await FB.auth.currentUser.updatePassword(h); } catch (e) { return { err: fbErr(e) }; }
  let code2 = null; try { code2 = await fbMakeRecovery(id, h); } catch (e) { }
  const me = await withTimeout(fbDb.doc('accounts/' + id).get(), 8000);
  return { h, d: me && me.exists ? me.data() : null, code: code2 };
}
const rcHtml = (code) => `<div style="font-size:24px;font-weight:800;letter-spacing:2px;text-align:center;margin:10px 0;user-select:all">${code}</div><div class="tiny" style="line-height:1.5">비밀번호를 잊었을 때 로그인 화면의 '비밀번호 찾기'에서 이 코드로 새 비밀번호를 정합니다. 사진을 찍거나 적어 두세요. 이 코드를 아는 사람은 계정을 가져갈 수 있으니 남에게 알려 주지 마세요. 새로 만들면 예전 코드는 쓸 수 없습니다.</div>`;
function rcShow(m, code, next) { m.innerHTML = `<div class="login"><div class="lt">복구 코드</div>${rcHtml(code)}<button class="btn p" id="rc-ok">적어 뒀어요</button></div>`; $('#rc-ok').onclick = next; }
function fbFindScreen(m, done) {
  m.innerHTML = `<div class="login"><div class="lt">비밀번호 찾기</div>
    <input id="rc-id" placeholder="아이디" autocomplete="username" maxlength="20"><input id="rc-code" placeholder="복구 코드 (XXXX-XXXX-XXXX)" autocapitalize="characters" autocomplete="off" maxlength="20"><input id="rc-pw" type="password" placeholder="새 비밀번호" autocomplete="new-password" maxlength="40">
    <button class="btn p" id="rc-go">비밀번호 바꾸고 로그인</button><button class="btn" id="rc-back">돌아가기</button><div class="lg-msg" id="rc-msg">복구 코드가 없으면 운영자에게 문의하세요</div></div>`;
  const msg = (t) => { $('#rc-msg').textContent = t; };
  $('#rc-back').onclick = () => location.reload();
  $('#rc-go').onclick = async () => {
    const id = idKey($('#rc-id').value), pw = $('#rc-pw').value;
    if (!id) return msg('아이디를 입력하세요'); if (pw.length < 4) return msg('새 비밀번호는 4자 이상');
    $('#rc-go').disabled = true; msg('');
    const r = await fbRecover(id, $('#rc-code').value, pw);
    if (r.err) { msg(r.err); $('#rc-go').disabled = false; return; }
    const s = await openAccount(id, r.d), go = () => done(id, r.h, s);
    if (r.code) rcShow(m, r.code, go); else go();
  };
}
async function fbAutoLogin(a) {
  const u = FB.auth.currentUser; if (!u || u.email !== fbEmail(a.id)) return undefined;
  try { const sn = await withTimeout(fbDb.doc('accounts/' + a.id).get(), 8000); if (!sn) return offlineOpen(a); return await openAccount(a.id, sn.exists ? sn.data() : null); }
  catch (e) { return offlineOpen(a); }
}
