# 투사체 고정 피해와 두 가지 범위 판독

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#ricofmt)

## 기존 범위 판독

- `1442431B0`은 `knockback`(14424329C), `destroy_on_hit`(14424343D), `power_multiplier`(1442434E6)도 처리한다. 14424324D에서 `damage`(150908809)를 가져와 144243261·264에서 양쪽 기본값 XMM2·XMM3을 0으로 만든 뒤 14424326A에서 `14114FCA0`에 넘긴다. 144243270~275에서 8바이트 결과를 함께 복사한다.
- 14114FCDE~CE8에서 숫자 하나를 두 칸 모두에 쓴다. 객체 분기는 14114FCFA의 `range_min`과 14114FD18의 `range_max`를 각각 조회한다. 이름이 없을 때 앞서 받은 기본값을 쓴다. `min`·`max`만 있는 객체가 들어와도 이 경로에서는 두 키를 읽지 않는다.
- 배열 분기는 14114FD62에서 길이 2를 요구하고 14114FD6C·D88에서 인덱스 0·1을 읽어 14114FDA3~DAC에서 순서를 조정한다. 길이가 다르면 14114FDB3의 진단으로 간다. 역순·가변 피해의 실제 분포는 이 판독으로 확정할 수 없다.

## FloatRange 스키마

- `14C7DEED0` 안에서 14C7DEF00이 `14C7DBD70`을 호출한다. 바깥은 14C7E63F3에서 `impact_damage`를 처리하고, 안쪽은 14C7DC7A7에서 `ImpactDamageSubcomponentDefinition`, 14C7DC8CE~8FF에서 `damage`, 14C7DD53E에서 `power_multiplier`, 14C7DDD6E에서 `destroy_on_hit`을 등록한다.
- 14C7DBDA0에서 먼저 부르는 `14A936C00`은 `FloatRange`(14A936C4B)를 구성하고 `min`(14A936D1D→D43)과 `max`(14A936D53→D79)를 등록한다. 14A936C23의 타입 조회 `144161280`은 `damage` 등록 직후 14C7DC9AC에서도 참조한다.
- 1.26.49와 1.26.50 사이의 전환은 같은 실행 파일에서 정의의 형식을 바꿔 대조한 결과다. 두 판독 경로의 존재만으로 빌드 전환 시점이나 접촉 반복 횟수를 판단하지 않는다. BDS는 별도 실행 결과만 비교했다.
