# Elbow · 구조물 좌표와 수동 파이프 상태

[배치 코드](../../trials/addon-runtime/elbow-lab.js) · [복구 함수](../../trials/addon-runtime/elbow-repair.mjs) · [실측 원자료](../../trials/addon-runtime/results/elbow.json) · [기존 좌표 판독](plumb.md)

Windows 정식판 1.26.71.1 x64, 기본 주소 `140000000`. 아래의 주소와 변위는 16진수다. 설치된 `Minecraft.Windows.exe`의 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다. REA 6.7.0 `inspect_pe_resources` 기록 `ev_78b54e46d5388a58a1e7c9b839d6fa5bd64e8faa721d92e10e6e2b5796171bf6`으로 파일을 식별했다. 아래 제어 흐름은 같은 파일의 PE 예외 디렉터리와 Capstone x64 디스어셈블리에서 따로 읽었다.

## 좌표를 바꾼 뒤 순열을 넘기는 호출

`14BF1FD7D → 144E7DE20 → 144E7E6D0 → 144E93DE0`은 [스크립트 배치에서 추적한 경로](plumb.md#배치-경로와-회전-순서)다. 미러 없는 일반 배치에서 `144E94E4B–144E94F04`는 회전된 X·Z와 배치 위치를 더한다. 바로 뒤 `144E94F49`에서 `RCX = R15`로 놓고 `144E94F4C`와 `144E94F53`에서 `[RBP+3E8]`의 회전과 `[RBP+3F0]`의 미러 값을 각각 EDX와 R8D에 넣는다. `144E94F5B`에서 `144DA9E50`을 호출하고 반환값을 `144E94F61`에서 R15로 받는다.

이 함수는 `144DA9E71–144DA9E79`에서 회전, 미러, 입력 순열을 EBX, EDI, RSI에 보존하고 `[RCX+68]`의 정의를 읽는다. 여러 상태 처리 분기를 거치며 RSI를 교체할 수 있다. 공통 반환부 `144DAC736`은 RSI를 RAX에 넣는다. 그 뒤 호출자에서도 치환을 거칠 수 있어 이 한 호출만으로 최종 블록을 단정할 수 없다.

## 네 방향 연결 키와 변환 순서

`144DF1740`의 상태 등록 코드에서 이름과 키 슬롯을 대조했다. 슬롯은 상태 객체의 시작 주소보다 8바이트 뒤다.

| 상태 | 이름을 읽는 명령 | 키 기록 명령 → 슬롯 | 배치 중 키 읽기 | 변환 함수에서 키 읽기 |
| --- | --- | --- | --- | --- |
| `minecraft:connection_north` | `144DF3060` | `144DF3081 → 153A6B190` | `144DABCC9` | `144DA9967` |
| `minecraft:connection_east` | `144DF3161` | `144DF3182 → 153A6B1F8` | `144DAC0F7` | `144DA9A60` |
| `minecraft:connection_south` | `144DF325B` | `144DF327C → 153A6B128` | `144DAC14C` | `144DA9B4B` |
| `minecraft:connection_west` | `144DF3355` | `144DF3376 → 153A6B260` | `144DAC19C` | `144DA9C2B` |

`144DABCFE–144DABD03`에서 북쪽 키 검사를 통과할 후보가 없으면 `144DABD09`의 다음 검사로 넘어간다. 동·남·서 키 검색도 `144DAC146`, `144DAC196`, `144DAC1E6`에서 후보가 일치하지 않으면 같은 다음 검사로 빠질 수 있다. 모두 통과한 경로는 `144DAC1EC–144DAC1F4`에서 순열과 회전·미러를 `144DA9940`에 전달하며 `144DAC1F9`가 결과를 RSI에 넣는다.

그 안의 상태 읽기 결과는 북 BPL, 동 R14B, 남 R12B, 서 AL로 모인다. 미러 0 경로의 `144DA9D74–144DA9D7F`가 ECX에 북, EDX에 동, EBP에 남을 보관한다. 회전 1은 `144DA9D58–144DA9D66`을 거쳐 R8D·R14D·EBX·EBP에 각각 기존 서·북·동·남을 둔다. `144DA9D9C`, `144DA9DBE`, `144DA9DE0`, `144DA9E02`에서 북·동·남·서 상태 객체를 선택하고 `144DDD060`을 차례로 호출한다. 이 경로라면 동서 직선이 남북 직선으로 바뀐다.

따라서 **이 분기에서** 확인한 식별 기준은 등록된 네 키다. 임의의 이름 끝에 `north` 등이 붙었는지 검사하는 코드를 이 분기에서 찾지 못했다. 계단용 `weirdo_direction`은 `144DF714F`와 `144DF7170`에서 따로 등록되며 `144DAA02A`가 그 슬롯 `153A6A838`을 읽는다. 모든 바닐라 블록과 모든 사용자 상태 처리기를 조사한 것은 아니다.

## 배치 콜백과 복구 범위

`14CED8959`는 `1508328D6`의 `BlockComponentOnPlaceEvent` 이름을 읽는다. `14CED8FB6`와 `14CED8FC7`이 만드는 두 8바이트 조각은 `RBP+2E8`과 `RBP+2ED`에서 겹쳐 `previousBlock`이 된다. `14CED90B6`이 참조하는 표 `15073FC30`의 +8은 `14CF2F6C0`이다. 이것은 필드 등록 근거다. 원래 월드의 블록이 어떤 시점에 이 값으로 채워지는지, 콜백이 어느 틱에 돌아오는지는 이 등록 코드에서 알 수 없다.

로컬 두 월드의 `load` 행에서 `StructureManager.place`와 `/structure load`는 모두 참나무 계단 상태를 0·2·1·3으로 바꿨다. `aw:elbow_pipe`의 `aw:north` 등 수동 여섯 상태는 원본 순열 그대로 이동했다. 어느 경로가 네이티브에서 완전히 같은지와 구조물 블록 UI의 동작은 확정하지 않았다. `direct` 16행에서 배치 함수 반환 때 기록된 콜백은 0개였고 같은 틱 뒤에 5개씩 관측됐다. 같은 자리에 파이프가 이미 있던 8건도 `previousBlock.type.id`는 공기였다. 이 값만으로 배치 전의 이웃을 복원하는 방식은 시험 조건에서 성립하지 않는다.

재현 시 `node trials/addon-runtime/elbow.mjs ElbowLab lab`으로 새 시험 폴더를 만든다. 폐기할 평지 월드 하나에 동봉 BP/RP만 적용하고 `/scriptevent aw:elbow start`를 실행한다. 블록·게임 규칙과 카메라를 바꾸는 측정판이다. `done`이 나온 뒤 `/scriptevent aw:elbow clear`로 카메라와 HUD를 복구한다. 원래 지형과 규칙을 복원하는 명령은 아니다. 실사용 예제는 별도 `node trials/addon-runtime/elbow.mjs Elbow.mcaddon demo`로 만든다.
