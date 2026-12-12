// 상태 10: 운영 보상(계정 지정 1회 지급). 지급 기록은 s.gifts[id] = 1 — 같은 보상은 두 번 들어오지 않음.
(function (g) {
  const C = g.RPG.C;
  const G = g.RPG.G;
  // acct: 받을 계정 아이디(없으면 전원) · eq: 장비 [p, g, u, o(옵션 [키, 등급, 수치]), lb?]
  G.GIFTS = [
    { id: '20261025_fire_myth_arm', acct: 'knight082', name: '화염 갑옷 누락 보상', eq: ['arm', 5, 34, [['atk', 5, 1.59], ['hp', 5, 2.4], ['cdmg', 5, 0.6], ['crit', 4, 0.06], ['def', 4, 0.36], ['boss', 4, 0.30]]] },   // 2026-11-15: 화염 영웅 공격력 줄 → 공격력(속성 옵션 삭제)
    // 2026-10-25: 염룡의 비늘 갑주가 옛 캐시 때문에 안 나오던 동안 대신 쌓인 속성 갑옷 레전드 2개씩(빛·질풍·서리·어둠, 장착·잠금 제외 점수 낮은 것부터) → 같은 수의 염룡의 비늘 갑주 레전드로 교환
    { id: '20261030_idle_bug', acct: 'knight082', name: '오프라인 보상 누락 보상 (10시간)', gold: 151000000, crystal: 1670 },   // 2026-10-30: 부팅 순서 버그로 받지 못한 10시간분(109스테이지 기준)
    { id: '20261025_fire_arm_swap', acct: 'knight082', name: '염룡의 비늘 갑주 교환', swap: { remove: [[17, 2], [19, 2], [32, 2], [20, 2]], add: 34 } },
    // 2026-12-02: 조합 재료로 다 쓴 ★1을 다시 뽑으면 NEW 취급이라 지정 소환 게이지 +3이 안 들어오던 분(state/core.js addHero에서 고침). 기록이 없어 역산 — knight08217 약 56~74번(168~222), knight082 0~7번(0~21) → 사용자 '중간값'
    { id: '20261202_pity_reacq', acct: 'knight08217', name: '지정 소환 게이지 누락 보상', pity: 195 },
    { id: '20261202_pity_reacq_b', acct: 'knight082', name: '지정 소환 게이지 누락 보상', pity: 9 },
    // 2026-12-03: '하위 장비 분해'가 유니크(조합 재료)까지 분해하던 분(state/equip.js eqSalvageWorse에서 고침). 누적 획득 기록(eq.got)과 보유를 대조 — 바람가르개(무기) 1개. 옵션은 기록이 없어 새로 굴림
    { id: '20261212_season5', name: '시즌 5 기념', crystal: 10000 },   // 2026-12-12 사용자 '시즌 기념 1만 다이아만' — 전 계정 1회
    { id: '20261213_dg_retro', name: '던전 보상 상향 소급', retro: 1 },   // 2026-12-13 사용자 '지금 못 받은 것들 소급해서 다 받게' — 전 계정 1회, 양은 G.dgRetro
    { id: '20261203_salv_unique', acct: 'knight08217', name: '분해된 유니크 복구', eqU: [2] },
  ];
  const GIFT_ALIAS = { knight08217: 'knight08217@gmail.com', knight082: 'knight082@naver.com' };   // 2026-12-03 아이디 → 이메일 전환(Claude 앱 밖). 예전 아이디로 적힌 보상도 새 이메일 계정에 지급
  // 던전 보상 상향(const/dungeon.js 2026-12-13) 소급: 이번 시즌에 예전 수식으로 받은 양과 새 수식의 차이.
  //   도전(레벨마다 20%)은 Lv.1~현재 레벨 전부, 소탕은 '시즌 시작 뒤 생겼을 수 있는 티켓 − 남은 티켓'장을 현재 레벨로 계산
  //   shortcut: 소탕 횟수 기록이 없어 많은 쪽으로 어림(티켓이 가득 찬 채 버려진 시간도 쓴 것으로 침), 횟수를 기록하게 되면 그 값으로
  const DG_OLD = (k, lv) => { if (k === 'crys') return { crystal: C.gem(150 + 15 * lv) }; const r = C.dungeonReward(k, lv); for (const x in r) r[x] /= 2; return r; };
  G.dgRetro = function (s, now) {
    const add = {}, age = Math.max(0, now - (s.created || now)), cl = (v) => Math.round(v * C.DG_CLIMB), id = (v) => v;
    const plus = (nw, od, n, f) => { for (const x in nw) add[x] = (add[x] || 0) + n * (f(nw[x]) - f(od[x] || 0)); };
    for (const k of C.DG_KINDS) { const d = s.dg && s.dg[k]; if (k === 'gold' || !d || !d.lv) continue;
      for (let l = 1; l <= d.lv; l++) plus(C.dungeonReward(k, l), DG_OLD(k, l), 1, cl);
      plus(C.dungeonReward(k, d.lv), DG_OLD(k, d.lv), Math.max(0, C.TICKET_MAX + Math.floor(age / C.TICKET_REFILL_MS) - d.t), id); }
    if (s.raid && s.raid.best) { const dd = Math.max(0, Math.log10(Math.max(1, s.raid.best)) - 4);
      plus({ crystal: C.raidReward(s.raid.best, 'fire', C.dgCap(s)).crystal }, { crystal: C.gem(150 + 150 * dd) }, Math.max(0, C.TICKET_MAX + Math.floor(age / C.RAID_REFILL_MS) - (s.raid.t || 0)), id); }
    for (const x in add) if (!(add[x] > 0)) delete add[x];
    return add;
  };
  const RETRO_NAME = (x) => x === 'crystal' ? '보석' : x === 'xpot' ? '경험치 물약' : x === 'xstone' ? '영혼석' : x === 'estone' ? '강화석' : C.ELEM_NAME[x.slice(2)] + ' 승급석';
  G.applyGifts = function (s, acctId) {
    s.gifts = s.gifts || {}; const got = [];
    for (const gf of G.GIFTS) {
      if (s.gifts[gf.id] || (gf.acct && gf.acct !== acctId && (GIFT_ALIAS[gf.acct] || gf.acct) !== acctId)) continue;
      s.gifts[gf.id] = 1; const r = { gift: gf };
      if (gf.eq) { const eq = G.ensureEq(s); const [p, gr, u, o, lb] = gf.eq; const it = { id: eq.seq++, p, g: gr, b: 0, u, o: o.map(x => x.slice()) }; if (gr === 5) { it.mv = 2; if (lb) it.lb = lb; eq.mdex = eq.mdex || {}; eq.mdex[u] = 1; } eq.dex[u] = 1; eq.items.push(it); it.lk = 1; r.item = it; }
      if (gf.swap) { const eq = G.ensureEq(s); let n = 0; r.removed = [];
        for (const [u, k] of gf.swap.remove) { const cand = eq.items.filter(x => x.u === u && x.g === 4 && !x.lk && !G.eqIsOn(s, x)).sort((a, b) => G.eqScore(s, a) - G.eqScore(s, b)).slice(0, k);
          eq.items = eq.items.filter(x => !cand.includes(x)); n += cand.length; if (cand.length) r.removed.push([G.eqUnique(u).name, cand.length]); }
        r.items = []; for (let i = 0; i < n; i++) { const it = G.eqMakeU(s, gf.swap.add, Math.random); eq.items.push(it); r.items.push(it); } }
      if (gf.eqU) { const eq = G.ensureEq(s); r.items = r.items || []; for (const u of gf.eqU) { const it = G.eqMakeU(s, u, Math.random); eq.items.push(it); r.items.push(it); } }   // 고유 장비 지정 지급(옵션은 소환과 같은 방식으로 굴림)
      if (gf.pity) s.pity = (s.pity || 0) + gf.pity;   // 지정 소환 게이지
      if (gf.crystal) s.crystal += gf.crystal;
      if (gf.gold) s.gold += gf.gold;
      if (gf.retro) { const a = G.dgRetro(s, Date.now()); if (!Object.keys(a).length) continue;   // 받을 차이가 없으면 알림 없이 수령 처리만
        s.crystal += a.crystal || 0; G.giveUsh(s, a); s.estone = (s.estone || 0) + (a.estone || 0); s.xstone = (s.xstone || 0) + (a.xstone || 0); s.xpot = (s.xpot || 0) + (a.xpot || 0);
        r.add = a; r.note = Object.keys(a).map(x => RETRO_NAME(x) + ' +' + a[x]).join(' · '); }
      got.push(r);
    }
    return got;
  };
})(typeof window !== 'undefined' ? window : globalThis);
