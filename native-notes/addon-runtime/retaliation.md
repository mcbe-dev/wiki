# 탄의 소유자와 실제 반격 상대

[빌드와 주소 표기](README.md) · [재현](../../trials/addon-runtime/README.md#retaliation) · [1,354행 로그](../../trials/addon-runtime/results/retaliation.json)

Windows 정식판 1.26.71.1 x86-64 PE를 읽기 전용으로 확인했다. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA CLI 6.7.0의 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`과 같은 빌드다. PE 예외 디렉터리의 함수 경계, Capstone의 RIP 상대 참조와 표 안의 코드 포인터를 대조했다. 아래 VA와 오프셋은 16진수다.

## 소유자와 명중 출처를 구분할 근거

- `147C4A560` 안에서 `147C4AF00`은 `minecraft:projectile`, `147C4C580`은 `minecraft:shooter`, `147C4CEE0`은 `minecraft:behavior.hurt_by_target`, `147C4E060`은 `minecraft:behavior.ranged_attack`을 각각 참조한다. `1440CE61B`부터 `1440CE67C`까지는 `minecraft:snowball`, `def`, `minecraft:navigation.walk`, `minecraft:shooter` 참조가 이 순서로 있다. 가까운 문자열을 눈덩이 반격 전용 분기라고 해석할 근거는 없다.
- `14BD50390`은 `14BD50415`에서 `EntityProjectileComponent`를 조립한다. 같은 함수의 `14BD50989`에서 `owner`를 읽은 다음 `14BD50ABC`와 `14BD50B66`에서 표 `1506FBB40`, `1506FBB70`을 각각 참조한다. 두 표의 `+8` 코드 포인터는 `14BDAD970`, `14BDAE900`이다. `14BD54656`의 `shoot` 쪽은 `14BD548F8`에서 `1506FC080`을 참조한다.
- `14CEBB6B0`은 `14CEBB729`에서 `ProjectileHitEntityAfterEvent`를 읽는다. `14CEBC272`의 `source`에 이어 `14CEBC375`에서 `15073F2D0`을 참조한다. `+8`은 `14CF18600`이다. 소유자와 명중 출처에는 서로 다른 바인딩이 있다. `14BFB9750`에서는 허용되지 않는 `projectile` 원인 진단과 `damagingProjectile`(`14BFBA232`), `damagingEntity`(`14BFBACAE`, `14BFBB009`) 필드 참조가 함께 보인다. 이는 피해 인수 처리의 지표이며 피격 이벤트의 실제 귀속 알고리즘까지 증명하지 않는다.
- [공식 owner 설명](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityprojectilecomponent?view=minecraft-bedrock-stable)에는 피해 귀속과 자기 충돌 처리가 언급된다. [충돌 출처](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/projectilehitentityafterevent?view=minecraft-bedrock-stable)와 [피해 출처](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entitydamagesource?view=minecraft-bedrock-stable)를 기록하고 실제 반격 대상을 추가로 검증했다. 이 정적 판독만으로 어떤 발사 경로가 어떤 시점의 소유자를 보관하는지는 확정하지 않았다.

## 실제로 누가 피해를 받았나

관찰자는 로컬 크리에이티브 한 명이다. `aw:ret_sentry`는 적 탐색 없이 `hurt_by_target`과 `melee_attack`만 갖는다. [대상 획득 이벤트](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitytriggers/minecrafttrigger_on_target_acquired?view=minecraft-bedrock-stable)에서 `is_family`의 `subject: "target"`으로 `aw:focus`를 기록했다. 1은 청록색 사수, 2는 옆에 선 연두색 개체, 3은 커스텀 탄, 4는 그 밖의 대상이다. 이 값은 대상 획득 때만 바뀐다. 실제 근접 공격은 경비병의 `entityHitEntity`와 상대가 입은 `entityAttack` 피해 2로 확인했다.

`routes` 8~10에서 자동 사격 후 `entitySpawn` 구독자가 원래 청록색이던 `owner`를 연두색으로 바꿨다. 모두 명중 시 `source`와 `owner`가 연두색이었다. `damagingProjectile`은 세 경우 모두 탄이었고, `damagingEntity`는 아래 실제 근접 피해를 받은 상대와 일치했다.

| 시행 | 런타임 ID | 명중 틱 | 획득 값 | 첫 근접 피해 |
| --- | --- | ---: | ---: | --- |
| 8 | snowball | 28035 | 1 | 28077 청록색 |
| 9 | 없음 | 28141 | 3 | 28171 탄 |
| 10 | arrow | 28237 | 2 | 28272 연두색 |

`events` 2~4에서 일반 탄을 그대로 날리면 경비병은 벽까지 따라갔다. `events` 5~6과 `routes` 9는 실제 명중 후 살아 있는 탄만 옆으로 옮겨 속도를 0으로 만들었다. 경비병은 그 위치로 와서 탄을 때렸다. `events` 10·13·29·32처럼 탄을 지울 때 사수로 전환되지 않았다. `events` 6, `routes` 21의 `old`는 형식이 같은 대조군으로 `isolated_physics: false`만 더했다.

`routes` 4~7·18·20의 눈덩이 런타임은 스크립트 발사 때 청록색을 `source`로 주고도 경비병에게 반격을 유발하지 않았다. 사수를 같은 종류로 맞추거나, `shoot` 직후에 소유자를 설정하거나, 다음 틱에 다시 지정하고 쏴도 마찬가지였다. `routes` 2·17·19의 자동 사격은 청록색이 근접 공격을 받았다. `events` 26, `routes` 11~13은 화살 런타임에서 소유자를 바꾸거나 비워 대조했다.

`events` 19에서 실제 화염구는 Y 63.5에 생겨 바닥을 맞혔다. `routes` 14·15에서 사수를 높인 뒤 첫 피해 원인은 `projectile`, 귀속은 청록색이었다. 이어지는 `entityExplosion`의 귀속은 탄이었다. 경비병이 밀려나 100틱 안에는 사수를 때리지 못했다. 길게 관찰한 `routes` 28은 119틱에 청록색을 때렸다. 커스텀 `ball`의 화염 피해와 바닐라 화염구의 폭발 피해는 별개다. 이 실험은 로컬의 특정 몹 조합에 한정된다.
