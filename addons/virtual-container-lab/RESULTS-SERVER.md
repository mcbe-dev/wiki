# 서버 쪽 결과 (BDS Linux 1.26.71.1 + gophertunnel 1.64.1 가짜 클라이언트, 2027-01-01)

- limits: nameTag 255 UTF-8 바이트(256부터 Error, 한글 85자 가능 86자 실패). lore 100줄(101 실패), 줄마다 1000(1001 실패), 100줄 x 1000자도 설정됨. title 256바이트.
- swap: 열린 동안 같은 컨테이너와 다른 컨테이너 모두 ContainerScreenOpen. close()는 1을 돌려주고 viewers는 아직 1. 같은 틱 open은 PreviousScreenClosing, 즉시 답하는 클라이언트에서는 다음 틱에 열림. 그 뒤에 close 이벤트(ServerClosed)가 같은 틱에 옴. 클라이언트가 Closed(1)로 답하지 않으면 120틱 넘게 계속 PreviousScreenClosing.
- 패킷: Open(366) → 최대 1틱 뒤 같은 WindowID의 InventoryContent도 옴. 닫기는 서버 Request(0, cause 2) → 클라 Closed(1) → 서버 Confirmed(2). 세션 ID와 WindowID는 열 때마다 1씩 늘었다.
- 클라이언트가 UserBusy로 거절: open()은 예외 없이 성공하고 viewers=1, 1~3틱 뒤 close 이벤트 reason=UserBusy.
- write/same: 스크립트 setItem, swapItems는 itemChange 이벤트를 내지 않음. 같은 아이템을 다시 쓰면 InventorySlot 1개, 다른 아이템이면 그 틱과 다음 틱에 1개씩 2개. 54칸을 매 틱 다시 쓰면 초당 2160개(틱당 108개), 스크립트 평균 0.66ms, 최악 3ms.
- nether: 차원 이동은 ServerClosed로 닫힘. 로딩 중에는 PlayerNotReady.
- 모든 close 이벤트의 items는 배열(Array.isArray true), 길이는 칸 수.
