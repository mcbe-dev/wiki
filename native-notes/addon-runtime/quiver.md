# 포탑의 탄종 선택과 실제 화살 차감

[빌드와 주소 표기](README.md) · [사수와 피해 귀속](retaliation.md) · [재현](../../trials/addon-runtime/README.md#quiver) · [781행 로그](../../trials/addon-runtime/results/quiver.json)

Windows 정식판 1.26.71.1 x86-64 PE를 읽기 전용으로 판독했다. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA CLI 6.7.0의 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`과 같은 빌드다. PE 예외 디렉터리로 함수 경계를 찾고 Capstone으로 RIP 상대 주소, 직접 호출, 분기 표와 컴포넌트 키를 대조했다. 아래 VA와 코드 상수는 16진수다.

## 기본 탄과 조건부 목록

- `147C4A560` 안의 `147C4ABC6`은 `minecraft:inventory`, `147C4C580`은 `minecraft:shooter`, `147C4E060`은 `minecraft:behavior.ranged_attack`, `147C4E4E8`은 `minecraft:behavior.fire_at_target`을 참조한다. 사격 목표의 필드 처리 `14C7F3700`에서는 `burst_shots`, `attack_interval`, `attack_range` 참조가 `14C7F40DE`, `14C7F4D8E`, `14C7F506E`에 있다.
- `1488C6B10`은 `1488C6B93`에서 `power`, `1488C71FA`에서 `projectiles`를 읽는다. `1488C7731`에서 `148905C80`을 호출한 다음 `1488C77E2`에서 별도의 `def`를 읽는다. 호출한 쪽에는 이후 `aux_val|auxVal`, `sound`, `magic`도 나온다. 호출된 함수는 `148905F58`에서 `def`, `14890653E`에서 `aux_val`, `148906B2A`에서 `filters`, `148907098`에서 `chance`, `148907681`에서 `lose_target`을 참조한다. 목록 안과 밖의 `def`를 각각 바꿔 볼 근거다. [공식 항목](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_shooter?view=minecraft-bedrock-stable)도 기본 탄과 조건 목록을 나눠 설명한다.
- `1440E7F40`에서는 `minecraft:splash_potion` 이름과 함께 `def`, `aux_val`, `filters`를 반복해서 조립한 뒤 `1440E9023`의 `projectiles`와 `1440E9076`의 `minecraft:shooter`가 이어진다. 이 구성 예가 탄약을 빼는 코드를 의미하지는 않는다.

## 장비 조건에서 컨테이너까지

`1442E85DA`에 지정된 칸의 아이템 유무에 관한 설명, `1442E85EF`에 표 `15049FA00`, `1442E862C`에 `has_equipment`, `1442E8669`에 `1442F9CA0` 호출이 보인다. 이 표의 `+10`이 가리키는 `1442FB310`은 `1442FB371`에서 `15049F9B0`을 사용한다. 두 번째 표의 `+20`인 `1442FB200`은 `1442FB203`에서 다시 `has_equipment` 이름을 참조한다. `+10`의 `1442DEAE0`은 `1442DEB32`에서 `1442DEC10`을 호출한다.

이 함수는 `1442DEC3A`에서 선택 값을 `A`와 비교하고 `1442DEC48`부터 `1504A300C`의 32비트 부호 있는 상대 주소 11개 중 하나로 이동한다. 마지막 항목은 `1442DEE95`다. `1442DEED5`는 컴포넌트 키 `1779E2C7`을 비교한다. `141C1F941`이 같은 상수를 기록한 직후 `141C1F948`에서 `ContainerComponent]`를 읽으므로 [장비 조건](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/filters/has_equipment?view=minecraft-bedrock-stable)이 컨테이너를 조회하는 경로가 있음을 뒷받침한다. 이 표만으로 모든 공개 도메인의 숫자 대응이나 사격 시점의 아이템 변경을 확정하지 않았다.

## 로그로 확인한 차이

- `events` 1~7은 같은 360틱 일정이다. 조건 목록만 있는 2번에서는 슬롯 26에 일반 화살 한 발을 넣은 56틱 뒤 70·91·112·133틱에 네 발을 쐈는데 매번 같은 화살이 남았다. 138틱에 시험 스크립트로 직접 꺼냈다. 198틱에 두 발을 넣자 217틱에 재개했다. 3번과 4번은 사수의 기본 `def`를 각각 화살과 눈덩이로 두자 화살이 없을 때도 해당 탄을 쐈다. 5번은 [`fire_at_target`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_fire_at_target?view=minecraft-bedrock-stable)의 조건, 6번은 환경 센서로 공격 그룹을 교체했지만 두 경우 모두 화살이 줄지 않았다.
- 7번은 2번과 컴포넌트가 같고 [스크립트](../../trials/addon-runtime/quiver.js)가 `aw:q_meter` 소유의 새 화살만 처리한다. `spawn`은 차감 구독자가 처리한 뒤의 보관함이다. 68·215·236·299틱의 수량은 0·1·0·0이다. 221·240틱에만 실제 명중 피해가 있었다. 이 집계는 명중 이벤트만 구독하면 빗나간 두 발을 놓친다는 뜻이다. 8번은 5번 슬롯의 두 발부터 쓴 뒤 26번 슬롯의 한 발을 썼다. 13번의 두 사수는 `owner`에 따라 세 발과 한 발을 각각 소비했다.
- 10번은 과녁 없음, 11번은 60틱 동안 벽이 있어 사격이 없었다. 11번 첫 발은 82틱, 같은 배치로 촬영한 33번은 86틱이었다. 반복마다 시작 틱과 명중 수가 달라졌다. 제시한 틱을 고정 주기로 해석하지 않는다.
- 24번 `fire_at_target`에서 회수와 화살 생성 관찰 모두 틱 32247에 기록됐다. 32254에 실제 피해가 있었다. 콜백 순서가 엔진 내부의 탄종 결정 시점을 보장하지 않는다. `meter`의 29~32번은 회수 뒤 다음 시행까지 추가 발사 관찰이 없었다. [생성 후 이벤트](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityspawnafterevent?view=minecraft-bedrock-stable)는 이미 만들어진 탄을 다룬다. 다른 스크립트와 겹친 변경, 같은 틱의 근거리 명중 취소, 다른 빌드와 원격 서버는 확인하지 않았다.

초기 대조군은 `fire_at_target.projectile_def` 누락으로 거부되어 제외했다. 수정한 실험판과 최종 시연판 모두 종료 후 콘텐츠 로그 오류가 없었다. 실험판 촬영 뒤 시연용 외형의 옆면 두께를 조정했다. 시연판은 한영 이름과 `minecraft:nameable`을 더하고 각 파일 내부 BP·RP 한 쌍만 새 월드에 적용했다. 스크립트 없는 팩에서는 실제 연속 사격 뒤 마지막 화살을 꺼냈다. 차감 팩은 표적 앞에서 다시 장전한 수량도 열린 보관함에 반영됐다.
