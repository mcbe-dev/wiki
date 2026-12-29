# 아군 피격에서 취소와 피해 0을 구분하는 두 쓰기

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#allyhit)

## 피격 전 이벤트의 필드

Windows의 `0x14CEB0130`은 `0x14CEB019E`에서 `EntityHurtBeforeEvent`를 조립한다. `0x14CEB0354`의 `hurtEntity`, `0x14CEB0689`의 `damageSource`에 이어 `0x14CEB09C8`에서 `damage`, `0x14CEB0DC3`에서 `cancel`을 등록한다. 피격 후 이벤트의 이름은 별도 함수 `0x14CEAD860`의 `0x14CEAD8CE`에 있다.

| 속성 | 쓰기용 표 → 두 번째 슬롯 | 저장 | 읽기용 표 → 두 번째 슬롯 | 읽기 |
| --- | --- | --- | --- | --- |
| `damage` | `0x15073EC70` → `0x14CF060C0` | `0x14CF0649C`에서 `+0x7C`로 실수 쓰기, `0x14CF064A1`에서 `+0x79`를 1로 설정 | `0x15073ECA0` → `0x14CF06BC0` | `0x14CF06D4D`에서 `+0x7C` |
| `cancel` | `0x15073ECD0` → `0x14CF06F00` | `0x14CF072DB`에서 `+0x78`로 한 바이트 쓰기 | `0x15073ED00` → `0x14CF079F0` | `0x14CF07BC1`와 `0x14CF07C73`에서 `+0x78` |

## 해석의 한계

두 설정은 서로 다른 저장 위치를 쓴다. 실수 0을 써도 취소 바이트를 설정하지 않는다. 이 표는 스크립트 경계까지만 보인다. 밀침·공격자 내구도·피해자 갑옷 소모와 피격 후 이벤트의 차이는 [두 모의 플레이어와 로컬 비교](../../trials/addon-runtime/results/allyhit.json)로 확인했다. 필드 배치로 피해 처리 순서를 추정하거나 Windows 주소를 BDS에 대응시키지 않았다.
