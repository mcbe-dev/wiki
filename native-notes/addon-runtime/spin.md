# 60방향 블록의 시각 회전과 축별 상태 참조

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#spin)

## 축별 참조

`14A379CB0`은 `14A379CF3`, `14A379D4B`, `14A379DA0`에서 각각 x, y, z 문자열을 참조한다. 세 호출 `14A379D46`, `14A379D9B`, `14A379DF0`은 모두 `14A2FB8F0`으로 이어진다. Y의 경우 `14A379D67`에서 +F0h 길이 관련 필드를 비교하고 `14A379D7A`에서 +D8h 문자열을 준비한다.

## 상태 이름 검증

`14A2FB8F0`의 `14A2FB935`, `14A2FB958`은 각각 minecraft:sixteen_way_rotation과 minecraft:cardinal_direction을 참조한다. `14A2FC3D2` 뒤의 오류 처리 경로에서 `14A2FC3D4`, `14A2FC3E7`은 minecraft:geometry와 n_way_visual_rotation을, `14A2FC41A`는 알 수 없는 상태를 가리킨다는 진단을 읽는다. `14A2FC449`에서 이를 전달한다.

축마다 상태 이름을 확인하는 경로다. 위 두 내장 이름만 가능하다는 뜻으로 해석하지 않았다. 사용자 상태 aw:f로 돌아간 결과, 두 회전의 부호와 선택 광선의 차이는 연결한 실험에서 읽었다. 이 코드만으로 최종 회전 행렬이나 충돌 처리 경로를 판정하지 않았다.
