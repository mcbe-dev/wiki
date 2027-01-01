# Camp List 토글의 원래 인덱스와 툴팁

Windows 정식판 1.26.71.1 x86-64. `Minecraft.Windows.exe` SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. 이미지 기준 `140000000`의 16진수 VA. [동일 빌드의 판독 절차](gradeleaf.md)로 디스크상의 PE만 읽었다. [재현 팩](../../trials/addon-runtime/camp-list/README.md) · [측정 기록](../../trials/addon-runtime/results/camp-list.json)

## 등록과 행 읽기

`1469B0090`에서 `custom_form`의 ASCII FNV-1a 32비트 해시 `C42C0771`과 아래 바인딩 해시를 등록 인자로 확인했다. 표의 해시는 코드에 들어 있는 인자이고, 이름은 [공개 폼 정의](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/server_form.json#L362-L382)의 이름을 해시해 대조한 결과다. 함수 주소는 각 가상표의 +0x10 항목이다.

| 이름 | 해시 | 등록 호출 | 가상표 | 함수 |
| --- | --- | --- | --- | --- |
| `#custom_text` | `88674DB9` | `1469B0167` | `15057FF30` | `1469F1070` |
| `#custom_toggle_state` | `EF2EC1E0` | `1469B01C0` | `15057FF48` | `1469F1180` |
| `#custom_toggle_enabled` | `847ABFF4` | `1469B0224` | `15057FF60` | `1469F11D0` |
| `custom_toggle` | `DAB3FF87` | `1469B024D` | `15057FF78` | `1469F1210` |
| `#custom_tooltip_text` | `24973A89` | `1469B02B1` | `15057FF90` | `1469F12E0` |

라벨 콜백의 `1469F1099`와 `1469F10AF`는 `contentItems`와 `text`를 참조한다. 토글 상태 콜백은 `1469F1189`에서 행 인덱스를 읽고, `1469F1196`과 `1469F11AC`의 `contentItems`, `value`를 거쳐 `1469F11C5`에서 참거짓 변환 `140002190`으로 간다. 활성 조건 콜백은 `1469F11F8`에서 행을 구하고 `1469F1209`에서 `1469B1C30`으로 간다. 툴팁 콜백은 `1469F1309`에서 `contentItems`, `1469F131A`에서 인덱스 접근, `1469F131F`에서 `tooltip`을 참조한다.

## 입력 쓰기

[이전 토글 입력 조사](../r101-160/forms-maps-actors.md)에서 읽지 않았던 처리기 본문도 대조했다.

1. `1469B0248`에서 `DAB3FF87`을 놓고 `1469B024D`가 처리기를 등록한다. `1469F1232`가 이벤트 +8의 한 바이트를 읽는다. `1469F123A`가 호출하는 `1400015F0`은 +8에 타입 값 5, 첫 바이트에 전달값을 넣는다.
2. `1469F123F`는 같은 이벤트 +4에서 32비트 인덱스를 읽는다. `1469F1246`의 `contentItems`를 거쳐 `1469F1258`에서 `1400027E0`으로 해당 행을 얻는다. `1469F1261`의 키가 `value`이고 `1469F1278`에서 앞의 임시 값을 대입한다. 즉 입력이 가리키는 곳은 `contentItems[index].value`다. 이어서 +0x60의 콜백이 있을 때 `1469F1291`에서 행을 넘겨 호출한다.
3. `1469B0C51`은 `custom_multiselect_checkbox`의 해시 `9CBE495C`를 쓴다. 이 팩의 입력은 기존 `custom_toggle`을 따른다. 이미지 종류로 응답 형식을 결정하는 근거는 찾지 못했다.

## 실측과의 관계

한 행에 입력 하나를 유지하고 [기본 토글](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/settings_common.json#L879-L908)의 상태별 그림만 바꿨다. 각 콜백이 별도 경로로 같은 행을 읽는다는 해석과 툴팁 실측이 일치했다. 기본값 제출과 두 번의 수정에서 원형 대조와 응답 본문이 세 번 모두 바이트 단위로 같았다. 로컬 응답의 첫 항목은 JSON `null`, 대조 스크립트의 머리글 값은 `undefined`였다.

가상표 대조만으로 각 프레임의 호출 순서, 체크박스의 스크린 리더 발화, 터치 입력의 실제 판정 범위나 긴 목록 성능을 추정하지 않았다.
