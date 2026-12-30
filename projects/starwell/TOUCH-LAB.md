# Touch Lab · 모바일 상호작용 버튼

## 확인할 질문

화면 아래의 **열기**와 **내리기**가 같은 이미지를 쓰는가? 단축바에서 꾸러미를 들었을 때와 블록을 볼 때도 같은가? 배경 이미지를 투명하게 바꾸거나 기본 패드를 숨기면 원래 위치와 다른 위치에서도 눌리는가?

Windows Bedrock 1.26.71.1 설치본에서 큰 가로 버튼과 정사각형 조작 버튼이 서로 다른 경로에 등록된다. [바닐라 HUD](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/hud_screen.json)의 `#interact_visible`은 아이템 이름이 버튼과 겹치지 않게 높이 18의 여백을 표시하는 데 쓰인다. 이 여백의 위치와 크기는 버튼의 터치 영역을 나타내지 않는다. [아이템 interact_button](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/itemreference/examples/itemcomponents/minecraft_interact_button?view=minecraft-bedrock-stable)과 [엔티티 interact_text](https://learn.microsoft.com/en-us/minecraft/creator/documents/designinggameplayforvariousdevices?view=minecraft-bedrock-experimental)는 표시 문구를 바꿀 때 확인할 항목이다.

## 시험 월드

`TouchLab-A.mcworld`와 `TouchLab-B.mcworld`를 각각 가져온다. 실험 토글 없이 단독 로컬 월드로 열고 다른 UI 팩은 끈다. 두 월드는 생성된 평지에서만 쓴다. 입장할 때 단축바 아홉 칸을 시험 물품으로 바꾸고 옆에 상자 하나를 놓는다. 본편과 저장을 공유하지 않는다.

- A에서 `textures/gui/controls/large_button`은 흰 테두리의 청록색, 눌림은 주황색이다. B에서는 이 두 이미지의 모든 픽셀을 투명하게 했다. 둘 다 70×22다. 글자와 버튼 판정은 그대로 두어 배경 변화와 구분한다.
- 두 월드 모두 `textures/ui/interact`는 보라색, 눌림은 연두색이다. 이쪽은 22×22다.
- 왼쪽 위의 노란 **I   INTERACT**는 `#interact_visible`만 읽는다. 단축바 전환 메시지에 잠시 가릴 수 있다. 표시가 없다는 것만으로 상호작용이 없다고 판정하지 않는다.
- 1인칭, 터치 설정, 조작 방식, UI 프로필, 버전과 화면 비율을 먼저 기록한다. 각 칸을 선택하면 시점이 재배치된다. 이전 시험을 반복할 때는 9번을 거쳐 돌아온다. 패드를 숨기는 시험은 10초 후 자동 복원된다. 상자를 열었다면 먼저 닫는다.

| 단축바 | 조건 | 확인할 것 |
|---|---|---|
| 1 | 투명 상자 엔티티 | 화면 아래 버튼과 행성 게임에서 쓰는 상자 열기. 실제 열리면 채팅에 LAB 1 OPEN |
| 2 | 상자 블록 | 1과 같은 배경·문구인지, 블록 직접 탭으로 열리는지 |
| 3 | 사과가 든 꾸러미 | 허공을 보고 손에 들었을 때와 비운 뒤의 표시. 손에 든 물건 동작으로 구분 |
| 4 | 보트 | 타기 전후 색, 문구와 내리기. 내린 다음 다른 칸 선택 |
| 5 | 1 + ToolTips 숨김 | 글자만 사라지는지, 배경도 사라지는지 |
| 6 | 1 + TouchControls 숨김 | 이동 패드와 큰 버튼 각각의 표시 여부, 탭으로 열리는지 |
| 7 | 2.1.1 타이틀의 네 가지 HUD 숨김 및 시점·이동 잠금 | 원래 버튼, 화면 중앙, 모서리를 각각 눌러 열리는지 |
| 8 | 1 + 시점·이동 잠금만 | 7과 비교해 입력 권한이 버튼에 미치는 영향 구분 |
| 9 | 초기화 | 테스트 엔티티와 잠금 해제. 같은 칸 시험 재시작용 |

7번은 단축바도 사라진다. 10초 후 복원되며 채팅에 **LAB RESET**이 나온다. 한 번 열린 뒤에는 9번을 거쳐 다음 조건을 시작한다. 3번에서 꾸러미가 비었다면 다시 입장해 채운다.

## 표시 문구 추적

같은 한국어 번역도 서로 다른 키에서 올 수 있다. 진단 월드는 아래 키에 짧은 표식을 넣었다. 변경되지 않는 언어와 키도 결과로 남긴다. 키 이름은 `lab.mjs`의 markers에 있다.

| 표시 | 키 |
|---|---|
| A1 / H1 | `action.interact.opencontainer` / `hudScreen.tooltip.open` |
| A2 / H2 | `action.interact.use` / `hudScreen.tooltip.use` |
| B1 / B2 | `item.bundle.empty` / `item.bundle.full` |
| H3 / H4 / A3 | `hudScreen.tooltip.empty` / `hudScreen.tooltip.dropItem` / `action.interact.drop_item` |
| R1 / R2 | `action.interact.ride.boat` / `action.interact.ride.boat.touch` |
| R3 / R4 | `action.interact.mount` / `action.interact.mount.touch` |
| X1 / X2 | `action.interact.exit.boat` / `hudScreen.tooltip.dismount` |

A와 B에서 같은 언어와 터치 설정을 쓴다. 배경이 사라지고 글자만 남아도 버튼이 비활성화됐다고 볼 수 없다. 같은 위치를 탭해 보고, 버튼 밖의 상자 탭과 구분해 기록한다. 텍스처 크기가 실제 터치 판정까지 바꾼다는 근거는 아직 없다.

| 기기·빌드·조작 | A/B | 칸 | 배경 / 눌림 색 | 글자 | I 표시 | 누른 위치 | 열림 / 공격 / 무반응 |
|---|---|---|---|---|---|---|---|
| 미측정 | | | | | | | |

Windows 1.26.71.1에서 A의 1번과 7번, B의 8번을 우클릭해 LAB 상자와 OPEN 메시지를 확인했다. A에서 2~4번을 선택해 상자 블록, 꾸러미, 보트가 준비되는 것을 확인했다. 7번에서는 HUD 요소 네 가지가 숨김으로 바뀌고 약 10초 후 자동으로 복원됐다. Windows에서 진단 화면이 열리는 것과 모바일에서 버튼이 그려지고 눌리는 것은 별도 시험이다. Android 및 iOS 실측 결과는 아직 없다.
