# 실측 결과 (임시 파일, PR 전에 삭제)

## 공통 조건

- 2027-01-02, Windows 정식판 1.26.71.1, 새로 만든 일회용 평지 월드(싱글플레이, Beta APIs 실험 켬, 로컬 서버)
- 창 1920x1034, GUI 480x259(1 GUI px = 4 화면 px), 기본 GUI 배율, 데스크톱 UI, Fancy 그래픽, 한국어
- 입력은 게임 창에 넣은 가상 마우스와 키보드다. 터치와 실제 게임패드는 쓰지 않았다.
- 로그는 `틱|내용` 꼴이다. 1틱은 50ms다.
- "관찰"은 로그나 화면에서 본 것이고 "추론"은 거기서 이끌어 낸 것이다.

## 시험 팩에서 고친 곳

| 파일 | 증상 | 고친 내용 |
| --- | --- | --- |
| `virtual_container_screen.json` `root_panel` | `(not (('%.5s' * (';' + #ct)) = ';VCL:'))`가 반대로 동작했다. `VCL:` 제목에서 바닐라 창이 남고 `Plain` 제목에서 창이 사라졌다. | 비교를 `#is_canvas`에 담고 `(not #is_canvas)`를 `#visible`에 넣었다. |
| `virtual_container_lab.json` `mover` | `((#p - ('%.6s' * #p)) * 1)`이 y를 내지 못해 7번 칸 네모가 y=30이 아니라 y=0에 있었다. | `(#p - ('%.6s' * #p) - 0)` |
| `virtual_container_lab.json` `count` | `('' + #n)`이 빈 글이었다. | `('x' + #n)` |
| `virtual_container_lab.json` `nested`, `flat` | `%.2s`가 2바이트인 `§`를 글자 사이에서 잘라 뒤쪽 글이 보이지 않았다. 8번 칸 글과 겹치기도 했다. | `§`를 뺀 `#q`에서 자르고 6번 칸을 읽게 했다. |
| `texts/*.lang` | `item.bread.tooltip`은 툴팁에 나오지 않았다(A10). | `tile.bread.tooltip` |
| `main.js` | 폼이 열린 상태, 피해 원인, 드롭 제거, 바닐라 툴팁 시험이 없었다. | `busyform`, `hurtcause`, `dropremove`, `tooltipplain` 추가 |

앞의 두 증상은 위키 EXP-29에 적힌 "값 바로 뒤에 이어진 `)`는 첫째, 셋째만 묶음을 닫는다"와 맞는다(추론).

## A1. 바닐라 화면의 클릭과 닫기 (`plain`, 27칸)

동작마다 2회. 왼클릭은 5회 재었고 4회가 같았다. 다른 1회는 아래에 적었다.

| 동작 | 관찰한 순서 |
| --- | --- |
| 왼클릭으로 집고 10번 칸에 놓기 | `change slot=0 사과16 -> -`(커서 16), 놓을 때 `change slot=10 - -> 사과16`(커서 빔). `inventory` 이벤트는 없다. |
| 0번 칸 우클릭, 10번 칸 우클릭 | `16 -> 8`(커서 8), 이어 `slot=10 - -> 1`(커서 7) |
| Shift+클릭 | 같은 틱에 `inventory slot=0 - -> 16`이 먼저, `change slot=0 16 -> -`가 나중 |
| Q | 같은 틱에 `item entity 1`이 먼저, `change 16 -> 15`가 나중 |
| Ctrl+Q | 같은 틱에 `item entity 16`, `change 16 -> -` |
| 집은 뒤 10, 11, 12번 칸으로 드래그 | 칸이 늘 때마다 다시 나눈다. 중간 상태가 모두 `change`로 나온다(아래 로그). |
| 더블클릭(70ms 간격) | 첫 클릭에 커서로 집고, 3틱 뒤 `inventory slot=0 - -> 16`, 같은 틱에 `change slot=0 - -> 16`, `change slot=0 16 -> -` |
| 집은 채 Esc | `inventory slot=0 - -> 16`, 7틱 뒤 `close reason=PlayerClosed`. 아이템은 인벤토리로 갔고 `items`에는 없다(`filled=8`). |
| Esc | `close reason=PlayerClosed isArray=true length=27 filled=9 viewers=0` |

드래그 로그:

```text
5702|change slot=10 - -> apple*16"p0" now=apple*16"p0" cursor=-
5706|change slot=10 apple*16"p0" -> - now=apple*8"p0" cursor=-
5706|change slot=10 - -> apple*16"p0" now=apple*8"p0" cursor=-
5706|change slot=11 - -> apple*8"p0" now=apple*8"p0" cursor=-
5706|change slot=10 apple*16"p0" -> apple*8"p0" now=apple*8"p0" cursor=-
5708|change slot=12 - -> apple*3"p0" now=apple*5"p0" cursor=apple*1"p0"
5708|change slot=10 apple*8"p0" -> apple*5"p0" now=apple*5"p0" cursor=apple*1"p0"
5708|change slot=12 apple*3"p0" -> apple*5"p0" now=apple*5"p0" cursor=apple*1"p0"
5708|change slot=11 apple*8"p0" -> apple*6"p0" now=apple*5"p0" cursor=apple*1"p0"
5708|change slot=11 apple*6"p0" -> apple*5"p0" now=apple*5"p0" cursor=apple*1"p0"
```

- 관찰: `now`(이벤트 안에서 `container.getItem`)는 그 틱의 마지막 상태다. `event.itemStack`과 다를 수 있다.
- 관찰: 커서에 든 아이템이 Esc로 돌아올 때 컨테이너의 `change`는 나오지 않는다.
- 다른 1회: 왼클릭 뒤 `slot=0`에 16개가 되돌아가고 다시 5개를 집는 기록이 나왔다. 뒤의 3회에서 되풀이되지 않았다. 원인은 모른다.

## A2. `close()` 직후 다른 컨테이너 열기 (`swap`)

| 설정 | 횟수 | `PreviousScreenClosing`이 이어진 틱 |
| --- | --- | --- |
| 화면 애니메이션 켬(기본) | 5 | 10, 10, 10, 10, 10 |
| 화면 애니메이션 끔(`screen_animations` 0) | 3 | 4, 2, 2 |

```text
10362|while A is open: A ContainerScreenOpen, B ContainerScreenOpen
10362|close() returned 1 viewers=1
10372|open "B": PreviousScreenClosing x10, ok x1; viewers=1
10372|close reason=ServerClosed isArray=true length=9 filled=0 viewers=0
```

- 관찰: `close()` 직후 `getViewers()`는 아직 1이다. `close` 이벤트와 다음 `open`의 성공이 같은 틱이다.
- 추론: 서버는 클라이언트가 닫기를 마쳤다고 알릴 때까지 기다린다. 기본값의 10틱은 닫히는 애니메이션 길이다.

## A3. 다른 화면이 열린 상태에서 열기 (`busy`, `busyform`)

각 2회, 같은 결과. 대조군은 아무 화면도 없는 상태(`ok`, 계속 열림)다.

| 열려 있던 화면 | `open` 응답 | 그 뒤 |
| --- | --- | --- |
| 채팅 | `ok` | 1틱 뒤 `close reason=UserBusy`. 채팅은 그대로다. |
| 서버 폼 | `ok` | 1틱 뒤 `close reason=UserBusy`. 폼은 그대로다. |
| 자기 인벤토리 | `ContainerScreenOpen` | 61틱 동안 매 틱 거절. 열리지 않는다. |
| 일시정지 메뉴 | 못 잼 | 싱글플레이 로컬 월드는 메뉴를 열면 틱이 멈춰서 `open`까지 가지 않는다. 멀티플레이 서버가 필요하다. |

```text
11284|open "Busy": ok x1; viewers=1
11285|close reason=UserBusy isArray=true length=9 filled=0 viewers=0
```

## A4. 컨테이너와 폼을 잇기 (`form`)

5회 모두 같다.

```text
15905|form sent at +0 canceled=true reason=UserBusy selection=undefined
15914|close reason=ServerClosed isArray=true length=9 filled=0 viewers=0
15970|form sent at +2 canceled=false reason=undefined selection=0
15970|open "Form": ok x1; viewers=1
```

- 관찰: `close()`와 같은 틱에 보낸 폼만 `UserBusy`로 거절된다. 2틱 뒤에 보낸 폼은 받아들여졌다. 거절 응답을 기다린 뒤 다시 보내므로 +1틱은 재지 않았다.
- 관찰: 받아들여진 폼은 컨테이너의 `close` 이벤트(+9틱)보다 먼저 보낸 것이다.
- 관찰: 폼 버튼 응답을 받은 틱에 `open`하면 바로 `ok`이고 화면이 열린다(5/5).

## A5. 순간이동, 피해, 차원 이동, 사망, 잠금

| 시험 | 횟수 | 결과 |
| --- | --- | --- |
| 1, 8, 20, 200블록 순간이동 | 2 | 모두 열린 채 남음(`viewers=1`) |
| `applyDamage(1)`(원인 없음), 서바이벌 | 5 | 체력은 20에서 19로 줄지만 닫히지 않음 |
| `applyDamage(1, { cause: "entityAttack" })` | 2 | 10틱 뒤 `close reason=PlayerClosed` |
| `/damage @s 2 entity_attack` | 2 | `PlayerClosed` |
| `/damage @s 1`, `/damage @s 1 none` | 각 1 | 닫히지 않음 |
| 크리에이티브 `applyDamage(1)` | 1 | `false`를 돌려주고 닫히지 않음 |
| 대조군: 바닐라 상자에서 `/damage @s 1 entity_attack` | 2 | 상자도 닫힘 |
| 네더로 순간이동 | 2 | `close reason=ServerClosed`, 순간이동에서 66틱과 50틱 뒤 |
| `kill()` 서바이벌 | 2 | 10틱 뒤 `close reason=PlayerDied` |
| `kill()` 크리에이티브 | 2 | 죽지 않고 열린 채 남음 |

피해로 닫힐 때 이유가 `PlayerClosed`라서 플레이어가 Esc로 닫은 것과 이벤트만으로 구분되지 않는다.

잠금(`lockMode`). 원인 확인을 위해 잠기지 않은 종이를 대조군으로 두었다.

| 동작 | `slot` | `inventory` | `none`(대조군) |
| --- | --- | --- | --- |
| 왼클릭으로 집기 | 됨 | 됨 | 됨 |
| 집은 뒤 컨테이너의 다른 칸에 놓기 | 안 됨 | 안 됨 | 됨 |
| 집은 뒤 원래 칸에 되돌리기 | 안 됨 | 안 됨 | 재지 않음 |
| 집은 뒤 플레이어 인벤토리에 놓기 | 됨(1/1) | 됨(2/3) | 재지 않음 |
| 제자리에서 Shift+클릭 | 인벤토리로 감 | 인벤토리로 감 | 됨 |
| 제자리에서 Q | 안 됨 | 안 됨 | 재지 않음 |
| 집은 뒤 Esc | 인벤토리로 감 | 인벤토리로 감 | 재지 않음 |

- 관찰: 잠금은 컨테이너에서 꺼내는 것을 막지 않는다. 한 번 꺼내면 컨테이너로 되돌릴 수 없다.
- `inventory`를 인벤토리에 놓기는 3회 중 1회(클릭 간격 500ms)에 기록이 없었고, 간격 700ms인 2회는 되었다. 원인은 모른다.

## A6. 그려진 글과 네모 (`canvas`)

화면: `shots/a6-canvas.png`. 같은 화면을 다시 열어 6회 이상 보았고 같았다.

- `grid 0px` 줄 6개, `grid 1px` 줄 6개. 둘 다 예상과 같다. 0px 줄은 간격 12 GUI px, 1px 줄은 칸 너비 1px이 더해져 13 GUI px다.
- 6번 칸(종이, 이름 `FIRST`)의 `#hover_text`: `§o§fFIRST§r§r§r`. 라벨은 `§`를 빼고 그리므로 `ofFIRSTrrr`로 보인다.
- 8번 칸(다이아몬드 검, 이름 `N`, lore `L1`, `L2\nL3`, `x` 60개):

```text
§o§fN§r
§9+7 공격 피해§r
§5§oL1
§5§oL2
L3
§5§oxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx§r§r
```

- 관찰: lore 한 줄마다 `§5§o`가 앞에 붙는다. lore 안의 `\n`으로 생긴 줄에는 붙지 않는다. `x` 60개는 줄바꿈 없이 한 줄이다.
- 관찰: 검은 이름과 lore 사이에 공격 피해 줄이 들어간다. lore 줄 번호를 세는 식은 아이템 종류에 따라 어긋난다.
- `nested`와 `flat`은 같지 않다. `flat`은 `flat of-ofFI+ofFIRSTrrr!`이고 `nested`는 빈 글이다.

`nested`가 빈 이유를 좁힌 변형(각 1회, 같은 화면):

| 식 | 결과 |
| --- | --- |
| `('v1 ' + (#q + '!'))` | `v1 ofFIRSTrrr!` |
| `('v2 ' + ('a' + (#q + '!')))` | `v2 aofFIRSTrrr!` |
| `('v3 ' + (('%.2s' * #q) + '!'))` | `v3 of!` |
| `('v4 ' + (('%.2s' * #q) + ('-' + #q)))` | `v4 of0` |
| `('v6 ' + (#q + ('-' + #q) + '!') + '')` | `v6 ofFIRSTrrr0!` |
| `('v7 ' + ... ('-' + (... ('+' + (#q + '!') ) ) ) ) )` | 빈 글 |
| `('v8 ' + #q + '!')` | `v8 ofFIRSTrrr!` |
| 앞 글자가 `1 `처럼 숫자인 같은 식 7개 | 모두 빈 글 |

- 추론: 괄호가 깊어서가 아니라 `('-' + #q)`의 중간 결과가 `-`로 시작해서 깨진다. 위키 EXP-30(연산 결과는 다시 해석된다)과 맞는다. 글자를 이어 붙일 때는 왼쪽부터 평평하게 잇는 편이 안전하다.

## A7. 칸을 바꾼 뒤의 글 (`clear6`, `set6a`, `hide6`, `reopen`)

`canvas`에서 `reopen`까지 한 묶음, `canvas`에서 바로 `reopen` 한 묶음.

| 단계 | now | aux | kept |
| --- | --- | --- | --- |
| `canvas` | `FIRST` | 25493504 | `FIRST` |
| `clear6` | 빈 글 | -1 | `FIRST` |
| `set6a` | `SECOND` | 25493504 | `SECOND` |
| `hide6` | `vh` | 25493504 | `vh` |
| `clear6` | 빈 글 | -1 | `vh` |
| `set6a` | `SECOND` | 25493504 | `SECOND` |
| `reopen`(빈 컨테이너) | 빈 글 | -1 | 빈 글 |
| 다시 `canvas`, 바로 `reopen` | 빈 글 | -1 | 빈 글 |

(표의 글은 앞뒤 서식 코드를 뺀 것)

- 관찰: 빈 칸의 `#hover_text`는 빈 문자열, `#item_id_aux`는 -1이다. 다른 컨테이너를 열면 앞 글은 남지 않는다.
- 관찰: `visibility_changed`로 붙잡는 `kept`는 화면이 열려 있는 동안만 이전 글을 지킨다.

## A8. 매 틱 갱신

- `move`: 창 캡처를 약 33ms마다 8초 동안 떠서 네모의 왼쪽 가장자리를 쟀다. 위치가 158번 바뀌었고 모두 4 화면 px(1 GUI px)씩이었다. 간격의 중앙값은 48.5ms다(19~146ms, 캡처 간격 때문에 흩어진다). 중간 위치는 없었다. 틱마다 끊어져 움직이고 보간은 없다.
- 더 매끄럽게 하려면 JSON UI 애니메이션이 필요하다(추론, 재지 않음).
- `flood`(54칸을 매 틱 다시 씀): 스크립트 시간 평균 3.91ms, 2.91ms(2회), 최악 5ms. 화면은 `shots/a8-flood.png`.

PresentMon 2.6.0의 `MsBetweenPresents`:

| 조건 | 중앙값 ms(1회, 2회) | p95 ms(1회, 2회) |
| --- | --- | --- |
| VSync 켬, 가만히 | 16.68, 16.66 | 18.08, 17.89 |
| VSync 켬, `move` | 16.67, 16.67 | 24.94, 17.44 |
| VSync 켬, `flood` | 16.66, 16.66 | 25.78, 17.31 |
| VSync 끔, 가만히 | 7.28, 7.34 | 13.44, 13.42 |
| VSync 끔, `move` | 8.13, 7.82 | 13.37, 13.32 |
| VSync 끔, `flood` | 7.66, 6.90 | 13.34, 13.14 |

- 관찰: VSync를 꺼도 5초에 591~597프레임으로 거의 같다. 이 PC에서는 세 조건의 차이가 반복 사이의 차이보다 작다. 느린 기기의 비용은 이 결과로 알 수 없다.

## A9. 버튼 매핑 (`canvas` 아래 줄)

왼클릭, 버튼마다 2회, 같은 결과. 돌 8개가 든 칸이다.

| 버튼 | 매핑 | 로그 |
| --- | --- | --- |
| take | `button.container_take_all_place_all` | `change 8 -> -`, 커서 8 |
| auto | `button.container_auto_place` | `inventory slot=0 - -> 8`, 같은 틱에 `change 8 -> -` |
| dropA | `button.drop_all` | `item entity 8`, `change 8 -> -` |
| drop1 | `button.drop_one` | `item entity 1`, `change 8 -> 7` |
| empty | 없음 | 로그 없음 |
| noop | `button.vcl_noop` | 로그 없음 |
| o.emp | 바닐라 칸 위의 빈 매핑 버튼 | 로그 없음. 아래 칸이 눌리지 않음 |
| o.noop | 바닐라 칸 위의 noop 버튼 | 로그 없음. 아래 칸이 눌리지 않음 |

- 인벤토리 36칸을 흙 64개씩 채우고(로그로 36칸 확인) auto를 누르면 로그가 없다(4회). 스크립트는 이 클릭을 알 수 없다.
- 드롭한 아이템을 `entitySpawn`에서 바로 `remove()`: 클라이언트는 `AddItemActor`를 받고 44~52ms 뒤 `RemoveActor`를 받는다(2회). 옆에서 찍는 카메라로 Q 드롭을 약 33ms마다 캡처했더니 대조군은 5회 모두 아이템이 보였고, 지운 쪽은 5회 모두 보이지 않았다. 손 바로 앞은 팔에 가려 검사 영역에서 뺐고, 캡처 사이의 한두 프레임은 놓쳤을 수 있다.

## A10. 툴팁 (`tooltipplain`, `tooltip`)

- lore 40줄은 잘리지 않고 모두 그려진다. 툴팁이 화면보다 길면 아래 끝이 화면 아래에 맞춰지고 위쪽이 화면 밖으로 나간다. GUI 높이 259에서 이름과 앞쪽 줄이 가려지고 `line 16`부터 `line 40`까지 온전히 보였다(`shots/a10-lore-40-lines.png`).
- 한국어 표시, 같은 팩의 `item.bread.name`이 이름을 바꾸는 것을 lang 로딩의 대조군으로 썼다.

| lang 키 | 결과 |
| --- | --- |
| `item.bread.tooltip`, `item.minecraft:bread.tooltip`, `item.apple.tooltip` | 나오지 않음 |
| `tile.bread.tooltip`, `tile.apple.tooltip` | 이름 아래 회색 줄로 나옴 |
| `tile.furnace.tooltip`(바닐라에 있는 키) | 바꾼 글이 나옴 |

- `tile.bread.tooltip=--big`이면 6번 칸 `#hover_text`는 `§o§fBREAD§r\n§7--big§r§r`이다. 글을 읽는 식에는 이 줄도 들어온다.
- 이 표는 바닐라 아이템만 재었다. 네임스페이스가 있는 커스텀 아이템은 재지 않았다.

## A11. 처음 열 때의 화면

마우스를 움직이지 않고 3회 열면서 약 33ms마다 캡처했다. 시간은 명령을 보낸 때부터다.

| 회 | 네모 6개가 모두 보임 | 글이 나타나기 시작 | 완전히 불투명 |
| --- | --- | --- | --- |
| 1 | 294ms | 500ms | 547ms |
| 2 | 335ms | 435ms | 501ms |
| 3 | 278ms | 411ms | 479ms |

- 관찰: 마우스를 움직이지 않아도 글과 네모가 여는 애니메이션 안에서 나타난다. 글 판정은 밝기 기준이라 애니메이션 앞부분의 흐린 글은 세지 않았다.
- 관찰: 완전히 불투명해진 첫 캡처에 네모, now, aux, kept, 수량이 모두 있었다.

## 추가: 글자 한도 (`limits`)

| 항목 | 되는 값 | 거절되는 값 |
| --- | --- | --- |
| `nameTag` | 255바이트(한글 85자) | 256바이트, 한글 86자(`length (258) is longer than maximum length (255)`) |
| lore 줄 수 | 100 | 101(`ArgumentOutOfBoundsError`) |
| lore 한 줄 길이 | 1000 | 1001 |
| lore 100줄 x 1000자 | 됨(`getLore` 합 100000) | |
| 컨테이너 제목 | 256 | 257(`PropertyOutOfBoundsError`) |

`setLore(["a", "b\nc"])`를 `setItem`하고 `getItem`하면 `["a","b\nc"]` 그대로다.

# B. JSON UI 도구 주장

## 공통 조건

- A와 같은 날, 같은 클라이언트와 창 크기다. 월드는 새로 만든 `UTC-1`, 팩은 `addons/ui-tool-claims-lab`이다.
- 폼은 `/scriptevent utc:form <이름>`, 타이틀은 `/scriptevent utc:title <글>`로 연다. 폼 이름은 아래 제목의 괄호 안에 적었다.
- 게임패드는 게임에 넣은 가상 게임패드다. 실제 게임패드와 터치는 쓰지 않았다.
- 좌표는 따로 적지 않으면 화면 px이고 4px이 1 GUI px이다.

## B1. 타이틀로 정하는 애니메이션 길이 (`T:02`, `T:05`, `T:10`)

`hud_title_text_factory`로 만든 막대 네 개의 `size`가 0에서 200으로 늘어난다. 화면을 약 50~80ms마다 캡처해 막대가 다 찬 때를 재었다.

| 타이틀 | `duration`이 변수 `$dur` | `duration`에 식을 바로 씀 | 숫자 2 | 숫자 10 |
| --- | --- | --- | --- | --- |
| `T:02` (3회) | 1.95, 1.98, 2.00초 | 1.95, 1.98, 2.00초 | 1.95, 1.98, 2.00초 | 9.90, 9.93, 9.93초 |
| `T:10` (1회) | 9.95초 | 9.95초 | 1.93초 | 9.95초 |
| `T:05` (1회) | 4.93초 | 4.93초 | 2.00초 | 9.90초 |

- 관찰: 길이가 타이틀마다 바뀐다. 식은 `(($title_text - 'T:') * 1)`이다.
- 변수는 타이틀 컨트롤에 두어도 되고, 애니메이션 정의의 `duration`에 식을 바로 써도 된다.

## B2. 타이틀로 엔티티 그리기 (`B2`)

`shots/b2-horse-by-title.png`. 부제목에 `entity.id`(예: `-4294967294`)를 보냈다. 말 3마리, 소 1마리로 재었다.

| `live_horse_renderer`에 준 것 | 결과 |
| --- | --- |
| `property_bag`의 `"#entity_id": "$subtitle_text"` | 그려짐 |
| `#hud_subtitle_text_string`을 `#entity_id`로 바꾼 전역 바인딩 | 그려짐 |
| 아무것도 안 줌(대조군) | 안 그려짐 |
| 두 방법 모두, 없는 ID `12345` | 안 그려짐 |

- 소도 그려졌다. 말 전용이 아니다.
- 시선은 마우스 위치를 따라간다. 마우스를 왼쪽 아래(60,980)로 옮기면 왼쪽 아래를, 오른쪽 위(1800,100)로 옮기면 오른쪽 위를 봤다. 카메라를 네 방향으로 돌려도 시선은 그대로였다.
- 서버 폼이나 채팅 창을 열면 HUD가 숨어서 그림도 사라졌다.

## B3. nineslice 우선순위 (`B3`)

`shots/b3-nineslice.png`. 32x32 그림(빨강 테두리 2, 초록 6, 파랑 16)을 64x64로 늘렸다. 단위는 GUI px이고 가로 한 줄을 재었다. 경계의 앞뒤 0.25는 좌표 반올림이다.

| 조건 | 빨강 | 초록 | 파랑 |
| --- | --- | --- | --- |
| 옆 `.json` 2 + UI JSON 8 | 2 | 6 | 48 |
| 옆 `.json` 2만 | 2 | 12.75 | 34.5 |
| UI JSON 8만 | 2 | 6 | 48 |
| 둘 다 없음 | 4 | 12 | 32 |

- 관찰: 둘을 함께 주면 UI JSON 값과 같다. UI JSON이 이긴다.

## B4. 바인딩 없는 슬라이더 (`B4`)

`shots/b4-slider-clip.png`. 초록이 `progress_control`로 지정한 그림, 주황이 `clip_ratio` 0.25를 적은 고정 대조군이다. 폭 480px 슬라이더를 25%, 75% 자리에서 눌렀다.

| `clip_direction` | 25%를 눌렀을 때 | 75%를 눌렀을 때 |
| --- | --- | --- |
| `left` | 왼쪽부터 0~121 | 0~353(손잡이에 가려진 끝은 361) |
| `right` | 오른쪽부터 359~480 | 123~480 |
| `up` | 위쪽 약 1/4 | 위쪽 약 3/4 |
| `down` | 아래쪽 약 1/4 | 아래쪽 약 3/4 |
| `center` | 가운데에서 좌우로 | 가운데에서 좌우로, 64~418 |

- 관찰: 바인딩이 하나도 없어도 누르면 그림이 잘린다. 75%에서 초록과 `clip_ratio` 0.25인 주황의 폭이 같다.
- 추론: 엔진이 `clip_ratio`에 `1 - 값`을 직접 쓴다.
- `property_bag`의 `#slider_value` 0.5는 처음 그림에 반영되지 않았다. 손잡이는 0에 있고 막대는 비었다.
- `slider_steps` 5는 네 구간이다. 10%, 40%, 60%, 90%를 누르면 손잡이가 0%, 50%, 50%, 100%로 갔다. `slider_steps` 1은 누른 자리에 그대로 섰다.
- 상태 컨트롤의 기본과 hover에 같은 이름을 주면 그 컨트롤이 숨었다. 이름을 따로 준다.

## B5. `#text_edit_selected` (`B5`)

`source_control_name`을 바꿔 가며 참/거짓 라벨 두 개의 `#visible`에 걸었다.

| 읽는 대상 | 처음 | 마우스만 올림 | 클릭 | 글 입력 | 바깥 클릭 | 다시 클릭 뒤 Enter | 다시 클릭 뒤 Esc |
| --- | --- | --- | --- | --- | --- | --- | --- |
| edit_box의 글 라벨(`text_control`), 2회 | 값 없음 | 값 없음 | 참 | 참 | 거짓 | 거짓 | 거짓 |
| edit_box 자체, 5회 | 값 없음 | 값 없음 | 값 없음 | 값 없음 | 값 없음 | 값 없음 | 값 없음 |
| edit_box 자체 + `property_bag`에 거짓, 3회 | 거짓 | 거짓 | 거짓 | 거짓 | 거짓 | 거짓 | 거짓 |

- "값 없음"은 바인딩이 적용되지 않아 두 라벨이 모두 보인 상태다. 처음에는 값이 없으므로 기본 표시를 따로 정해야 한다.
- 읽을 이름은 `edit_box`가 아니라 `$text_edit_text_control`로 정한 라벨 이름(바닐라 기본 `display_text`)이다.
- 선택된 상태의 Esc는 선택만 풀고 폼은 남았다.
- 코드(1.26.71.1, `0x5e50690`과 `0x5e509d0`): 선택할 때 1, 풀 때 0을 `#text_edit_selected`로 쓴다. 쓰는 곳은 입력 컴포넌트가 +0xa8에 든 다른 컨트롤의 property bag이다. 그 컨트롤이 글 라벨이라는 것은 위 실측으로 확인했다.

## B6. 포커스 (`B6-...`)

방향키와 가상 게임패드 십자키로 재었다. 두 입력의 결과는 모두 같았다. 왼쪽 위 L, 오른쪽 위 R, 왼쪽 아래 B, 오른쪽 아래 C에 세로 버튼 3개짜리 `focus_container`를 두고 L에만 모드를 주었다. 입력마다 1회 이상.

| L의 `focus_navigation_mode_right`, `_down` | L1에서 오른쪽 | L1에서 아래 네 번 |
| --- | --- | --- |
| 없음 | R1 | L2, L3, B1, B2 |
| `none` | R1 | L2, L3, B1, B2 |
| `stop` | L1 | L2, L3, L3, L3 |
| `contained` | L1 | L2, L3, L3, L3 |
| `custom`, 상대 컨테이너만 | C1 | L2, L3, C1, C2 |
| `custom`, 상대 컨테이너와 `focus_id_inside` | K2 | L2, L3, K3, (컨테이너를 나감) |

- 이 배치에서 `stop`과 `contained`는 같게 움직였다. 둘의 차이는 못 잼: 차이가 나는 배치를 찾지 못했다.
- 위 모드를 주지 않은 L1에서 위로 가면 B3으로 돌았다.
- `focus_id_inside`는 `focus_identifier`가 아니라 컨트롤 이름이다. `focus_identifier` 값(`K2`)을 넣으면 `none`처럼 R1로 갔고, 컨트롤 이름(`b_K2`)을 넣으면 K2로 갔다(`shots/b6-custom-focus.png`). 로그는 없다.
- 숨은 패널에 같은 이름의 컨테이너가 있을 때 `none`처럼 움직인 적이 있다. 그때는 `focus_id_inside`도 틀려 있었으므로 이름 중복의 영향은 못 잼.

| 시험 | 관찰 |
| --- | --- |
| `use_last_focus` 참 | L3에서 R로 갔다가 R1에서 왼쪽으로 오면 L3 |
| `use_last_focus` 거짓 | 같은 동작에서 L1(같은 높이) |
| `focus_wrap_enabled` 참 | 3번에서 아래로 가면 1번, 1번에서 위로 가면 3번 |
| `focus_wrap_enabled` 거짓 | 양 끝에서 멈춤 |
| `default_focus_precedence` 모두 0 | 처음 포커스는 첫 버튼 |
| 1, 3, 2 | 처음 포커스는 3인 두 번째 버튼 |
| -3, -1, -2와 모두 -1 | 처음 포커스가 없고 방향키, 십자키도 듣지 않음 |

스크롤 뷰(보이는 높이 100, 버튼 간격 22 GUI px, 12개): 화면 밖 버튼으로 가면 스크롤이 따라온다. 내려갈 때 포커스 버튼의 아래쪽, 올라갈 때 위쪽에 20 GUI px이 남는다. 맨 끝 버튼에서는 내용 끝에 맞춘다. 여백 20이 버튼 크기와 관계있는지는 못 잼: 한 가지 크기만 썼다.

Tab은 모드가 없는 컨테이너 배치에서 L1, R1, C1, B1, R3 순으로 갔다(1회).

## B7. 툴팁 뒤집힘 (`B7`)

높이 180인 `tooltip_area` 안에 높이 16인 `tooltip_trigger`를 놓고 높이 40인 팝업을 위아래에 두었다. 단위는 GUI px이고 y는 영역 가운데 기준이다.

| 트리거 y | 위 팝업에 필요한 위쪽 끝 | 나온 팝업 |
| --- | --- | --- |
| -80 | -128 | 아래 |
| -45 | -93(영역 위쪽 끝은 -90) | 아래 |
| -25, 0, 25, 45, 80 | -73 이상 | 위 |

- 관찰: 위가 기본이다. 위 팝업이 `tooltip_area`의 위쪽 밖으로 나가면 아래 팝업이 나온다. 화면에는 위쪽 자리가 남아 있었으므로 기준은 화면이 아니라 영역이다.
- 각 위치 1회. 위와 아래에 모두 자리가 없는 경우는 못 잼: 만들지 않았다.

## B8. 선택 휠 (`B8`, `B8-initial`)

`shots/b8-wheel.png`. 크기 160, `slice_count` 4, `inner_radius` 0.3, `outer_radius` 0.8이다. 각도는 위가 0이고 시계 방향이다.

- 처음과 아무 조각도 고르지 않은 때는 `state_controls`의 첫 컨트롤이다. 조각 n은 n+1번째 컨트롤이다.
- 0번 조각의 가운데가 위다. 30도마다 재면 시계 방향으로 0(위), 1(오른쪽), 2(아래), 3(왼쪽)이다. 경계는 44도와 46도 사이다.
- 반지름은 컨트롤 크기 절반에 대한 비율이다. 0.28에서는 고르지 않고 0.32부터 고른다. 0.78까지 고르고 0.82부터는 풀린다. 구멍이나 바깥으로 나가면 첫 컨트롤로 돌아간다.
- `initial_button_slice` 2를 주어도 처음 화면은 첫 컨트롤이었다(마우스 1회, 가상 게임패드 1회).
- 게임패드 스틱으로 고르기는 못 잼: 시험 휠에 `analog_button_name`을 주지 않아 스틱에 반응하지 않았다.

## B9. 사이클러 (`B9`)

`shots/b9-cyclers.png`(`]` 네 번, `[` 한 번). 글 3개 `label_cycler`, 글 4개 `label_cycler`, 그림 3개 `image_cycler`가 같은 버튼 이름 `button.cast_subpage_right`, `_left`를 쓴다.

- 세 사이클러가 누를 때마다 함께 한 칸씩 간다. `target_cycler_to_compare`는 쓰지 않았다.
- 끝에서 처음으로, 처음에서 끝으로 돈다. 개수가 다르면 따로 돈다. 네 번 누르면 3개짜리는 2, 4개짜리는 1이다.
- 폼은 닫히지 않았다.
- 버튼 이름은 직접 지은 `button.utc_next`도 된다.
- 누르는 버튼의 매핑에 `"scope": "global"`이 있어야 한다. 같은 버튼에 `"scope": "view"`를 주면 넘어가지 않았다(각 2번 누름).
- 키보드 `[`, `]`는 사이클러의 `button_mappings`에 바닐라 `common.common_cycler`처럼 `button.menu_tab_left`, `button.menu_tab_right`를 적었을 때 들었다.

## B10. 드롭다운 목록 위치 (`B10`)

`shots/b10-dropdown-area.png`. `dropdown_area`는 y 118~916, 목록 높이는 240px이다.

| 토글 위쪽 y | 목록 위쪽 y | 목록 아래쪽 y |
| --- | --- | --- |
| 141 | 142 | 382 |
| 481 | 481 | 721 |
| 661 | 661 | 901 |
| 821 | 677 | 917 |

- 관찰: 목록은 토글의 위쪽에 맞춰 토글을 덮는다. 영역 아래로 넘치면 넘치지 않는 만큼만 위로 올라가고, 토글 위로 뒤집히지는 않는다.
- 팩이 만든 드롭다운은 열린 뒤 바깥 클릭, 항목 클릭, Esc로 닫히지 않았고 Esc로 폼도 닫히지 않았다. 폼은 `uiManager.closeAllForms`로 닫았다. 바닐라 커스텀 폼의 드롭다운에서도 그런지는 못 잼: 바닐라 드롭다운은 시험하지 않았다.

## B11. Molang 식의 한도

`utc:molang` 엔티티의 뼈 위치 식을 바꿔 가며 월드에 다시 들어가 콘텐츠 로그를 읽었다. 값 16으로 뼈가 올라간 것도 화면으로 확인했다.

| 식 | 되는 가장 큰 수 | 안 되는 가장 작은 수 |
| --- | --- | --- |
| `(조건 ? a : (조건 ? b : ...))`, 층마다 괄호 | 126층 | 127층 |
| `조건 ? a : 조건 ? b : ...`, 괄호 없음 | 253층 | 254층 |
| `(조건 && 조건 && ...) ? 16 : 4` | 조건 252개 | 253개 |
| `q.life_time * 0 + ... + 16` | `q.life_time * 0` 254개 | 255개 |
| `0 + 0 + ... + 16` | 항 256개 | 257개 |

- 조건은 `q.life_time < -n` 꼴이다. 경계 값은 각 1회, 127층과 254층은 2회 재었다.
- 오류 문구: `Error: Expression could not be parsed due to stack depth overflow (too many sub-expressions)`
- 글자 수가 아니라 깊이에 걸린다. 약 1,000자인 `0 + 0 + ...`도 257항이면 거절된다.
- 한 식이 거절되면 그 파일의 애니메이션이 모두 없어진다. 같은 파일의 멀쩡한 `lit`도 `can't find animation lit`이 되었고 뼈가 하나도 움직이지 않았다. 팩에는 한도를 넘는 식을 `utc_molang_over_limit.json`에 따로 두었다.
- 추론: 파서의 깊이 한도가 약 256이고 괄호가 한 층을 더 쓴다.

## B12. 플레이어 평면의 `q.position(0)` (`B12`)

`shots/b12-position-plane.png`. `player.entity.json`에 몸통 앞 평면을 더하고 `uv_anim`의 `offset`을 `math.floor(math.mod(q.position(0), 16)) / 16`으로 정했다. 그림은 0~15를 적은 16칸 띠다. HUD의 `live_player_renderer`로 보았다.

| 내 x | 평면의 숫자 |
| --- | --- |
| 0.50 | 0 |
| 3.50 | 3 |
| 7.50 | 7 |
| 12.50 | 12 |
| 4.50(물속) | 4 |
| -1.50 | 숫자 없이 0번 칸 색 |

- 관찰: HUD에서도 로컬 플레이어의 월드 x가 나온다. 음수에서는 `math.mod`도 음수라 그림 밖을 읽는다(추론).
- 머티리얼이 `entity_alphatest`이면 띠 전체가 한 번에 그려졌다. `USE_UV_ANIM`이 있는 바닐라 `player_animated`로 바꾸자 한 칸만 그려졌다.
- 수영(`isSwimming` 참): 몸이 앞으로 누워 정수리와 얼굴이 정면을 보고 평면은 몸에 가려 보이지 않는다.
- 활공(`isGliding` 참): 몸이 누워 작게 보이고, 평면은 아래쪽에 얇은 색 띠로만 보인다. 숫자는 읽을 수 없다.
- 추론: 평면을 HUD 표시로 쓰려면 몸통 회전을 받지 않는 뼈에 두어야 한다. 그런 뼈로는 재지 않았다.
