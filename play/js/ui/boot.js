// 부팅: 로그인 → 불러오기 → 첫 화면
// ui/*.js는 한 전역 스코프를 공유하는 일반 스크립트(모듈 아님) — index.html의 순서대로 로드. 다른 파일의 함수는 호출 시점에만 쓸 것(최상위에서 즉시 호출 금지).
// ---------- 부팅 ----------
// 시즌 초기화(2026-10-29): 예전 시즌 저장 데이터는 클라우드 backup/season{n}_{아이디}와 이 기기 localStorage에 보관하고 새로 시작. 운영 보상 지급 기록(gifts)은 이어받아 다시 지급되지 않게 함
function seasonCheck(old) {
  const sn = old.season || 1, json = G.serialize(old), id = ACCT ? ACCT.id : 'local';
  try { localStorage.setItem(SAVE_KEY + ':season' + sn + ':' + id, json); } catch (e) { }
  try { if (CLOUD.db && ACCT) CLOUD.db.doc('backup/season' + sn + '_' + id).set({ json, ts: Date.now(), maxClear: old.maxClear || 0 }).catch(() => { }); } catch (e) { }
  const s = G.newState(Date.now()); s.gifts = Object.assign({}, old.gifts || {}); if (old.pnV) s.pnV = old.pnV; return s;   // pnV: 이미 본 업데이트 안내를 시즌이 바뀌었다고 처음부터 다시 띄우지 않게
}
// ---------- 업데이트 안내(2026-12-05 사용자 '업데이트하면 팝업처럼 업데이트 목록 정리해서') ----------
// 게시할 때마다 맨 앞에 { v: index.html의 ?v= 번호, d: 날짜, items: [...] }를 추가. 계정 저장 S.pnV(마지막으로 본 번호)보다 새 항목만 한 번 보여 줌
const PATCH_NOTES = [
  { v: 569, d: '12/19', items: ['장비 조합: <b>장착 중인 유니크도 재료</b>로 쓸 수 있음(목록에 \'장착\' 표시) — 성공하면 새 레전드를, 실패하면 남은 1개를 그 자리에 바로 장착'] },
  { v: 568, d: '12/19', items: ['같은 순간에 스킬이 준비되면 <b>지원 → 수호 → 치유 → 딜러</b> 순서로 시전 — 지원 버프가 먼저 들어가 딜러 스킬이 버프를 받음(예전엔 편성 칸 순서)'] },
  { v: 567, d: '12/13', items: [
    '영웅 창: <b>일러스트를 크게</b> 키웠습니다. 레벨·능력치·스킬까지 보이고, 전용장비와 아래 버튼은 창을 내려야 보입니다',
  ] },
  { v: 566, d: '12/13', items: [
    '영웅 창: 레벨업 <b>+1 · 모두</b> 버튼과 전용장비 <b>변경</b> 버튼을 작게 줄였습니다',
  ] },
  { v: 565, d: '12/13', items: [
    '정보 탭: 출전 5칸 대신 <b>출전 영웅 다섯 명의 일러스트</b>가 나란히 크게 나옵니다. 한 장을 누르면 그 영웅만 넓게 펴지고 능력·스킬이 아래에 나오며, 다시 누르면 접힙니다',
    '편성 바꾸기: 영웅을 고른 뒤 <b>교체</b> 버튼, 빈 자리는 그 칸을 바로 누르면 됩니다. 프리셋은 그대로 위에 있습니다',
  ] },
  { v: 564, d: '12/13', items: [
    '<b>장비 소환</b> 화면에 <b>일괄 분해</b> 버튼을 넣었습니다. 장착 장비보다 점수가 낮은 레어 이하 장비를 한 번에 분해합니다(잠금·유니크 이상 제외)',
  ] },
  { v: 563, d: '12/13', items: [
    '<b>장비 소환</b> 화면에도 전용 소환처럼 <b>자동 분해</b> 설정 줄을 넣었습니다(끔·노말·매직 이하·레어 이하). 장비 화면의 설정과 같은 값입니다',
  ] },
  { v: 562, d: '12/13', items: [
    '<b>소환 화면</b>(영웅·장비·전용): 소환 버튼을 맨 위로 올리고, 소환 레벨·확률은 작은 글씨 한 줄로 줄였습니다',
    '<b>소환 결과</b>가 항상 창 맨 아래에 고정되어 보입니다. 결과가 많으면 그 칸 안에서 넘겨 봅니다',
    '장비 소환의 천장 게이지, 전용 소환의 자동 분해·일괄 분해·중복 정리를 그림 위로 올렸습니다',
  ] },
  { v: 561, d: '12/13', items: [
    '정보 탭: <b>영웅·장비 버튼을 오른쪽 위</b>로, <b>출전 중(편성·프리셋)을 그 바로 아래</b>로 옮겼습니다',
    '큰 그림 아래의 영웅 썸네일 줄을 없앴습니다 — 큰 그림은 대표 영웅입니다',
  ] },
  { v: 560, d: '12/13', items: [
    '<b>편성 프리셋을 정보 탭</b>(출전 중 카드 아래)으로 옮겼습니다',
    '출전 카드의 <b>버프와 HP 숫자는 \'상세\'를 눌렀을 때만</b> 보입니다',
    '적 <b>속성 표시를 스테이지 버튼 바로 옆</b>에 붙이고, 밝은 배경에서도 보이게 했습니다',
  ] },
  { v: 559, d: '12/13', items: [
    '<b>수정 동굴 보석을 크게 올렸습니다</b> — 소탕 1회가 방치 보석 2시간분입니다(레이드 보석도 같은 기준)',
    '수련의 숲(물약)·영혼의 제단(영혼석)·속성의 시련(승급석)·잊힌 대장간(강화석) 보상을 <b>2배</b>로 올렸습니다',
    '이번 시즌에 예전 기준으로 받은 던전 보상의 <b>차이만큼 소급 지급</b>합니다(접속하면 1회)',
  ] },
  { v: 558, d: '12/12', items: [
    '<b>자동 도전 버튼을 위쪽 배속 버튼 왼쪽</b>으로 옮겼습니다',
    '\'편성 · 강화\' 버튼을 없애고, <b>편성 프리셋·스탯 강화·유물 줄이 전투 화면 아래에 항상 보이게</b> 했습니다',
  ] },
  { v: 557, d: '12/12', items: [
    '전투 화면에서 <b>\'다음 상대\' 패널과 \'출전 영웅\' 제목을 뺐습니다</b>. 속성·관문 꼬리표는 제목 옆으로 옮겼고, 보스 체력은 전장 위쪽 띠에 그대로 나옵니다',
  ] },
  { v: 556, d: '12/12', items: [
    '<b>시즌 5 시작</b>: 모든 계정이 처음부터 다시 시작합니다(시즌 4 기록은 보관). 시즌 기념 <b>보석 10,000개</b>를 드립니다',
    '골드 강화의 <b>체력·방어력 비용 증가를 완화</b>했습니다(체력 300레벨·방어력 280레벨 이후). 공격력 비용은 그대로입니다',
    '<b>화면 디자인 개편</b>: 전투 화면 전체 배경, 정보 탭의 영웅 원화와 초상화 띠, 소환·도감·던전·장비·조합 화면의 새 배경',
  ] },
  { v: 555, d: '12/12', items: [
    '전투 진단 기록 추가: 전멸·재도전·보스 처치가 저장에 최근 300줄까지 남습니다(문제 확인용, 게임 진행에는 영향 없음)',
  ] },
  { v: 554, d: '12/12', items: [
    'v0553에서 바꿨던 <b>전멸 후 후퇴·재도전 방식을 예전(v0552)으로 되돌렸습니다</b>. 빠른 재등반도 다시 동작합니다',
  ] },
  { v: 553, d: '12/12', items: [
    '<b>일일 임무에서 골드 강화를 뺐습니다</b>. 남은 임무 5개의 보석을 250 → 300으로 올려서 하루에 받는 합계(2,000)는 그대로입니다',
    '장비 조합의 신화 등급업 화면에 <b>지금까지 시도·성공 횟수</b>가 표시됩니다',
  ] },
  { v: 552, d: '12/08', items: [
    '<b>라이나 조정</b>: 천뢰 연쇄가 튕길 적이 없어 <b>같은 적을 다시 맞힐 때는 피해가 절반</b>입니다. 적이 여럿일 때와 개성(속성 종류당 +35%)은 그대로입니다',
  ] },
  { v: 551, d: '12/08', items: [
    '장비 소환 화면의 레전드 목록에서 신화 돌파를 끝낸 종류가 <b>5/5 돌파</b>로, <b>금색</b>으로 표시됩니다',
  ] },
  { v: 550, d: '12/08', items: [
    '<b>신화 +5(풀돌파)</b>까지 올린 장비 종류는 장비 소환·드롭·장비 조합에서 <b>더 이상 나오지 않습니다</b>. 그만큼 다른 레전드가 나옵니다',
    '장비 소환 화면의 레전드 목록에 풀돌파한 종류가 <b>풀돌파</b>로 표시됩니다',
  ] },
  { v: 549, d: '12/06', items: [
    '출전 카드의 얼굴이 잘리지 않도록 <b>조금 멀리서</b> 보이게 했습니다(칸 크기는 그대로)',
  ] },
  { v: 548, d: '12/06', items: [
    '<b>하단 메뉴 아이콘</b> 여섯 개를 게임에 맞는 도트 그림으로 바꿨습니다',
    '길드홀·대장간·소환 제단·서고 <b>머리글 배경</b>도 도트 그림으로 바꿨습니다',
    '<b>영웅 조합</b> 화면에는 별의 인장이 있는 신전 배경이 들어갑니다(장비 조합은 대장간 그대로)',
  ] },
  { v: 547, d: '12/06', items: [
    '<b>정보 탭의 영웅 카드</b>를 예전처럼 도트 그림으로 되돌렸습니다(조합·소환 결과 카드도 같은 카드라서 함께 돌아갑니다). 도감은 원화 그대로입니다',
  ] },
  { v: 546, d: '12/06', items: [
    '<b>장비 소환·전용 소환</b> 화면에서 영웅·장비·전용 소환 버튼 세 개를 영웅 소환처럼 맨 위로 올리고, 그림은 그 아래로 내렸습니다',
    '던전·소환을 비롯한 각 화면 <b>머리글 그림의 높이</b>를 절반 정도로 줄였습니다',
  ] },
  { v: 545, d: '12/06', items: [
    '전투 화면의 <b>제목 줄·편성 프리셋 버튼·스킬 아이콘</b>을 작게 줄였고, 그만큼 <b>전장이 더 커졌습니다</b>',
    '출전 카드의 얼굴 칸 위쪽에 <b>영웅 이름</b>을 다시 넣었습니다',
  ] },
  { v: 544, d: '12/06', items: [
    '출전 카드의 원화를 <b>얼굴만</b> 나오게 줄였습니다. 이름과 별 표시는 빼고, 피해 비중(%)은 얼굴 아래쪽에 겹쳐서 표시합니다',
    '카드가 낮아진 만큼 <b>전장이 커졌습니다</b>',
  ] },
  { v: 543, d: '12/06', items: [
    '전투 화면에서 <b>다음 상대 패널</b>과 <b>출전 영웅 5/5</b> 제목을 뺐습니다. 보스 정보는 예전처럼 전장 안에 표시되고, 전장이 그만큼 커졌습니다',
    '지역명과 스테이지 번호를 <b>한 줄</b>로 합쳤습니다. 속성·기믹 꼬리표와 자동 도전 버튼은 예전처럼 제목 오른쪽에 있습니다',
  ] },
  { v: 542, d: '12/06', items: [
    '전투 화면의 디자인을 <b>정보·장비·소환·조합·도감·던전</b> 화면에도 적용했습니다. 화면마다 길드홀·대장간·소환의 방·서고 그림이 들어간 머리글이 생겼습니다',
    '<b>하단 메뉴 아이콘</b> 여섯 개를 새로 그렸습니다(검·투구·소환석·모루·책·던전 관문)',
    '영웅 카드는 보유했거나 만난 영웅이면 <b>원화</b>로 보입니다. 던전 목록에는 들어갈 전장의 배경이 깔립니다',
  ] },
  { v: 541, d: '12/06', items: [
    '<b>전투 화면</b>을 다시 배치했습니다. 지역명 → 전장 → <b>보스 정보와 자동 도전 버튼</b> → <b>출전 영웅 카드</b> 순서입니다',
    '보스 패널에는 사냥 중이면 다음 상대와 사냥 진행도가, 보스 교전이 시작되면 보스 남은 체력이 표시됩니다',
    '출전 영웅 카드에 원화와 이름을 크게 넣고, 체력과 스킬 쿨타임을 바로 아래에 두었습니다. 화면을 펼치면 왼쪽 전투와 오른쪽 정보 화면을 함께 쓸 수 있습니다',
  ] },
  { v: 540, d: '12/06', items: [
    '속성 레전드·신화 장비의 고정 줄이 부위마다 달라졌습니다. <b>무기</b>는 속성 영웅 공격력, <b>갑옷</b>은 <b>속성 영웅 체력</b>(+80%, 신화 +240%), <b>장신구</b>는 <b>속성 영웅 치명타 피해</b>(+160%p, 신화 +480%p)입니다',
    '무속성 갑옷(불사왕의 갑주)은 전원 체력, 무속성 장신구(별무리의 인장)는 전원 치명타 피해로 바뀌었습니다',
    '가진 장비는 고정 줄만 새 정의로 바뀌고, 나머지 줄·돌파·잠금은 그대로입니다',
  ] },
  { v: 539, d: '12/06', items: [
    '<b>허수아비</b>는 이제 단계와 상관없이 <b>방어력 1·치명 저항 0</b>으로 고정입니다. 편성끼리 순수한 피해량을 비교할 수 있습니다',
    '<b>주간 레이드</b> 보스도 치명 저항이 없어졌습니다(예전엔 최고 기록에 따라 최대 90%)',
  ] },
  { v: 538, d: '12/06', items: [
    '세실리아 <b>성벽 강림</b>의 반사 계수를 방어력 ×9 → <b>×3</b>으로 낮췄습니다',
    '<b>허수아비</b> 방어력을 최고 기록이 아니라 <b>지금 싸우는 단계</b> 기준으로 바꿨습니다(딜러 피해가 0%로 나오던 문제). 공격하지 않는 허수아비에게 반사가 터지던 문제도 고쳤습니다',
  ] },
  { v: 537, d: '12/06', items: [
    '수호의 돌파 보너스 방어력이 <b>반사 피해</b>까지 키우던 문제를 고쳤습니다. 반사 피해는 보너스 이전 방어력으로 계산합니다(버티는 힘은 그대로)',
  ] },
  { v: 536, d: '12/06', items: [
    '방금 올린 수호 방어력 10배는 되돌렸습니다',
    '대신 <b>수호</b> 영웅은 <b>돌파·초월 1단계마다 체력과 방어력이 +50%</b> 더 오릅니다(돌파 4 = ×3, 초월 2 = ×4.5). 돌파한 수호는 높은 단계에서도 잘 버티고, 치유 영웅은 여전히 필요합니다',
  ] },
  { v: 535, d: '12/06', items: [
    '<b>수호</b> 영웅의 기본 방어력이 <b>10배</b>가 됐습니다. 높은 단계에서 잡몹 한 방에 쓰러지던 문제를 고쳤습니다(치유 영웅은 여전히 필요합니다)',
  ] },
  { v: 534, d: '12/06', items: [
    '<b>초월 5/5</b>까지 키운 영웅은 이제 소환에서 나오지 않습니다. 그 자리에 같은 등급의 다른 영웅이 나옵니다(픽업·지정 소환 포함)',
  ] },
  { v: 533, d: '12/06', items: [
    '이번 조정으로 내려간 단계를 다시 오를 때 <b>빠른 재등반</b>이 됩니다. 보스를 10초 안에 잡으면 200단계 위로 바로 이동합니다(이동만 하고 보상은 없음). 최고 기록에 다시 닿으면 끝나는 <b>1회성</b> 기능입니다',
  ] },
  { v: 532, d: '12/06', items: [
    '이미 깬 단계에서 계속 전멸하면 <b>물러나는 폭이 1·2·4·8…로 커집니다</b>. 버틸 수 있는 곳을 찾으면 그 사이를 반씩 좁혀 올라가서, 버틸 수 있는 가장 높은 단계를 금방 찾습니다',
  ] },
  { v: 531, d: '12/05', items: [
    '<b>주간 레이드 보상</b>을 크게 올렸습니다. 이제 보석은 보석 던전, 승급석은 속성의 시련과 비슷한 수준으로 받습니다(이번 주 최고 기록에도 바로 적용)',
  ] },
  { v: 530, d: '12/05', items: [
    '<b>주간 레이드</b>가 허수아비처럼 바뀌었습니다. 보스는 공격하지 않고 죽지도 않으며, 최고 단계와 상관없이 매주 같은 세기로 나옵니다',
    '40초 동안 준 <b>피해량</b>이 클수록 보상이 커집니다(상한 없음). 강해질수록 같은 보스에게 더 큰 피해를 넣고 더 많이 받습니다',
  ] },
  { v: 529, d: '12/05', items: [
    '적 강화 구간을 <b>4,000단계부터</b>로 넓혔습니다. 높은 단계가 훨씬 어려워져서, 전멸하면서 버틸 수 있는 단계까지 자동으로 내려갑니다',
  ] },
  { v: 528, d: '12/05', items: [
    '<b>45,000단계부터</b> 적이 더 빨리 강해집니다. 골드 강화만으로 계속 뚫리던 구간에 벽이 생깁니다(그 아래 단계 난이도는 그대로)',
  ] },
  { v: 527, d: '12/05', items: [
    '아래 단계로 물러나 있을 때 표식을 <b>재정비 ↓N</b> 대신 스테이지 숫자 옆 <b>↓N</b>으로 간단하게',
  ] },
  { v: 526, d: '12/05', items: [
    '최고 단계 표식을 <b>최고</b> 글씨 대신 스테이지 숫자 옆 <b style="color:#ff5a5a">해골</b>로 변경 — 해골이 보이면 빠른 진격 가능',
  ] },
  { v: 525, d: '12/05', items: [
    '스테이지 제목 옆에 <b>최고</b> 표식 추가 — 빠른 진격은 최고 단계에서만 발동합니다. 전멸해서 아래 단계로 물러나 있으면 <b>재정비 ↓N</b>(최고 단계보다 N단계 아래)으로 표시',
  ] },
  { v: 524, d: '12/05', items: [
    '버그 수정: 보스를 바로 잡았는데도 <b>빠른 진격</b>이 안 뜨던 문제 (보스 등장 순간 레벨업·강화·편성 변경이 겹치면 보스전 시간이 잘못 계산됨 · 탑 빠른 돌파·던전 빠른 진격도 같이 수정)',
  ] },
  { v: 523, d: '12/05', items: [
    '일러스트 교체: <b>룬 마녀 티아</b> (도트 디자인에 맞춘 하늘색 단발 · 눈꽃 후드 · 룬 카드)',
  ] },
  { v: 522, d: '12/04~05', items: [
    '새 지역 2곳: <b>침수된 신전</b> · <b>구름 위 폐허</b> (마왕의 성 다음, 지역 12곳) — 지금 스테이지의 지역 이름·심화 번호가 바뀔 수 있음',
    '새 몬스터 8종: 들멧돼지 · 칼날매 · 수정 딱정벌레 · 동굴 아귀 · 산호 소라게 · 침수된 파수병 · 구름가오리 · 부유석 골렘',
    '일러스트 교체: 미즈하 · 세이아 · 라이나 · 실비아 · 실피 · 제피라 · 하루',
    '★3 궁극기 아이콘 20종 새로 그림',
    '★3 지원 10명의 2번 스킬이 전투 시작부터 충전됨',
    '조합 실패로 남는 영웅의 레벨·경험치·각성이 초기화되던 문제 수정',
    '<b>치명타 개편</b>: 치명타 확률 상한(95%)과 초과분→치명타 피해 전환 삭제. 대신 적이 <b>치명 저항</b>을 가짐(스테이지 1000부터 100단계마다 1%p, 최대 90%) — 치명타 확률에서 그만큼 빠짐. 치명타 확률 강화는 최대 레벨 없음',
    '<b>흡혈 옵션 삭제</b>: 장비의 흡혈 줄은 같은 등급의 <b>치명타 확률</b> 줄로 자동 변경, 수호 전용장비 옵션은 공격력으로. 이제 치유 없는 편성은 오래 버티기 어려움',
    '골드 올인이 치명타 확률을 적 치명 저항을 넘어 100%가 될 때까지 먼저 올림',
    '새 유물 <b>사냥꾼의 조준경</b>: 치명타 확률 +1%p / Lv (상한 없음)',
    '업데이트하면 이 창으로 바뀐 내용을 알려 줌 · 게임을 켜 둔 동안 새 버전이 나오면 업데이트 알림',
  ] },
];
const CUR_V = (() => { const sc = document.querySelector('script[src*="boot.js"]'); const m = sc && /[?&]v=(\d+)/.exec(sc.src); return m ? +m[1] : 0; })();
const whenModalFree = (fn) => { const t = setInterval(() => { if ($('#modal').hidden) { clearInterval(t); fn(); } }, 500); };   // 보상 도착 등 다른 창이 닫힌 뒤에
function showPatchNotes() {
  const seen = S.pnV || 0, list = PATCH_NOTES.filter(n => n.v > seen && n.v <= (CUR_V || 1e9)); if (!list.length) return;
  if (seen === 553) delete S.rc;   // v0553이 첫 전멸에서 S.rc = 0으로 끝내 버린 빠른 재등반을 되살림(2026-12-12 사용자 '수정 롤백' — 12/06 세이브만 보고 고친 것이라)
  S.pnV = Math.max(seen, ...list.map(n => n.v)); save();
  modal(`<h2>업데이트 내역</h2>${list.map(n => `<div class="tiny" style="margin:10px 0 4px">v${String(n.v).padStart(4, '0')} · ${n.d}</div><ul style="margin:0;padding-left:18px;line-height:1.55;font-size:13px">${n.items.map(x => `<li style="margin:4px 0">${x}</li>`).join('')}</ul>`).join('')}<button class="btn p" style="width:100%;margin-top:14px" id="pn-ok">확인</button>`);
  $('#pn-ok').onclick = closeModal;
}
// 켜 둔 동안 새 버전이 게시되면 알림(앱으로 돌아올 때 · 10분마다). index.html의 ?v= 번호로 비교
let verAsked = false;
async function verCheck() {
  if (verAsked || !CUR_V || document.hidden) return;
  try { const t = await (await fetch('index.html?nv=' + Date.now(), { cache: 'no-store' })).text(); const m = /boot\.js\?v=(\d+)/.exec(t); if (!m || +m[1] <= CUR_V) return;
    verAsked = true; whenModalFree(() => { modal(`<h2>새 버전이 있습니다</h2><div style="margin:8px 0 14px;font-size:13px;color:var(--fg2)">v${m[1]} 업데이트가 게시되었습니다. 진행은 저장한 뒤 다시 불러옵니다.</div><button class="btn p" style="width:100%" id="nv-go">지금 업데이트</button><button class="btn" style="width:100%;margin-top:8px" id="nv-later">나중에</button>`);
      $('#nv-go').onclick = () => { save(); try { cloudSave(true); } catch (e) { } setTimeout(() => location.reload(), 800); }; $('#nv-later').onclick = closeModal; }); } catch (e) { }
}
async function boot() {
  $('#main').innerHTML = '<div class="card muted" style="margin-top:20px;text-align:center">불러오는 중…</div>';
  const sa = savedAcct();   // 로그인해 둔 기기는 연결을 더 오래 기다리고(12초), 그래도 안 되면 그 계정의 기기 저장으로 이어 함(ui/core.js offlineOpen) — 새 게임으로 떨어지지 않게
  if (await dbConnect(sa ? 12000 : 4000)) { const a = await autoLogin(); S = a === undefined ? await loginScreen() : a; }
  else if (sa && (S = offlineOpen(sa))) { }
  else S = load();   // 클라우드에 연결할 수 없는 창(권한 없음 등): 이 기기에만 저장
  let reset = false; if (S && (S.season || 1) < C.SEASON) { S = seasonCheck(S); reset = true; }
  // 연결이 늦어 '계정 없는 이 기기 전용 게임'으로 떨어져 있던 동안의 진행을 계정으로 옮김(2026-11-29, 사용자 '스테이지 3보다 훨씬 진행했었음, 45인가까지' — 서버에는 3까지만 있었음). 같은 시즌이고, 계정 쪽 상태보다 나중에 만들어졌고, 더 멀리 간 경우에만. 옮긴 저장과 밀려난 계정 상태는 기기에 이름을 바꿔 보관(다시 옮기지 않게)
  let adopted = false; diagInfo();
  if (S && ACCT && !reset) { try { const raw = localStorage.getItem(SAVE_KEY), o = raw ? G.deserialize(raw) : null;
    if (o && (o.v || 1) >= 3 && (o.season || 1) === C.SEASON && (S.season || 1) === C.SEASON && (o.created || 0) > (S.created || 0) && (o.maxClear || 0) > (S.maxClear || 0)) {
      localStorage.setItem(SAVE_KEY + '#pre_adopt:' + ACCT.id, G.serialize(S)); localStorage.setItem(SAVE_KEY + '#adopted', raw); localStorage.removeItem(SAVE_KEY);
      o.gifts = Object.assign({}, o.gifts || {}, S.gifts || {}); if (S._off) o._off = S._off; DIAG.adopt = { from: S.maxClear || 0, to: o.maxClear || 0, t: Date.now() }; S = o; adopted = true; } } catch (e) { } }
  const fresh = !S;
  if (fresh) { S = G.newState(Date.now()); }
  if (fresh || reset) S._dup = 1;   // 새로 시작한 저장은 되돌릴 중복이 없음
  if (!fresh && !reset) checkIdle();   // 오프라인 보상은 저장(save가 lastTs를 지금으로 덮어씀)보다 먼저 — 2026-10-30 버그 수정: 새로 열면 보상이 0이던 문제
  save(); cloudSave(true);
  for (const id in S.heroes) S.seen[id] = 1;
  if (S.sshard == null) S.sshard = 0; if (!S.relics) S.relics = {};
  G.refill(S, Date.now()); updateBadge();
  { const gifts = G.applyGifts(S, ACCT ? ACCT.id : ''); if (gifts.length) { save(); cloudSave(true); setTimeout(() => modal(`<h2>보상 도착</h2>${gifts.map(x => `<div class="tiny" style="margin:6px 0 4px">${x.gift.name}</div>${x.item ? eqCard(x.item, { noCmp: true }) : ''}${x.removed && x.removed.length ? `<div class="tiny" style="margin:0 0 6px">${x.removed.map(([nm, n]) => `${nm} −${n}`).join(' · ')}</div>` : ''}${x.items && x.items.length ? `<div class="eqbag">${x.items.map(it => eqCard(it, { small: true, noCmp: true })).join('')}</div>` : ''}${x.gift.pity ? `<div class="big"><span>지정 소환 +${x.gift.pity}</span></div>` : ''}${x.note ? `<div class="tiny" style="margin:0 0 6px">${x.note}</div>` : ''}${x.gift.gold || x.gift.crystal ? `<div class="big">${x.gift.gold ? `<span>+${fmt(x.gift.gold)} ${ico('gold')}</span>` : ''}${x.gift.crystal ? `<span>+${fmt(x.gift.crystal)} ${ico('crys')}</span>` : ''}</div>` : ''}`).join('')}`), 600); } }
  { const back = G.dupeRestore(S); if (back.length) { save(); cloudSave(true); setTimeout(() => modal(`<h2>중복 영웅 복구</h2><div class="hgrid" style="margin-top:8px">${back.map(([id]) => heroCard(id, { noParty: true })).join('')}</div>`), 900); } }
  setTab('battle');
  if (fresh) S.pnV = CUR_V; else setTimeout(() => whenModalFree(showPatchNotes), 1500);   // 새로 시작한 계정엔 지난 내역을 보여 주지 않음
  setInterval(verCheck, 600000);
  if (fresh) setTimeout(() => toast(migrated ? '새로 시작' : '사냥 시작!', 3600), 400);
  if (reset) setTimeout(() => toast('시즌 ' + C.SEASON + ' 시작 — 이전 기록은 보관됨', 4200), 400);
  if (adopted) setTimeout(() => toast('이 기기 진행 불러옴', 4200), 400);
  setInterval(() => { if (!document.hidden) save(); }, 15000);
  if (OFFLINE) cloudRetry();
  window.addEventListener('resize', () => { if (onBattle()) BC.resize(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { BC.pause(); save(); cloudSave(true); }
    else { verCheck(); cloudCheck(); const gap = (Date.now() - S.lastTs) / 60000; if (gap >= 1) checkIdle(); else S.lastTs = Date.now(); if (onBattle()) BC.start(); }
  });
}
const start = () => boot();
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start();
