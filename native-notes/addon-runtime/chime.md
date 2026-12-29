# 상호작용에서 직접 만든 소리 연결하기

2026-12-29 Windows 정식판 1.26.71.1 x64, PE 기준 `0x140000000`. [같은 설치본의 식별 기록](graphics-switch.md)과 SHA-256이 같다. REA 6.7.0의 `inspect_pe_resources` 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`로 대상을 식별했다. 아래 VA는 PE의 문자열 참조와 예외 디렉터리, Capstone으로 확인했다. [클릭과 자막 기록](../../trials/addon-runtime/results/chime.json) · [절차](../../trials/addon-runtime/README.md#chime)

## 문자열을 이벤트 번호로 변환

`14C7D741E`의 길이 11인 `play_sounds` 필드는 `14C7D7456`에서 `14C832620`을 등록한다. 같은 영역에서 `interact_text`와 `on_interact`는 각각 별도 필드로 처리된다. `14FAA469D`의 콜백 `14C7CFCD0`은 입력 주소에 `0x138`을 더한다. `14FAA46A4`의 `play_sounds` 참조와 `14FAA46B5`의 바인딩 호출, `14FAA46C2`의 `0x138`을 함께 대조했다.

`14FA88F54–14FA88F5C`에서 `r12+0x138`과 `r12+0x140`을 읽어 범위를 순회한다. 각 항목에 대해 `14FA88F83`에서 `1495CD980`을 호출한다. 입력은 `0x20` 간격으로 넘기고 결과는 `14FA88F70`의 4바이트 저장 또는 `14FA88FA2`의 확장 경로를 거친다. 이 루프에는 조회 실패 값을 걸러 내는 분기가 보이지 않는다.

## 액션과 상호작용의 실패 처리

이름 조회 함수의 `1495CDB69`에서 끝과 비교한다. 찾은 항목에서는 `+0x30`의 값을 가져오고 일치 항목이 없을 때는 `1495CDB74`에서 `eax = 0x26c`다. `147BBE6C2`에서 길이 `0x12`인 `vault.open_shutter`를 가져와 `147C29130`으로 넘긴다. 이 빌드에서 완전한 `vault.open` 뒤에 NUL이 붙은 별도 문자열은 찾지 못했다. 정적 문자열 검색만으로 동적 확장의 가능성을 배제하지 않는다.

액션 `play_sound`는 `14B6D29A8`에서 같은 조회 함수를 호출한다. `14B6D29AD`에서 `0x26c`와 직접 비교해 같으면 `14B6D29B4–14B6D29DD`의 `sound`, `play_sound`와 오류 서식을 사용한다. 다르면 `14B6D29E4`에서 번호를 `rsi+8`에 쓴다. A의 `custom` 액션에서 `"play_sound" requires a valid "sound".`가 남았고 `aw:pressed`는 바뀌었다. 같은 이름을 `play_sounds`로 넣으면 상호작용 신호가 왔고 수신한 `LevelSoundEvent`는 `undefined`로 디코드됐다. 내부 실패 상수를 다른 버전의 패킷 번호로 일반화하지 않는다.

## 같은 이름을 직접 재생한 대조군

B에서 같은 Ogg를 가리키는 `vault.open`과 `aw.chime`을 서로 다른 자막으로 정의했다. 둘 다 `play_sounds`에 넘겼을 때는 이름을 해석하지 못했다. `Dimension.playSound`에 직접 넘기면 각각 `PlaySound`와 해당 자막이 왔다. `vault.open_shutter`를 `sounds.json`의 해당 엔티티에만 연결하면 이벤트 이름을 바꾸지 않고 자막을 바꿀 수 있었다. 스크립트 없는 시연에서 네 번 재현했다.

이 대조는 BP가 요구하는 게임 이벤트 이름과 RP의 재생용 정의 이름을 구분한다. 자막이 보여도 스피커에서 나온 파형이나 실제 음량은 알 수 없다. A는 표시등의 앞뒤가 뒤바뀌었고 기존 파일 경로를 썼다. 커스텀 파일과 실제 표시등 대조는 B와 시연을 기준으로 삼았다.
