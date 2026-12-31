# Roost 고정 좌석의 기본 창과 화물 메뉴

[실측 절차](../../trials/addon-runtime/roost/README.md) · [창과 폼](../../trials/addon-runtime/results/roost.json) · [틱과 수량](../../trials/addon-runtime/results/roost-content.txt) · [선행 거리 실험](loft-box.md)

Windows 1.26.71.1 정식판 x86-64, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. 선행 PE 기록과 같은 해시를 재확인한 뒤 읽기 전용 이미지의 예외 디렉터리, RIP 상대 참조, 문자열 즉치값, 함수 표를 Capstone으로 대조했다. 아래 주소와 오프셋은 16진수다. 인게임 결과는 별도 로컬 월드에서 수집했다. 정적 판독만으로 개별 실행 시의 호출 순서를 확정하지 않았다.

## 같은 높이에서 다른 창이 열리는 이유

기본 창의 `ContainerOpen` 처리와 초기화 후보는 [Loft의 판독](loft-box.md#열림과-닫힘-구분)에 있다. `143A9FED0`은 `15046FB70`과 `15046FC10`의 +50에 있다. `143A9FED8`의 정수 1 분기는 `143A9FEF1`에서 5.7을, 3과 5 분기는 `143A9FEE7`에서 5.6을 읽고 `143A9FF63`으로 간다. 두 분기는 `143A9FF03`의 호출과 뒤의 6.7·12 선택을 거치지 않는다. 다른 분기의 12를 근거로 크리에이티브에서 12블록까지 열린다고 볼 수 없다. 거리값을 직접 닫힘 전송에 연결하는 호출부는 확인하지 못했다.

- 좌석 벡터 `[0,5.3,2.3]`의 길이는 5.778이다. 이전의 키보드 후보식 `|player.location + (0,1.62,0) − (floor(tower.location) + (0.5,0.5,0.5))|`으로는 6.444다. 원점을 3블록 올리고 좌석 Y와 모델 Y를 각각 3블록, 48모델 단위 낮춘 대조군은 3.796이다. 실측 발 Y=68.9와 머리 Y=70.42는 두 배치에서 같다. 후보식의 1.62는 관측한 머리 높이 1.52와 구별한다.
- 기본 창의 전송 기록은 창 번호별 최초 열림과 그 뒤 첫 닫힘을 짝지었다. 원래 좌석에서 생존 6회와 크리에이티브 2회 모두 477–527ms 후 닫혔다. 대조군의 생존 4,731ms·크리에이티브 12,899ms는 직접 Esc를 누른 시점이다. 모든 첫 닫힘에 `ServerSide=false`가 찍혔다. 사용자 입력과 자동 닫힘을 이 필드 하나로 구별할 수 없다.

## 스크립트의 열림과 닫힘

| 등록 이름 | 연결한 생성 함수 | 노출한 필드 |
| --- | --- | --- |
| `14D2E112B`가 `150924BE6`의 `entityContainerOpened`를 읽는다. | `14D2E1175`가 `R8`에 `14CEC3150`을 넣는다. `14CEC31C9`가 `EntityContainerOpenedAfterEvent`를 읽는다. | `14CEC337A`의 `entity`, `14CEC36AF`의 `openSource` |
| `14D2E129B`가 `150921DEC`의 `entityContainerClosed`를 읽는다. | `14D2E12E5`가 `R8`에 `14CEC40B0`을 넣는다. `14CEC4129`가 `EntityContainerClosedAfterEvent`를 읽는다. | `14CEC42DA`의 `entity`, `14CEC460F`의 `closeSource` |

[열림](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entitycontaineropenedafterevent?view=minecraft-bedrock-stable)과 [닫힘](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entitycontainerclosedafterevent?view=minecraft-bedrock-stable)에서 대상 `entity.id`를 해당 시험 탑승물과 비교하고 접근 주체의 종류를 기록했다. 계측 팩 두 월드에서 인벤토리 키 입력 8회는 각각 한 쌍씩 나왔고 주체는 `minecraft:player`였다. 그중 원래 좌석 6회는 9–10틱, 대조군 2회는 95·258틱이었다. `guide`의 두 월드는 이 콜백을 넣지 않아 패킷과 화면만 썼다.

## 폼 전송과 실제 이동

1. `14B898FC0`의 `14B899011`과 `14B899022`가 `ActionFo`와 `FormData`를 6바이트 차이로 쓴다. 겹치는 부분을 합치면 `ActionFormData`다. `14B89C36D`가 `player`를 읽고 `14B89C3BB`와 `14B89C410`에 `show`의 리틀엔디언 즉치값 `776F6873`이 있다.
2. 이어서 `14B89C4B3`이 `1506ECB70`을 읽고 `14B89C4BA`가 객체 +10에 쓴다. 이 표의 +8은 `14B921B80`을 가리킨다. `14B92213F`가 호출하는 `14B8A0420`에서 `form`과 `type`(`14B8A0469`, `14B8A047A`), `title`(`14B8A060A`), `content`(`14B8A0780`), `text`(`14B8A0887`), `image`(`14B8A0A27`), `elements`(`14B8A0A7D`)를 참조한다. 이 키들은 이번 `ModalFormRequest.FormData`의 디코딩 결과와 맞았다.
3. `14B80A720`에는 `emptySlotsCount`, `setItem`, `getItem` 등록이 모여 있다. `14B80CB71`의 8바이트 즉치값은 `moveItem`이다. `14B80CC7E`에서 읽은 표 `1506EAF10`의 +8은 `14B85DD80`으로 간다. `14B85E1D0`이 가리키는 `14B85C030`에서 `14B85C0B7`이 `14B85C390`을 호출하고, `14B85C3CB`에는 `ScriptContainerRulesError`를 포함한 결과 형식 참조가 있다. 모든 컨테이너에서 이동이 성공한다거나 동시 접근 시 원자성이 보장된다는 근거로 쓰지 않았다.

계측 월드에서 폼 8개를 연 동안 탑승물 열림·닫힘 이벤트가 추가되지 않았다. 네 월드의 폼 요청 18개와 응답 18개 사이에도 기본 창의 열림·닫힘은 없었다. 첫 요청은 +46.556초, 응답은 +65.032초였다. 스크립트는 27825틱에 폼을 제시하고 28195틱에 이동 후 `[0,7]`을 기록했다. 거리 조건은 그대로 두고, 화면에서 고른 한 묶음을 스크립트로 실제 탑승물과 플레이어 보관함 사이에 옮긴 예다. 입력 종류별 최대 거리나 영구적인 트랜잭션 보장은 이 실험에서 판정할 수 없다.
