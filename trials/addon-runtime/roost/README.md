# Roost · 고정 좌석에서 화물 한 묶음 옮기기

[한국어](../../../docs/design/invui/entity-inventory-ui.mdx#roost-cargo) · [English](../../../i18n/en/docusaurus-plugin-content-docs/current/design/invui/entity-inventory-ui.mdx#roost-cargo) · [입력과 패킷](../results/roost.json) · [콘텐츠 로그](../results/roost-content.txt) · [네이티브 대조](../../../native-notes/addon-runtime/roost.md)

2026-12-31, Windows 정식판 1.26.71.1 한국어, 로컬 평지 4개, 키보드·마우스 입력 전달. 치트 켬, 실험 기능과 멀티플레이 끔. 월드마다 이 BP와 RP 한 쌍만 사용했다. 엔티티·아이템 형식 1.26.70, manifest 최소 엔진 1.26.70, `@minecraft/server` 2.12.0, `@minecraft/server-ui` 선언 2.0.0, 로그상 로드 2.4.0. [Loft](../README.md#loft-box)의 정적인 한 좌석 모델과 27칸 `container`를 재사용했다. 두 엔티티를 조합하지 않는다.

## 예제 사용

Node.js 22 이상과 저장소 의존성이 있는 루트에서 아직 없는 출력 폴더를 지정한다.

```sh
node trials/addon-runtime/roost/build.mjs guide roost-demo
```

`roost-demo/roost-guide.mcaddon`을 가져와 BP와 RP를 켠다. 직접 넣을 때는 생성된 `behavior_packs/roost`와 `resource_packs/roost`가 한 쌍이다. 가져오기 화면은 측정하지 않았다. 실제로 시험한 월드 안의 두 팩과 최종 ZIP의 16개 파일 내용을 대조했다. ZIP SHA-256은 `3275c61c58d008fddc0ffbecab14d16fff1d7f93bc91b8cff8c8d4a9cbfdb1a2`다.

비어 있는 생존 시험 월드에서 Y=63에 바닥이 있고 (0.5,64,0.5) 주변과 위쪽이 비어 있는지 확인한다. 다른 `roost:fixed`가 없고 단축바가 빈 상태로 가까이 서서 아래 명령을 직접 한 번 실행한다. 네 번째 명령은 **가장 가까운 전망대의 첫 칸을 덮어쓴다.** 처음부터 가져올 물건이 필요 없으면 네 번째 줄은 건너뛴다.

```text
/summon roost:fixed 0.5 64 0.5 0 0
/give @s roost:key
/give @s bread 3
/replaceitem entity @e[type=roost:fixed,c=1] slot.inventory 0 apple 7
/ride @s start_riding @e[type=roost:fixed,c=1] teleport_rider
```

- 인벤토리 키를 누르면 기본 창이 곧 닫힌다. 그 뒤 [열쇠](../../../static/img/rendering/roost/guide-key.png)를 들고 공중에 사용한다. 대체 명령은 `/scriptevent roost:open cargo`다. 명령은 플레이어가 직접 실행한다.
- [첫 메뉴](../../../static/img/rendering/roost/guide-take.png)에서 사과를 꺼내면 [단축바에 사과 7개](../../../static/img/rendering/roost/guide-carrying.png)가 보인다. 다시 열고 [넣기](../../../static/img/rendering/roost/guide-store.png)를 선택한다. 메뉴는 한 번 고르면 닫힌다. 칸 번호는 꺼낼 때 탑승물, 넣을 때 플레이어의 1부터 시작하는 번호다. 스크립트 인덱스는 0부터 시작한다.
- [메뉴](menu.js)가 플레이어 한 명당 한 요청만 대기시키고 응답 시점에 같은 탑승물인지 다시 확인한다. [이동 처리](cargo.js)는 같은 칸의 유형, 수량, 겹치기 가능 여부와 제한 속성을 다시 보고 대상의 첫 빈칸으로 한 묶음을 옮긴다. 잠금, 사망 시 유지, 이름, 설명, 동적 속성이 붙은 물건은 제외한다. 같은 수량과 속성의 교체품을 식별할 고유 번호는 없다. 여러 사람의 소유권을 구별할 때는 실행 직전 권한 검사도 추가한다.
- `guide`에 월드 자동 설정이나 채우기 코드는 없다. 별도 메뉴를 쓸 때도 기본 창의 거리 판정은 남는다.

## 계측 재현

**`lab`은 폐기할 단일 플레이어 평지에서만 실행한다.** 시작 명령이 바닥·벽, 게임 규칙, 효과, 카메라, 단축바, 위치를 바꾼다. 시험 중 하차, 물건 교체, 소지품 빈칸 채우기도 수행한다. 정상적인 월드에는 `guide`만 사용한다.

```sh
node trials/addon-runtime/roost/build.mjs lab roost-lab
node --test scripts/roost.test.mjs scripts/loft-box.test.mjs
node trials/addon-runtime/roost/measure.mjs
```

1. 새 월드에서 로그를 켜고 `/scriptevent roost:lab start`를 실행한다. 이후 아래 각 행 앞에 `/scriptevent roost:lab `을 붙인다. `seat`는 이전 시험 탑을 정리하고 사과 7개를 첫 칸에 넣는다. 재현 시 각 시험 전 플레이어의 사과 수를 0으로 맞춘다.
2. `seat fixed survival near` 직후 약 1초 기다렸다가 인벤토리 키를 누른다. 첫 시험 이름 `near`도 고정한 높은 좌석이다. 닫기 입력 없이 HUD가 돌아오면 `note automatic`을 남긴다. 열쇠로 꺼내고 다시 넣는다. `view`는 촬영용이며 `reset`으로 되돌린 뒤에만 창을 연다.
3. `later stale 50` 직후 열쇠를 사용하고 3초 이상 기다린 뒤 첫 버튼을 누른다. 폼에 표시된 7개를 응답 전 6개로 바꾼다. 다음은 `later leave 50`으로 같은 시간 동안 하차시킨다. 두 번 모두 `changed`와 수량을 확인한다.
4. `seat fixed survival fixed-s2`, `seat fixed creative fixed-c1`, `seat raised creative raised-c1`, `seat fixed creative fixed-c2`, `seat raised survival raised-s1`, `seat fixed survival fixed-s3`에서 같은 키를 누른다. `raised`만 원점을 Y=67로 올리고 좌석 Y에서 3, 모델 Y에서 48을 뺐다. 유지된 경우 Esc로 닫은 뒤 `note manual`을 남긴다.
5. 마지막 탑에서 열쇠로 열었다가 Esc로 취소한다. `later fill 60` 직후 `/scriptevent roost:open cargo`로 열고 4초 이상 기다린 뒤 첫 버튼을 누른다. 대기 중 남은 소지품 칸을 돌로 채운다. `full` 이후에도 사과 수는 `[7,0]`이다.
6. 새 계측 월드의 `seat fixed survival repeat-s`로 기본 창과 열쇠 왕복을 다시 확인한다. `[7,0] → [0,7] → [7,0]`은 두 월드에서 같았다.

## 자료 읽기

| 순서와 결과 키 | 실제 팩 | 결과 |
| --- | --- | --- |
| A · `lab` | `lab --initial-icon` | 기본 창 7회, 폼 6회. 첫 꺼내기·넣기는 폼 제시 후 각각 370·166틱이었다. 수량 변경, 하차, 취소, 빈칸 부족을 한 번씩 비교했다. |
| B · `pilot` | `guide --initial-icon` | [열쇠 아이콘이 보이지 않았다](../../../static/img/rendering/roost/pilot-missing.png). 사용은 가능했다. 기본 창 1회, 폼 2회. |
| C · `guide` | `guide` | 전용 아이콘을 등록하고 [다시 실행](../../../static/img/rendering/roost/guide-key.png)했다. 기본 창 1회, 폼 8회. 사과와 빵을 각 방향으로 옮겼다. |
| D · `repeat` | `lab` | 기본 창 1회, 열쇠 폼 2회. 꺼내기와 넣기 모두 69틱 뒤에 선택했다. |

- `--initial-icon`은 최초 두 팩을 재구성할 때만 출력 폴더 **뒤에** 붙인다. 예전 `tripwire_hook` 참조와 전용 아이콘 버전의 동작 스크립트는 같다. 각 팩을 따로 만들고 같은 월드에 중복 설치하지 않는다.
- C의 세 번째 폼은 아래쪽 버튼 좌표를 보냈지만 다음 요청에 [두 물건 모두 넣기](../../../static/img/rendering/roost/guide-repeat-bag.png)가 표시됐다. 이때는 사과가 꺼내진 것으로 판독했다. 동작을 좌표로 추정하지 않고 다음 폼의 항목과 단축바를 대조했다. [사과 넣기를 가리킨 상태](../../../static/img/rendering/roost/guide-select.png)에서 다시 눌러 [두 묶음이 모두 탑승물에 있음](../../../static/img/rendering/roost/guide-both.png)을 확인했다. 빵을 다시 꺼내고 [마지막 목록](../../../static/img/rendering/roost/guide-restored.png)에는 탑승물의 사과 7개와 플레이어의 빵 3개가 남았다. `ModalFormResponse`의 디코더 출력만으로 선택 인덱스를 읽지 않았다.
- `roost-content.txt`는 두 실행에서 빈 줄을 뺀 61행과 21행을 순서대로 담았다. `AW roost` 58행은 `console.warn`으로 남긴 계측이다. 월드마다 틱 기준이 달라 `trial`을 함께 본다. `apples`는 [탑승물, 플레이어]다. A와 D에서만 계측했다.
- `roost.json`의 `packets`는 해당 월드의 첫 창부터 마지막 응답까지 로컬 캡처에서 `out` 방향의 `ContainerOpen`, `ContainerClose`, `ModalFormRequest`, `ModalFormResponse`만 골라 필요한 값만 남겼다. `packet`은 캡처 번호, `ms`는 캡처 상대 시간이다. A·B와 C·D는 각각 한 실행이므로 서로 다른 실행 간 번호와 시간을 비교하지 않는다. `window`는 기본 창의 `WindowID` 또는 폼의 `FormID`다. 같은 번호의 두 유형을 구별한다. 매번 같은 창 번호의 닫힘이 두 번 관측돼 첫 행으로 차이를 계산했다. `buttons`는 `FormData`를 디코딩한 [방향, 물건, 수량, 출발 칸] 목록이다.
- [PNG 원본](../../../static/img/rendering/roost/)은 확대·축소하지 않은 1700×740 캡처 16장이다. 왼쪽 X=115, 위쪽 Y는 폼 92, 단축바 294, 기본 창 143, 탑 138이다. 대조군의 생존·크리에이티브 상자 두 장은 따로 찍었으나 픽셀이 같아 해시도 같다. 모드는 로그로 판정했다. [measure.mjs](measure.mjs)는 해시와 아이콘 영역의 RGB 평균을 다시 계산한다.
- 움직이는 탑승물, 물리 패드, 터치, 원격 서버, 동시 접근은 검증하지 않았다. 폼은 생존 모드에서만 사용했다.
