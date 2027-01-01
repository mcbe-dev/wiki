# Signalbox · 컨테이너 열림의 기본값과 닫힘 신호

Windows 1.26.71.1 정식판 x64의 로컬 PE SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Capstone으로 예외 표 범위 안의 RIP 상대 참조와 분기 도착점을 읽었다. VA는 이 파일에 한정한다. [블록 엔티티 필드](parcelblock.md)와 [열림 이벤트](blockguard.md)를 기준으로 다시 대조했다.

## 필드를 생략했을 때

- `145010B90` 안에서 길이 0x16의 `show_ui_on_interaction` 문자열(`15089DE5D`)을 가리키는 기술자는 `1504E4198`이다. 바로 앞 `1504E4188`이 `slot_count`이다. 별도 출력 경로 `145010A67`에서 같은 이름이 보인다는 사실만으로 입력 기본값을 정하지 않았다.
- `145010C68`에서 그 기술자 주소를 RDX에 넣고 `145010C72`에서 `143C9F310`을 호출한다. 조회 결과가 비었을 때 `145010C7A`의 분기는 `145010CA3`에 도달해 AL에 1을 둔다. 값이 있으면 `145010C90`에서 `143C9F410`을 거치고 `145010C9A`의 `cmp byte ptr [rax+8],0`과 `145010C9E`의 `setne al`로 불리언을 만든다. 양쪽 모두 `145010CA9`에서 `[rsi+40h]`에 AL을 쓴다.
- 이 판독은 파서에 도달한 값의 기본 동작만 설명한다. 상위 실험 검사, 지원되는 최소 포맷, 권한 검사까지 증명하지 않는다. [정식판 변경 로그](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog)의 일반·실험 항목이 엇갈려 포맷 1.26.70에서 실험 끔과 Upcoming Creator Features 켬을 따로 측정했다. 두 조건 모두 생략과 참은 창을 열고 거짓은 `onPlayerInteract`로 진입했다.

## 닫힘을 해석할 때

`14D211E9B`와 `14D21200B`에서 `blockContainerOpened`(`150924BFC`), `blockContainerClosed`(`150921E02`) 등록을 찾았다. `1456D38E9`의 `BlockContainerClosedAfterEvent`(`150831EFA`) 경로에서 `1456D3E16`은 리틀 엔디언 즉시값 `756F5365736F6C63`으로 `closeSou`를 만든다. 별도로 `14CEC460F`에서 `closeSource`(`15090E912`)를 참조한다.

`1456D3F2B`와 `1456D3FC2`가 취하는 `150506170`과 `1505061A0`의 +8 콜백은 `1457C7E40`과 `1457C8B80`이다. 각 경로에서 이벤트 값 `3741AD10`(`1457C8027`, `1457C8CB5`)과 필드 값 `25B33656`(`1457C812F`, `1457C8D46`)을 비교한다. 열림 쪽 이벤트 값 `959F39CD`와 구분된다. 어느 원인으로 닫혔는지는 이 식별자에서 읽을 수 없다.

[실측 기록](../../trials/addon-runtime/results/signalbox.json)의 `steady`, `replace`, `rebuild`, `distance`를 비교한다. 닫힘 이벤트의 `closeSource.entity.typeId`는 모두 `minecraft:player`였다. 수동 종료와 거리 이동 때는 수신한 `ContainerClose`에 `ServerSide:false`가 보였고, 블록 교체·재생성 때는 `ServerSide:true`가 먼저 보였다. 교체한 틱에 닫힘 이벤트의 블록 식별자는 이미 새 보관함이었다. 옛 객체의 슬롯을 복구할 때 닫힘 이벤트의 블록만 믿을 수 없다.

로컬 월드에서는 동일한 슬롯·닫힘 패킷이 여러 번 관측됐다. 패킷 수로 교환 횟수나 닫힘 횟수를 세지 않았다. 같은 창 번호에서의 순서, 서버 측 종료 표식, 스크립트의 열림·닫힘 이벤트, 블록 변경 전 컨테이너의 유효성 및 화면을 함께 확인했다. 26.50 당시 원인이나 독립 서버의 처리 경로는 미확인이다.
