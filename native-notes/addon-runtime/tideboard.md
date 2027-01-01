# 엔티티 상호작용 전 이벤트의 네 속성

[이벤트 판독 기준](events.md)과 동일한 Windows 1.26.71.1 정식판 Minecraft.Windows.exe, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. 로컬 설치본의 PE 섹션, .pdata 경계와 Capstone 5.0.7 x64 정적 명령을 대조했다. 아래는 16진수 VA다. 실행 중의 호출이나 BDS 판독은 포함하지 않았다.

## 등록하는 필드

`14545D730`에서 `14545D79E`, `14545D7A9`, `14545D7B3`이 `1508324BF`의 PlayerInteractWithEntityBeforeEvent 이름을 구성한다. 각 표의 +8 슬롯은 다음과 같다.

| 속성 | 이름 사용 위치 | 표 | 처리 함수 | 이벤트 내 접근 예 |
| --- | --- | --- | --- | --- |
| player | 14545D961·14545D96D | 1504FE510 | 1454CF9F0 | 1454CFBF2·1454CFBF8에서 +0·+8 |
| itemStack | 14545DC96–14545DCA7 | 1504FE540 | 1454D0DC0 | 1454D0FC6에서 +60 검사 |
| target | 14545DFD7·14545DFE3 | 1504FE570 | 1454D13C0 | 1454D15C9·1454D15D0에서 +28·+30 |
| cancel 쓰기 | 14545E315·14545E31F | 1504FE5A0 | 1454D1990 | 1454D1D6B에서 +68에 1바이트 |
| cancel 읽기 | 같은 이름 | 1504FE5D0 | 1454D2480 | 1454D2651·1454D2703에서 +68 |

중간 두 속성 중 itemStack은 리틀엔디언 즉시값 `636174536D657469`와 `6B`로 조립한다. 이 등록 함수와 안정판 `@minecraft/server` 2.12.0 타입 선언에서 블록 [상호작용 전 이벤트](faces.md)의 faceLocation과 isFirstEvent에 해당하는 공개 필드를 찾지 못했다. 엔진이 다른 경로에서 충돌 좌표를 보유하는지까지 판단하지 않았다.

## 분기와 취소

- `15095A2BB`를 포함하는 타입 이름 `ScriptModuleMinecraft::ScriptPlayerInteractWithEntityBeforeEvent`의 FNV-1a 32비트는 `3CA8D1FB`다. `14A3996CE`가 앞서 확인한 표 `1506F8800`의 +20 슬롯을 읽는다. 대상 `14BC7D110`은 `14BC7D2A9`에서 이 타입 값을 쓴다.
- `14BC7D4CA` → `14545D5B0`에서 준비한 이벤트는 `14545D6A9`에서 +68이 0으로 시작한다. 바깥의 `14A399710`이 같은 타입을 확인한다. `14A39977B`가 +68을 읽고 `14A399420–14A399422`가 0이 아니면 `14A399ACD`로 분기한다. `14A399AB4–14A399AB6`은 이때 0/0을 저장한다.
- [Tideboard 실험](../../trials/addon-runtime/tideboard/README.md)은 열거한 공개 필드 중 target으로 판을 고른다. 시선과 평면 교점, 버튼 영역 및 중복 방지는 모두 팩의 로직이다.
