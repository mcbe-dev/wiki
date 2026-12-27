# R101–R160 실측 카드

[실행 준비와 옵션](README.md) · [네이티브 분기](NATIVE.md) · [인수인계](START.md)

예상은 가설이다. A와 B 모두 아직 미실측이다. 명령 뒤 인수는 실행 안내를 따른다.

## R101 · 표시 변화 전송

- hud.mcaddon · `/scriptevent rt:go 101 A`
- hud.mcaddon · `/scriptevent rt:go 101 B`
- hud.mcaddon · `/scriptevent rt:go 101 C`

1. A — 매 틱
2. B — 120칸·정수%·경고 중 하나라도 바뀌면 전송
3. 200틱 동안 막대와 정수, 경고 경계를 녹화. C는 5틱마다 전송
4. 기록 — 호출수·문자수·표시 오차

예상 — B는 A와 같은 표시로 전송 감소, C는 경계 지연 가능

네이티브 확인 — [분기 H](NATIVE.md#h)

## R102 · 막대 보간

- hud.mcaddon · `/scriptevent rt:go 102 A`
- hud.mcaddon · `/scriptevent rt:go 102 B`
- hud.mcaddon · `/scriptevent rt:go 102 C`

1. A — 즉시 잘림
2. B — 이전 색 잔상과 clip 애니메이션
3. 20→80→40→95→10 전환을 촬영. C는 서버 1틱 보간 기준
4. 기록 — 역주행·종점 오차·중간 프레임 수

예상 — B가 재시작하지 않으면 잔상만 남고 진짜 보간은 실패

네이티브 확인 — [분기 A](NATIVE.md#a)

## R103 · 정밀 인덱스

- list.mcaddon · `/scriptevent rt:go 103 A`
- list.mcaddon · `/scriptevent rt:go 103 B`
- list.mcaddon · `/scriptevent rt:go 103 C`

1. A — 기존 1만행 단일 슬라이더
2. B — 100구간과 구간 내 100행 슬라이더
3. 같은 4328번, 첫·끝을 선택. B는 43,27 후 확인. C는 3단계
4. 기록 — 오선택·소요시간·송신량

예상 — B는 정확해도 폼 왕복이 증가, 단일 폼 가상화와 구분

네이티브 확인 — [분기 F](NATIVE.md#f)

## R104 · 행 한 번 눌러 제출

- list.mcaddon · `/scriptevent rt:go 104 A`
- list-click.mcaddon · `/scriptevent rt:go 104 B`
- list.mcaddon · `/scriptevent rt:go 104 C`

1. A — 기존 토글 후 Send
2. B — 행의 toggle과 submit을 같은 누름에 매핑
3. 시작 4320에서 3번째 한 번 탭, 2초 대기. C는 시작 위치+10개 고정 버튼 대안
4. 기록 — 응답 횟수·반환 ID·폼 종료

예상 — B는 토글만 될 가능성. C는 서버 왕복으로 4323 단일 선택

네이티브 확인 — [분기 F](NATIVE.md#f)

## R105 · 지도 캐시

- map.mcaddon · `/scriptevent rt:go 105 A`
- map.mcaddon · `/scriptevent rt:go 105 B`

1. A — 책 대조 후 안 본 지도
2. B — 같은 ID 액자를 먼저 관찰 후 제거
3. 새 접속마다 A/B 순서 교대. 동일 ID 전달 후 1·4·16·64장 순환하고 처음 ID 재표시
4. 기록 — 첫 정상 프레임·유지율·재전송

예상 — B에서만 즉시 표시되면 캐시 의존, 상한 미정

네이티브 확인 — [분기 M](NATIVE.md#m)

## R106 · 동일 ID 지도 갱신

- map.mcaddon · `/scriptevent rt:go 106 A`
- map.mcaddon · `/scriptevent rt:go 106 B`

1. A — 같은 ID를 유지
2. B — 책으로 전환 후 같은 키 재전송
3. 변경 전 전체 지도 로드 후 패치 송신. 1·4·16·64·128 정사각 비교
4. 기록 — 변경 픽셀·프레임 지연·전송 바이트

예상 — A까지 갱신돼야 상시 HUD 가능. B만 되면 재바인딩 필요

네이티브 확인 — [분기 M](NATIVE.md#m)

## R107 · 세대 역행

- hud.mcaddon · `/scriptevent rt:go 107 A`
- hud.mcaddon · `/scriptevent rt:go 107 B`
- hud.mcaddon · `/scriptevent rt:go 107 C`

1. A — 같은 세대의 늦은 순번
2. B — 세대 전환 뒤 이전 세대 재생
3. PLAIN/GUARDED의 20틱별 순번 비교. C는 999→0 및 반주기
4. 기록 — 역행·복구 틱

예상 — 기존 판정은 같은 세대 지연은 거부, 다른 세대 재생은 통과 예상

네이티브 확인 — [분기 H](NATIVE.md#h)

## R108 · 열린 DDUI

- live.mcaddon · `/scriptevent rt:go 108 A`
- live.mcaddon · `/scriptevent rt:go 108 B`

1. A — 최초 스냅샷
2. B — 열린 폼에 수량 합계와 부하 반영
3. 두 명이 열고 한 명만 철괴 수량을 바꿈. 1·10·100회 쓰기와 선택 중 반전·삭제를 비교
4. 기록 — 표시 지연·셀 ID·유효 콜백

예상 — 본인 수량만 반영, 중간 쓰기 병합 가능

네이티브 확인 — [분기 D](NATIVE.md#d)

## R109 · 페이지 재사용

- live.mcaddon · `/scriptevent rt:go 109 A`
- live.mcaddon · `/scriptevent rt:go 109 B`

1. A — ActionForm 재개방
2. B — CustomForm 한 개의 표시값 교체
3. 다음 페이지 10번, 5번째에 빠르게 2회. 포커스와 깜빡임 녹화
4. 기록 — 빈 프레임·응답수·왕복

예상 — B는 재개방 감소, 서로 다른 UI 호스트 영향 포함

네이티브 확인 — [분기 D](NATIVE.md#d)

## R110 · 아틀라스

- hud.mcaddon · `/scriptevent rt:go 110 A`
- hud.mcaddon · `/scriptevent rt:go 110 B`
- hud.mcaddon · `/scriptevent rt:go 110 C`

1. A — 개별 색 텍스처
2. B — 고정 UV 4칸 표시 전환
3. 순서 빨강 초록 파랑 노랑. C는 부모 클립 안에서 큰 그림 이동
4. 기록 — 색 오류·번짐·프레임 시간

예상 — B는 경로 교체 없이 가능, 동적 UV 자체의 증거는 아님

네이티브 확인 — [분기 R](NATIVE.md#r)

## R111 · 숨김 비용

- cost-111A-100.mcaddon · `/scriptevent rt:go 111 A`
- cost-111B-100.mcaddon · `/scriptevent rt:go 111 B`
- cost-111C-100.mcaddon · `/scriptevent rt:go 111 C`
- cost-111D-100.mcaddon · `/scriptevent rt:go 111 D`
- cost-111E-100.mcaddon · `/scriptevent rt:go 111 E`

1. A — 표시
2. B — visible false
3. 동일 개수에서 C ignored, D alpha 0, E 화면 밖도 비교. 전용 빌드만 사용
4. 기록 — p95 ms·메모리·트리 수

예상 — ignored가 생성도 줄이는지 확인, 픽셀만으로 판정 금지

네이티브 확인 — [분기 R](NATIVE.md#r)

## R112 · 식 공유

- cost-112A-100.mcaddon · `/scriptevent rt:go 112 A`
- cost-112B-100.mcaddon · `/scriptevent rt:go 112 B`

1. A — 각 행 동일 산식
2. B — 한 라벨의 결과를 각 행이 참조
3. 표시 텍스트 동일 확인 후 10·100·300행 비교
4. 기록 — p95 ms·누락·오표시

예상 — B는 계산이 줄어도 참조 비용이 생길 수 있음

네이티브 확인 — [분기 H](NATIVE.md#h)

## R113 · 행 재사용

- cost-113A-100.mcaddon · `/scriptevent rt:go 113 A`
- cost-113B-100.mcaddon · `/scriptevent rt:go 113 B`

1. A — 고정 100행 중 10행 표시
2. B — 10개 컨트롤의 값 변경
3. 10행씩 순환. 마지막 페이지와 처음 복귀를 촬영
4. 기록 — 틀린 ID·p95 ms

예상 — B는 트리가 작고 교체 순간 이전 값이 남을 수 있음

네이티브 확인 — [분기 R](NATIVE.md#r)

## R114 · 문자열 부호화

- hud.mcaddon · `/scriptevent rt:go 114 A`
- hud.mcaddon · `/scriptevent rt:go 114 B`
- hud.mcaddon · `/scriptevent rt:go 114 C`

1. A — 고정 폭
2. B — 구분자
3. 같은 3개 플래그를 0~7 순회. C는 비트 정수. 원문과 해석값 대조
4. 기록 — 문자수·해석 오류

예상 — C가 짧아도 디코딩 비용은 별도. 서버 왕복과 UI 해석 구분

네이티브 확인 — [분기 H](NATIVE.md#h)

## R115 · 배율과 밀도

- cost-115A-100.mcaddon · `/scriptevent rt:go 115 A`
- cost-115B-100.mcaddon · `/scriptevent rt:go 115 B`

1. A — 저밀도
2. B — 고밀도
3. GUI 배율 최소·기본·최대, 16:9 및 긴 화면으로 동일 장면 재생
4. 기록 — 잘린 행·판독 가능 열·p95 ms

예상 — 고밀도는 작은 GUI에서 겹침 가능

네이티브 확인 — [분기 R](NATIVE.md#r)

## R116 · 전환 중 역전

- hud.mcaddon · `/scriptevent rt:go 116 A`
- hud.mcaddon · `/scriptevent rt:go 116 B`

1. A — 40틱 간격
2. B — 3틱 간격
3. 좌우 패널 교체 중 반대 이동. 멈춘 뒤 마지막 위치 확인
4. 기록 — 점프 px·잔류 시간

예상 — B가 중간 위치 대신 처음부터 시작할 가능성

네이티브 확인 — [분기 A](NATIVE.md#a)

## R117 · 선택 위치 복구

- list.mcaddon · `/scriptevent rt:go 117 A`
- list.mcaddon · `/scriptevent rt:go 117 B`

1. A — 행 번호 유지
2. B — 고유 ID 유지
3. 4328 선택 후 역순, 필터, 탭 복귀. 각 화면의 첫 ID 확인
4. 기록 — ID 일치·복원 소요

예상 — B는 잔존 ID 추적, 사라지면 대체 표시 필요

네이티브 확인 — [분기 F](NATIVE.md#f)

## R118 · 애니메이션 시계

- hud.mcaddon · `/scriptevent rt:go 118 A`
- hud.mcaddon · `/scriptevent rt:go 118 B`

1. A — 두 개별 애니메이션
2. B — 공통 부모 이동
3. 두 번째 점만 20틱 간격으로 숨겼다 표시, 간격 추적
4. 기록 — 상대 오차 px·누적 드리프트

예상 — 부모 공통 변환은 재표시 후에도 간격 일정 예상

네이티브 확인 — [분기 A](NATIVE.md#a)

## R119 · 숫자 전환

- hud.mcaddon · `/scriptevent rt:go 119 A`
- hud.mcaddon · `/scriptevent rt:go 119 B`
- hud.mcaddon · `/scriptevent rt:go 119 C`

1. A — 즉시 변경
2. B — 틱별 카운트
3. 99→100→1000→9를 반복. C는 자릿수 분리
4. 기록 — 빈 자리·종점 지연·호출수

예상 — B는 호출 증가, C는 자릿수 넘김 정렬 주의

네이티브 확인 — [분기 A](NATIVE.md#a)

## R120 · 동적 색 테마

- hud.mcaddon · `/scriptevent rt:go 120 A`
- hud.mcaddon · `/scriptevent rt:go 120 B`

1. A — 텍스처 교체
2. B — 같은 흰 이미지에 색상별 레이어
3. 4단계 순회. 배경과 글자의 색이 동시에 변하는지 비교
4. 기록 — 불일치 프레임·경로 수

예상 — B는 텍스처 수 감소, 객체 수 증가 가능

네이티브 확인 — [분기 R](NATIVE.md#r)

## R121 · 플레이어 분리

- hud.mcaddon · `/scriptevent rt:go 121 A`
- hud.mcaddon · `/scriptevent rt:go 121 B`

1. A — 동일 패턴
2. B — 서로 다른 식별값
3. 두 클라이언트가 각각 시작, 한 명만 중단 후 재시작
4. 기록 — 상대 표식 노출·영향 횟수

예상 — 각자 자기 표식만. 한 명이라도 섞이면 실패

네이티브 확인 — [분기 H](NATIVE.md#h)

## R122 · 동시 UI 갱신

- live.mcaddon · `/scriptevent rt:go 122 A`
- live.mcaddon · `/scriptevent rt:go 122 B`

1. A — 무조건 쓰기
2. B — 버전 일치 시만 쓰기
3. 두 명이 같은 버전을 읽고 +1을 차례로 누름. 새로 읽은 후 재시도
4. 기록 — 성공·거부·최종값

예상 — A는 덮어쓰기, B는 두 번째 요청 거부 예상

네이티브 확인 — [분기 D](NATIVE.md#d)

## R123 · 지형 캐시 공유

- map.mcaddon · `/scriptevent rt:go 123 A`
- map.mcaddon · `/scriptevent rt:go 123 B`

1. A — 개인 캐시
2. B — 차원·좌표별 공유 캐시
3. 두 명 같은 위치→한 청크 거리→다른 차원. 같은 차원 정렬 시 조회수 합산
4. 기록 — 조회·적중·오염

예상 — 겹친 구역에서만 B 조회 감소 예상

네이티브 확인 — [분기 M](NATIVE.md#m)

## R124 · 지형 무효화

- map.mcaddon · `/scriptevent rt:go 124 A`
- map.mcaddon · `/scriptevent rt:go 124 B`

1. A — 36틱 TTL
2. B — 변경 이벤트와 TTL
3. 관찰점 옆에 돌 설치·제거 후 명령 변경도 대조. 경계 왕복
4. 기록 — 오래된 틱·예외·최종 블록

예상 — 직접 설치는 B가 빠르고 이벤트 없는 변경은 TTL 의존

네이티브 확인 — [분기 M](NATIVE.md#m)

## R125 · 상태 수명

- hud.mcaddon · `/scriptevent rt:go 125 A`
- hud.mcaddon · `/scriptevent rt:go 125 B`

1. A — 한 번 전송
2. B — 40틱마다 재전송
3. F1 전환, 메뉴 복귀, 차원, 리스폰, 재접속을 별도 회차로 측정
4. 기록 — 마지막 정상 표식·복구 틱

예상 — B는 세션 유지 시 복원 가능. 퇴장 뒤 자동 재개는 별개

네이티브 확인 — [분기 H](NATIVE.md#h)

## R126 · 연결부 표현

- render.mcaddon · `/scriptevent rt:go 126 A`
- render.mcaddon · `/scriptevent rt:go 126 B`
- render.mcaddon · `/scriptevent rt:go 126 C`

1. A — 고정 블록 본체
2. B — 본체와 보조 엔티티
3. 같은 선로에서 C 전체 엔티티와도 비교. 4방향 판과 본체 확인
4. 기록 — 객체 수·누락·p95 ms

예상 — B의 연결판 비용을 A와 분리, C와 모양 비교

네이티브 확인 — [분기 G](NATIVE.md#g)

## R127 · 거리별 단순화

- render.mcaddon · `/scriptevent rt:go 127 A`
- render.mcaddon · `/scriptevent rt:go 127 B`

1. A — 항상 모든 판
2. B — 거리 기준 세부 본 숨김
3. 8·24·48블록에서 동일 각도, 24 경계 왕복
4. 기록 — 깜빡임·p95 ms·표시 거리

예상 — B는 원거리 세부만 사라짐, 연산 절감은 미확인

네이티브 확인 — [분기 G](NATIVE.md#g)

## R128 · 묶음 렌더링

- render.mcaddon · `/scriptevent rt:go 128 A`
- render.mcaddon · `/scriptevent rt:go 128 B`

1. A — 한 칸당 1개
2. B — 4칸당 1개
3. 같은 16칸 직선. 시야 가장자리·청크 경계 가로질러 이동
4. 기록 — 개수·잘림·p95 ms

예상 — 4개로 감소하나 묶음 일부가 먼저 사라질 수 있음

네이티브 확인 — [분기 G](NATIVE.md#g)

## R129 · 방향 압축

- render.mcaddon · `/scriptevent rt:go 129 A`
- render.mcaddon · `/scriptevent rt:go 129 B`

1. A — 방향별 프로퍼티 4개
2. B — 4비트 마스크 하나
3. 0~15 순회, 같은 시점의 판 4개와 로그 비교
4. 기록 — 디코드 오류·패킷량·p95 ms

예상 — 동일 표시 기대. 속성 수와 바이트 절감은 별개

네이티브 확인 — [분기 G](NATIVE.md#g)

## R130 · 부분 변경

- render.mcaddon · `/scriptevent rt:go 130 A`
- render.mcaddon · `/scriptevent rt:go 130 B`

1. A — 매번 네 방향 재지정
2. B — 변한 방향만 지정
3. 한 번에 한 비트만 바뀌는 순서로 순환. 재진입 대조
4. 기록 — 호출수·실제 전송·누락

예상 — B에서 호출 감소, 엔진 자체 중복 제거 가능

네이티브 확인 — [분기 G](NATIVE.md#g)

## R131 · 임의 HUD 터치

- pad.mcaddon · `/scriptevent rt:go 131 A`
- pad.mcaddon · `/scriptevent rt:go 131 B`

1. A — 색만 있는 판
2. B — 입력 버튼
3. 조준점을 블록에 두고 판 중앙·바깥 탭
4. 기록 — 눌림색·게임 반응

예상 — B의 주황 H는 hover, 초록은 눌림

네이티브 확인 — [분기 T](NATIVE.md#t)

## R132 · 터치 차단

- pad.mcaddon · `/scriptevent rt:go 132 A`
- pad.mcaddon · `/scriptevent rt:go 132 B`

1. A — prevent_touch_input false
2. B — true
3. 안팎에서 같은 거리 스와이프와 탭
4. 기록 — 회전각·공격·눌림

예상 — B의 게임 입력만 차단되는지 확인

네이티브 확인 — [분기 T](NATIVE.md#t)

## R133 · 화면 스택

- pad.mcaddon · `/scriptevent rt:go 133 A`
- pad-stack.mcaddon · `/scriptevent rt:go 133 B`

1. A — 기본 HUD
2. B — HUD 유지와 always_accepts_input 전용 RP
3. 일시정지 화면의 빈 가장자리 뒤 버튼 탭
4. 기록 — 뒤쪽 활성·상단 입력

예상 — 뒤 화면까지 이벤트가 전파될지 미정

네이티브 확인 — [분기 T](NATIVE.md#t)

## R134 · 로컬 토글

- pad.mcaddon · `/scriptevent rt:go 134 A`
- pad.mcaddon · `/scriptevent rt:go 134 B`

1. A — 순간 버튼
2. B — 지속 토글
3. 두 번 탭, 메뉴 열고 닫기, 차원 이동
4. 기록 — 체크 상태·초기화

예상 — 토글은 재생성 전까지 유지 가능

네이티브 확인 — [분기 T](NATIVE.md#t)

## R135 · 멀티터치

- pad.mcaddon · `/scriptevent rt:go 135 A`
- pad.mcaddon · `/scriptevent rt:go 135 B`

1. A — 정지 단일 탭
2. B — 두 버튼
3. 이동하면서 두 번째 손으로 A와 B를 번갈아 누르고 양손 순서 반전
4. 기록 — 벡터 끊김·동시 색

예상 — 두 포인터 독립 여부 미정

네이티브 확인 — [분기 T](NATIVE.md#t)

## R136 · 지속 입력

- pad.mcaddon · `/scriptevent rt:go 136 A`
- pad.mcaddon · `/scriptevent rt:go 136 B`

1. A — 순간 버튼
2. B — 핫바 순환 버튼
3. 0.1·1·3초 누르고 해제
4. 기록 — 첫 변화·반복수·잔류

예상 — 눌림색과 반복 신호는 다를 수 있음

네이티브 확인 — [분기 T](NATIVE.md#t)

## R137 · 드래그 진입

- pad.mcaddon · `/scriptevent rt:go 137 A`
- pad.mcaddon · `/scriptevent rt:go 137 B`

1. A — 떨어진 판
2. B — 맞닿은 판
3. 왼쪽부터 오른쪽으로 누른 채 이동 후 밖에서 뗌
4. 기록 — 진입·해제·고착

예상 — 처음 누른 판만 포인터를 유지할 가능성

네이티브 확인 — [분기 T](NATIVE.md#t)

## R138 · 히트 영역

- pad.mcaddon · `/scriptevent rt:go 138 A`
- pad.mcaddon · `/scriptevent rt:go 138 B`

1. A — 그림과 입력 24
2. B — 그림 24 입력 48
3. 중심에서 10·18·26 GUI 단위 탭
4. 기록 — 실제 경계·오작동

예상 — B만 18에서 켜지면 독립 영역 성공

네이티브 확인 — [분기 T](NATIVE.md#t)

## R139 · 인벤토리 복제

- pad.mcaddon · `/scriptevent rt:go 139 A`
- pad.mcaddon · `/scriptevent rt:go 139 B`

1. A — 기본 말줄임표
2. B — hotbar_inventory_button
3. 각 버튼 한 번씩, 닫고 재시도
4. 기록 — 창 열림·중복

예상 — 처리기 재사용의 양성 대조 후보

네이티브 확인 — [분기 I](NATIVE.md#i)

## R140 · 핫바 복제

- pad.mcaddon · `/scriptevent rt:go 140 A`
- pad.mcaddon · `/scriptevent rt:go 140 B`
- pad.mcaddon · `/scriptevent rt:go 140 C`
- pad.mcaddon · `/scriptevent rt:go 140 D`
- pad.mcaddon · `/scriptevent rt:go 140 E`

1. A — 기본 1번
2. B — hotbar_select
3. 4번에서 시작. C slot_1, D 이전, E 다음도 비교
4. 기록 — 선택·복원·원본 차이

예상 — B는 컬렉션 의존 가능. 순환 ID가 대안

네이티브 확인 — [분기 I](NATIVE.md#i)

## R141 · 점프 복제

- pad.mcaddon · `/scriptevent rt:go 141 A`
- pad.mcaddon · `/scriptevent rt:go 141 B`

1. A — 기본 점프
2. B — jump
3. 평지에서 짧게·길게. 자동 점프 끄기
4. 기록 — Jump 이벤트·높이

예상 — UI만 눌리고 실제 점프 없을 수 있음

네이티브 확인 — [분기 I](NATIVE.md#i)

## R142 · 웅크리기 복제

- pad.mcaddon · `/scriptevent rt:go 142 A`
- pad.mcaddon · `/scriptevent rt:go 142 B`

1. A — 기본 웅크리기
2. B — sneak
3. 탭 설정과 유지 설정 각각 2초 누름
4. 기록 — 입력 틱·실제 자세

예상 — 터치 펄스와 자세 유지 구분

네이티브 확인 — [분기 I](NATIVE.md#i)

## R143 · 이동 복제

- pad.mcaddon · `/scriptevent rt:go 143 A`
- pad.mcaddon · `/scriptevent rt:go 143 B`
- pad.mcaddon · `/scriptevent rt:go 143 C`

1. A — 기본 전진
2. B — forward
3. 시점 고정 2초 누르고 떼기. C sprint 비교
4. 기록 — 벡터·변위·잔류

예상 — 대상 ID가 처리되지 않을 가능성

네이티브 확인 — [분기 I](NATIVE.md#i)

## R144 · 사용 복제

- pad.mcaddon · `/scriptevent rt:go 144 A`
- pad.mcaddon · `/scriptevent rt:go 144 B`

1. A — 직접 사용
2. B — use
3. 일반 망원경으로 허공 탭·홀드. 블록 조작과 분리
4. 기록 — 사용 시작·종료·화면 확대

예상 — 처리기 없으면 색만 변화

네이티브 확인 — [분기 I](NATIVE.md#i)

## R145 · 입력 연쇄

- pad.mcaddon · `/scriptevent rt:go 145 A`
- pad.mcaddon · `/scriptevent rt:go 145 B`

1. A — 직접 인벤토리 대상
2. B — 중간 ID를 거쳐 인벤토리 호출
3. 인벤토리 재진입 및 3회 탭
4. 기록 — 직접 대비 호출수

예상 — 재매핑이 한 단계에서 끝날 수 있음

네이티브 확인 — [분기 I](NATIVE.md#i)

## R146 · 편집기 노출

- pad.mcaddon · `/scriptevent rt:go 146 A`
- pad.mcaddon · `/scriptevent rt:go 146 B`

1. A — 기본 배치 편집
2. B — 새 HUD 판 활성
3. 기본과 새 판 이동·크기 변경 시도 후 재접속
4. 기록 — 편집 가능·저장

예상 — 커스텀 판은 편집 목록에서 제외될 가능성

네이티브 확인 — [분기 I](NATIVE.md#i)

## R147 · 선택 직후 복원

- pad.mcaddon · `/scriptevent rt:go 147 A`
- pad.mcaddon · `/scriptevent rt:go 147 B`
- pad.mcaddon · `/scriptevent rt:go 147 C`

1. A — 선택만
2. B — 다음 틱 원위치
3. 4번→8번, C는 이벤트 즉시 복원. 원본 8번으로도 대조
4. 기록 — 선택 이벤트·복원 지연·재진입

예상 — 원상 복귀 이벤트가 추가될 수 있음

네이티브 확인 — [분기 S](NATIVE.md#s)

## R148 · 같은 슬롯 반복

- pad.mcaddon · `/scriptevent rt:go 148 A`
- pad.mcaddon · `/scriptevent rt:go 148 B`

1. A — 다른 빈 슬롯
2. B — 같은 빈 슬롯
3. 4번에서 8번 탭 후 8번 5회, 일반 핫바 대조
4. 기록 — 이벤트수·실제 탭수

예상 — 변경 이벤트만으로 반복 감지 어려움

네이티브 확인 — [분기 S](NATIVE.md#s)

## R149 · 맥락 버튼

- pad.mcaddon · `/scriptevent rt:go 149 A`
- pad.mcaddon · `/scriptevent rt:go 149 B`

1. A — 대상 밖
2. B — 단일 상호작용 대상
3. 빈손으로 표적 조준 후 돌아서기, 버튼과 직접 탭 대조
4. 기록 — 문구·서버 태그

예상 — 조준 범위 안에서만 나타날 가능성

네이티브 확인 — [분기 S](NATIVE.md#s)

## R150 · 다중 상호작용

- pad.mcaddon · `/scriptevent rt:go 150 A`
- pad.mcaddon · `/scriptevent rt:go 150 B`
- pad.mcaddon · `/scriptevent rt:go 150 C`

1. A — 단일 항목
2. B — 항목 2개
3. 빈손과 막대기 각각 조준·탭. C는 두 항목 순서 반전
4. 기록 — 표시 문구·실제 이벤트

예상 — 첫 유효 항목만 처리될 수 있음

네이티브 확인 — [분기 S](NATIVE.md#s)

## R151 · 비차단 폼

- overlay.mcaddon · `/scriptevent rt:go 151 A`
- overlay-pass.mcaddon · `/scriptevent rt:go 151 B`

1. A — 기본 폼
2. B — 비차단 화면 변형
3. 폼 열린 상태로 이동·시점·버튼 탭, 뒤로 닫기
4. 기록 — 벡터·응답·시점·잠금

예상 — 표시가 남아도 네이티브에서 이동 차단 가능

네이티브 확인 — [분기 F](NATIVE.md#f)

## R152 · 응답 후 재개방

- overlay.mcaddon · `/scriptevent rt:go 152 A`
- overlay-pass-repeat.mcaddon · `/scriptevent rt:go 152 B`
- overlay-pass-repeat.mcaddon · `/scriptevent rt:go 152 C`

1. A — 한 번만
2. B — 1틱 후 재개방
3. 3회 선택, 취소 시 종료. C는 5틱 간격
4. 기록 — 빈 프레임·취소 사유·응답수

예상 — 간격에 따라 busy 또는 깜빡임

네이티브 확인 — [분기 F](NATIVE.md#f)

## R153 · 입력 출처

- pad.mcaddon · `/scriptevent rt:go 153 A`
- pad.mcaddon · `/scriptevent rt:go 153 B`

1. A — 기본 핫바 1번
2. B — 복제 slot_1
3. 두 경로 각각 4번에서 1번 선택. 로그의 필드 비교
4. 기록 — 구분 가능 필드·오분류

예상 — 동일 선택 이벤트만으로 출처 판정 불가 예상

네이티브 확인 — [분기 S](NATIVE.md#s)

## R154 · 이동 제한 중 벡터

- pad.mcaddon · `/scriptevent rt:go 154 A`
- pad.mcaddon · `/scriptevent rt:go 154 B`

1. A — 일반 이동
2. B — Movement 일시 제한
3. 평지에서 전후좌우 각각 2초 후 자동 복구 확인
4. 기록 — 벡터·변위·복원

예상 — 변위 0과 벡터 유지가 동시에 충족돼야 성공

네이티브 확인 — [분기 S](NATIVE.md#s)

## R155 · 8방향 패드

- pad.mcaddon · `/scriptevent rt:go 155 A`
- pad.mcaddon · `/scriptevent rt:go 155 B`

1. A — 각 방향 탭
2. B — 연속 이동
3. 시계 방향 8칸 누르고 중앙으로 복귀
4. 기록 — 정답 방향·미해제

예상 — 독립 탭보다 연속 입력 누락 가능

네이티브 확인 — [분기 T](NATIVE.md#t)

## R156 · 두 축 슬라이더

- axes.mcaddon · `/scriptevent rt:go 156 A`
- axes-cross.mcaddon · `/scriptevent rt:go 156 B`

1. A — 평행 X/Y
2. B — 직교 X/Y
3. 한 손가락으로 교차점부터 대각선 이동 후 두 손 대조, 제출
4. 기록 — 두 축 값·동시 갱신

예상 — 한 포인터가 한 축만 잡을 가능성

네이티브 확인 — [분기 T](NATIVE.md#t)

## R157 · 스크롤 벡터

- axes.mcaddon · `/scriptevent rt:go 157 A`
- axes-scroll.mcaddon · `/scriptevent rt:go 157 B`

1. A — 기본 세로 목록
2. B — 가로 이동 후보
3. 중앙에서 40단위 드래그 후 손을 떼고 표식 및 제출값 확인
4. 기록 — 표식 변위·관성·보고값

예상 — 보이는 이동량이 서버 값으로 노출되지 않을 수 있음

네이티브 확인 — [분기 T](NATIVE.md#t)

## R158 · 중앙 복귀

- pad.mcaddon · `/scriptevent rt:go 158 A`
- pad.mcaddon · `/scriptevent rt:go 158 B`

1. A — 순간 패드
2. B — 토글 패드
3. 중앙 해제, 외부 해제, 알림 전환 후 복귀
4. 기록 — 잔류 프레임·고착

예상 — 토글은 해제 후에도 남는 음성 대조

네이티브 확인 — [분기 T](NATIVE.md#t)

## R159 · 이동과 별도 패드

- pad.mcaddon · `/scriptevent rt:go 159 A`
- pad.mcaddon · `/scriptevent rt:go 159 B`

1. A — 우측 8방향만
2. B — 기본 이동 동시
3. 좌측 전진 유지 중 우측 원형 스와이프 및 개별 탭
4. 기록 — 이동 중단·색 전환

예상 — 독립 시각 반응과 서버 전달은 별개

네이티브 확인 — [분기 T](NATIVE.md#t)

## R160 · 기기 전환

- pad.mcaddon · `/scriptevent rt:go 160 A`
- pad.mcaddon · `/scriptevent rt:go 160 B`

1. A — 고정 터치
2. B — 입력기 전환
3. 터치→패드→키보드→터치, 전환마다 같은 버튼과 기본 조작
4. 기록 — 입력 모드·포커스·유령 입력

예상 — 전환 직후 첫 입력 소모 가능

네이티브 확인 — [분기 T](NATIVE.md#t)
