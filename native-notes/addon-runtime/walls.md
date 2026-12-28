# 입자 재질과 깊이 검사

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [화면 비교](../../trials/addon-runtime/README.md#walls)

## 입자 기본 재질

`143849F30` 안의 참조 `14384A214`, `14384A2A9`, `14384A33E`는 각각 `particles_opaque`, `particles_alpha`, `particles_blend` 문자열을 가리킨다. 이 세 이름을 실험의 기본 열로 썼다. 참조 목록만으로 허용 목록이나 알 수 없는 재질의 대체 경로를 판정하지 않았다.

## 깊이 상태와 비교 함수

`143D5FCF0` 안의 `143D5FE27`, `143D5FFDE`에서 각각 `DisableDepthTest`와 `DisableDepthWrite` 문자열을 등록한다. 재질 처리 함수 `144B947A0`은 `144B9481E`에서 `depthFunc`를 참조하고 `144B9483E`에서 `144B98420`을 호출한다. 후자는 문자열 해시와 테이블 비교를 수행한다. 뒤의 frontFace, backFace 처리는 별도다.

이 경로는 일반 재질의 키를 확인하는 근거다. RP가 선언한 파생 재질이 입자의 최종 드로 호출에 선택됐는지, 선택된 경우 GPU에 어떤 상태가 전달됐는지는 확인하지 못했다. 화면에서 가려진 원인을 특정 단계로 좁히지 않는다.
