# 별무리 원정대 UI 적용 메모

시안을 실행하려면 이 브랜치의 저장소 루트에서 정적 웹 서버를 시작하고 `/play/?preview=guild`를 연다. 영웅, 장비와 조합 재료가 있는 체험용 원정대가 매번 새로 열린다. 일반 게임 진입 경로는 `/play/`다.

[D 전투](review/battle.webp) · [정보](review/cover.webp) · [펼친 화면](review/open.webp) · [영웅 조합](review/fusion.webp)

## 적용할 디자인

- `design/guild-portrait-preview`의 `play/`와 최신 `gh-pages`의 `play/`를 비교한다. 전투 분할 레이아웃, 각 메뉴의 도트 배경, 하단 도트 아이콘은 앞선 디자인 커밋들에 있다. 이번 영웅 화면과 신전 배경은 `3fc4f84` 이후 변경분이다.
- 정보 탭은 실제 보유 영웅을 보여 준다. 3성 원화는 얼굴 좌표를 기준으로 자른다. 원화 전체 보기, 보유 초상화 띠, 전투력·능력치, 스킬 아이콘, 성장·편성·전용장비 동작은 `play/js/ui/heroes.js`와 `play/css/guild.css`에 있다. 원화가 없는 영웅은 기존 도트를 쓴다. 글라시아의 선택 원화는 `play/data/illust.js`와 `play/img/illust/h102v.jpg`를 함께 반영한다.
- D안의 전면 배경은 영웅 조합에 `play/img/ui/altar.webp`, 침수된 신전 전투에 `play/img/ui/ruins.webp`를 사용한다. `play/js/ui/battle.js`의 expedition과 `play/js/ui/fusion.js`의 altar 구조를 guild.css와 함께 적용한다. 전투 상세 버튼은 피해 비중과 스킬을 열고 편성 · 강화는 하단 관리 영역으로 이동한다. 장비 조합은 대장간을 쓴다.
- `play/index.html`의 의존성 순서와 캐시 버전을 반영한다. 게임에 적용할 때는 최신 라이브 저장 구조와 게임 로직을 기준으로 UI 변경을 병합한다. 체험용 원정대 생성과 `?preview=guild` 분기는 디자인 확인용이다.

## 확인 동선

1. 390px에서 전투를 확인하고 정보 탭에서 유키 → 글라시아로 이동하고 전체 원화를 열고 닫는다. 1성 영웅을 누르면 도트를 볼 수 있다.
2. 능력 · 성장에서 경험치 물약과 스킬 강화를 사용한다. 모달을 닫아 갱신된 값을 확인한다. 스킬 아이콘을 누르면 해당 설명으로 이동한다.
3. 전용장비에서 추천 장착을 누르고 편성에서 동료 슬롯 두 자리를 맞바꾼다. 상단 장비 탭에서 공용 장비를 확인한다.
4. 768px로 펼쳐 왼쪽 실시간 전투 옆에서 다른 영웅을 고른다. 조합 탭에서 자동 선택으로 재료 5개를 넣고 영웅을 조합한다.

## D안 전체 탭 체험판

`00d01e2` 이후 소환·도감·던전·장비 공방·장비 조합과 공용 상세 창까지 확장했다. 최신 브랜치의 `play/index.html`에서 `guild.css` 다음에 `kingdom.css`를 로드한다. `play/img/ui/realm0.webp`부터 `realm3.webp`까지 순서대로 천문대, 서고, 성문, 대장간이다. `play/js/ui/`의 gacha, codex, challenge, equip, fusion 렌더링 변경도 함께 반영한다.

- 소환 화면에서 픽업 영웅 정보와 일반·장비·전용 소환을 확인한다.
- 도감에서 소장 원화를 좌우로 넘기고 인연과 장비 수집 현황을 확인한다.
- 던전 위쪽에서 레이드, 무한의 탑, 자원 던전, 속성 시련으로 이동한다.
- 정보 → 장비에서 부위 아이콘으로 해당 강화 칸에 이동한다. 조합 → 장비 조합에서 레전드 조합, 신화 등급업, 신화 돌파를 확인한다.
- 체험판의 장비·재화·던전 기록은 `openGuildPreview()`에서만 생성한다. 공개 버전에서는 이 함수와 체험 진입 분기를 제외한다.

[소환](review/gacha.webp) · [도감](review/codex.webp) · [던전](review/challenge.webp) · [장비](review/equipment.webp) · [장비 조합](review/smith.webp) · [펼친 화면](review/wide.webp)
