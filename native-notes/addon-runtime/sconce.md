# Sconce · 좌표의 빛과 발광 설정

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA PE resource record `ev_65ee380ecf2598b6d80ffec80ac5cd108ab164d1ddac4ac879e98c8c812923eb`. Capstone, .pdata, RIP references. Static VAs in hex.

## 두 읽기 경로

- `14CDD94FE`에서 `getLightLevel` 문자열(`1508BA7E5`) 참조. `14CDD960D`의 표 `15073C450`에서 +8 슬롯은 `14CE4CB40`. `14CE4CCD6`에서 `143FECB20` 호출.
- `14CDD9A08`에서 `getSkyLightLevel` 문자열(`1508BA7D4`) 참조. `14CDD9B4D`의 표 `15073C4A0`에서 +8 슬롯은 `14CE4CFB0`. `14CE4D131`에서 `143FEC930` 호출.

## 좌표에서 얻은 값

첫 루틴의 `143FECCBE..143FECCD3`은 인덱스의 하위 비트로 시프트 폭 0 또는 4를 고르고, 인덱스를 반으로 줄여 한 바이트에서 4비트를 추출한다. `143FECCDC`에서 하위 4비트를 남긴다. 다른 값은 `143FECCE6..143FECCF2`에서 조건에 따라 감산하고 0으로 하한을 둔다. `143FECCFA..143FECCFC`의 부호 없는 비교와 조건 이동으로 둘 중 큰 값을 고른다. 하늘빛 루틴의 `143FECA54..143FECA61`에도 보정량을 빼고 양수만 남기는 경로가 있다.

`147114D1D`에는 별도로 `minecraft:light_emission` 문자열(`1508A3826`) 참조가 있다. 위의 비교 경로는 선언값을 그대로 돌려주는 접근자로 해석할 수 없다. 두 값을 빼서 항상 블록 빛을 복원할 수도 없다. 내부 갱신 주기나 파일 탐색 규칙은 이 코드로 단정하지 않는다. 경로별 등록과 전파 시점은 [월드별 관측](../../trials/addon-runtime/results/sconce.json)에서 비교한다.
