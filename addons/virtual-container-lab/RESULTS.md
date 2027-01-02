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
