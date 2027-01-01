# Twin 액션바와 점수 두 개

Windows 정식판 1.26.71.1 x86-64. 실행 중인 패키지의 `Minecraft.Windows.exe`와 판독 대상의 SHA-256은 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`다. 이미지 기준 `140000000`, 16진수 VA. [기존 판독 도구](gradeleaf.md)로 PE 파일을 읽고 [식 함수 대응표](../verification-gaps-code/expressions.md)에서 찾은 후보를 이 빌드의 명령어와 가져오기 표에 대조했다. [재현](../../trials/addon-runtime/twin/README.md) · [측정표](../../trials/addon-runtime/results/twin.json)

## 한 번의 갱신에 들어가는 값

- `14679A141`과 `14679AAB7`에서 `14679A250`을 호출한다. 이 함수의 `14679A3BB`, `14679A3F0`, `14679A423`에서 `__string`, `__rawtext`, `value` 문자열을 참조한다. `14679A4A7–14679A4F5`에서 `name`과 `control_id`에 같은 `hud_actionbar_text` 문자열을 쓴다.
- `14679A5AD`는 `$actionbar_text_background_alpha`를, `14679A5D5`는 `$actionbar_text`를 참조한다. 후자는 `14679A5E2`에서 키로 쓰고 `14679A602`에서 값을 쓴다. `14679A680`에서 `hud_actionbar_text_factory` 이름의 첫 16바이트를 읽고 `14679A6A2–14679A6AA`에서 이름과 데이터 주소를 넘겨 간접 호출한다. 이 경로에는 두 목표를 따로 구독하는 코드가 보이지 않았다.
- [바닐라 팩토리](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L3437-L3445)와 같은 이름을 쓴다. Twin은 두 번째 팩토리의 자식 안에 원문을 복사했다. 점수를 바꿔도 전송 전 화면 값은 바뀌지 않았다. [공식 raw message](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/rawmessagejson?view=minecraft-bedrock-stable#score)의 `score` 항목을 서버에서 언제 문자열로 바꾸는지와 네트워크 패킷의 필드 배치는 이 판독의 범위 밖이다.

## 숫자로 바뀌는 지점

1. `140DC9DD0`의 연산 경로에서 `140DCAF78`, `140DCB0B7`, `140DCB234` 등은 `140DC6C50`을 부른다. 분류기 `140DC6F09–140DC6F12`는 세 번째 인자를 0으로, 네 번째 인자를 10으로 두고 `140A08370`을 부른다. 성공 분기는 `140DC6FCA`로 간다. 실패 시 `140DC6F39`에서 실수 변환을 시도한다.
2. 가져오기 주소 `150CF7A80`은 `api-ms-win-crt-convert-l1-1-0.dll!strtol`이다. `140A083E9`와 `140A0843F`에서 호출한다. 두 번째 경로에서 `140A08451–140A08464`는 끝 포인터가 비어 있는지, 시작과 같은지, 오류값이 `0x22`인지 검사한다. `140A08472–140A0847C`의 성공 경로는 읽지 않은 뒤쪽 문자가 남은 것만으로 값을 버리지 않는다. 그래서 `92|6`을 앞 정수 92로 읽은 뒤에는 B를 원문에서 다시 꺼내야 한다.
3. 이 성질만 사용하면 `7|3.5`에서 3만 읽고 통과할 수 있다. Twin은 `TW:`와 A, 구분자, B를 합친 문자열을 비교한다. 안내문이 있으면 `~`로 시작하는 비어 있지 않은 꼬리를 더한 결과를 비교한다. 앞의 숫자에 0을 붙인 경우와 추가 구분자, 범위 밖 값, 반복된 헤더를 넣은 시험에서 카드가 사라졌다. 이는 정해진 입력에 대한 검사다. 임의의 사용자 문자열이나 식 토큰을 안전하게 해석한다는 보장은 없다.

## 표시 수명과 잘라내기

- `14679A6F0`은 객체 +0xEC8의 한 바이트를 1로 둔다. `14678B771`은 이 바이트와 1을 비교한다. `146780114`가 전달하는 `AD539866`은 `hud_actionbar_text_complete`의 ASCII FNV-1a 32비트 해시이고 등록 호출은 `146780119`다. 가상표 `15056B2A8`의 +0x10 항목 `1467E77B0`은 보관한 객체 +0xEC8을 0으로 둔다. 이 바이트 하나만으로 컨트롤의 파괴나 화면 표시 여부를 결정한다고 해석하지 않았다.
- [원본 알파 애니메이션](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L2128-L2146)의 `destroy_at_end`는 `hud_actionbar_text`다. Twin은 별도 팩토리의 카드에 이 애니메이션을 주지 않고 안내문에만 `destroy_at_end: twin_announcement`를 줬다. 첫 화면에서 두 항목이 함께 보였고 뒤에는 안내문만 사라졌다. 별도 일반 액션바 전송과 UI 다시 불러오기에서는 카드가 사라졌다. 일반 액션바의 실제 내부 교체 순서까지 추적한 것은 아니다.
- `145EC60DE`에서 `#clip_ratio`의 ASCII FNV-1a 32비트 해시 `21592B48`을 비교한다. `145EC689F` 경로에서 `145EC68C0`의 실수 읽기 후 `145EC68C6–145EC68E3`이 0과 `1500F3070`의 float 1.0으로 범위를 제한한다. 달라지면 `145EC68F5`에서 이미지 구성 요소 +0x1DC에 쓴다. 실측에서 `clip_direction`은 `left`, `clip_pixelperfect`는 false다. 단색 픽셀 수와 컨트롤 너비의 차이는 [실측 방법](../../trials/addon-runtime/twin/README.md)에 기록했다.
