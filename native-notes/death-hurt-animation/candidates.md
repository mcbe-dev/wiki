# 사망·피격 애니메이션과 붉은 효과: 해법 후보 (탐색)

위키 사이트에 싣기 전의 탐색 결과다. 아래 후보는 대부분 **아직 게임에서 재지 않았다**. 실측(정보 검증)과 바이너리 리버싱 갈래가 이 목록을 받아 확정하거나 버린다. 확정된 것만 사이트 페이지(`docs/content/entities.mdx` 사망 연출 절, `docs/rendering/render-controllers.mdx` 색과 틴트 절)로 옮긴다.

- 조사일: 2026-12-19
- 근거 자료: Mojang `bedrock-samples` 1.26.70.3(2026-12-08 커밋)의 바닐라 RP·BP와 JSON 스키마, 같은 저장소의 `Molang.html`, Microsoft Learn 엔티티 문서, Bedrock Wiki(wiki.bedrock.dev) `visuals/death-animations`, `visuals/custom-hurt-animations`, Mojira, minecraft.wiki의 Bedrock 엔티티 메타데이터 표, 이 위키의 기존 실측 기록
- 표기: `{바닐라}` 바닐라 팩에서 쓰는 형태, `{문서}` 공식·커뮤니티 문서, `{위키 실측}` 이 위키에 이미 있는 실측, `{가설}` 근거가 간접적인 추정

## 0. 풀려는 문제

| 문제 | 지금 쓰는 편법 | 바라는 것 |
| --- | --- | --- |
| 사망 시 모델이 옆으로 90도 눕는다 | 1초 안에 끝나는 사망 애니메이션에 역회전을 넣는다 | 기울기 없이 원하는 연출 |
| 사망 1초(20틱) 뒤 엔티티가 사라진다 | 연출을 1초 안에 맞춘다 | 1초보다 긴 사망 연출 |
| 커스텀 엔티티에서 `query.hurt_time`이 늘 0이다 | 서버에서 체력 감소를 감지해 속성을 바꾸고 애니메이션이 속성을 읽는다 | 클라이언트가 피격을 바로 아는 신호 |
| 피격·사망 때 몸이 빨개진다 | (해당 없음) | 끄기, 색 바꾸기, 피격과 사망을 따로, 길이 조절 |

## 1. 바닐라 팩에서 찾은 사실

1. **`query.hurt_time`을 쓰는 바닐라 엔티티는 광산 수레 계열과 워든뿐이다** `{바닐라}`. 광산 수레 6종(기본, 상자, 호퍼, TNT, 명령 블록과 v1.0 사본)이 `pre_animation`에서 `variable.hurt = query.hurt_time - query.frame_alpha;`를 두고 흔들림 애니메이션에 `query.hurt_direction`, `query.structural_integrity`와 함께 쓴다. 워든은 심장 렌더 컨트롤러 `color.a`에 `query.hurt_time > 0 ? 0.2 : variable.heart_alpha`를 쓴다.
2. **Bedrock 엔티티 메타데이터에 `Hurt Time`(11, int)과 `Hurt Direction`(12, int)이 있다** `{문서}`(minecraft.wiki, wiki.vg 병합 표). 광산 수레·보트 같은 탈것의 "맞으면 흔들림"이 이 두 값과 `structural_integrity`를 쓴다. 그래서 `query.hurt_time`은 생물의 피격 시간이 아니라 이 동기화 메타데이터를 읽고, 서버가 이 값을 채우는 액터(탈것 등)에서만 0이 아닐 가능성이 크다 `{가설}`. Mojira MCPE-184179(1.21.2, BP 애니메이션 컨트롤러에서 늘 0)도 같은 증상이다(미확인 상태로 남음).
3. **워든 RP는 `animation.warden.hurt`와 `controller.animation.warden.hurt`를 이름만 걸어 두고 정의 파일이 없다** `{바닐라}`(1.26.70.3). 워든 피격 애니메이션 자체는 바닐라에도 없다.
4. **갑옷 거치대는 `variable.armor_stand.hurt_time`이라는 별도 변수를 쓴다** `{바닐라}`. RP는 `initialize`에서 0으로만 두고 애니메이션 컨트롤러가 `(variable.armor_stand.hurt_time - query.frame_alpha) > 0`을 읽는다. 값을 채우는 쪽은 엔진으로 보인다 `{가설}`.
5. **`is_hurt_color`와 `overlay_color`의 각 채널은 Molang 식이고 `this`로 엔진 기본값을 남길 수 있다** `{바닐라}`. 엔더 드래곤 `death_pre_pass` 컨트롤러는 `"is_hurt_color": {"r": "this", "g": "this", "b": "this", "a": "query.death_ticks > 1.0 ? variable.death_alpha : this"}`로 사망 200틱 동안 붉은 채널을 분해(dissolve) 페이드에 쓴다. 망토는 `is_hurt_color` 네 채널을 0으로 둬 끈다. 위더는 `overlay_color`에서 `variable.is_invulnerable ? query.overlay_alpha : this`를 쓴다.
6. **`query.death_ticks`는 바닐라 RP에서 엔더 드래곤만 쓴다** `{바닐라}`. `variable.death_alpha = (1.0 - (query.death_ticks + query.frame_alpha) / variable.death_effect_duration) * 2.0 + 0.3`처럼 `frame_alpha`를 더해 프레임 사이를 보간한다. 드래곤은 렌더 컨트롤러 3개를 `query.death_ticks > 1.0` 조건으로 바꿔 끼운다.
7. **`query.health`는 RP에서 읽힌다** `{바닐라}`. 철 골렘 렌더 컨트롤러가 `Array.cracks[math.clamp(query.health / 25, 0, 3)]`로 금 간 텍스처를 고른다.
8. **크리킹은 바닐라 사망을 쓰지 않는 "가짜 사망"을 한다** `{바닐라}`. 체력 1, `damage_sensor`가 플레이어 피해에 `"deals_damage": "no_but_side_effects_apply"`와 이벤트를 주고, `client_sync` enum 속성 `minecraft:creaking_state`(`twitching`, `crumbling` 등)를 바꾼다. `twitching` 그룹의 `behavior.timer_flag_1`(2.25초)이 끝나면 `minecraft:crumble` 이벤트가 `minecraft:crumbling` 그룹(`minecraft:instant_despawn`)을 더한다. RP는 `query.property('minecraft:creaking_state')`로 경련 애니메이션과 눈 발광을 돌린다. 맞을 때 흔들림도 `client_sync` int 속성 `minecraft:creaking_swaying_ticks`(0~6)가 `> 0`일 때 재생한다. 즉 사용자가 지금 쓰는 "속성으로 피격 전달"은 바닐라도 쓰는 방식이다.
9. **`query.overlay_alpha`는 문서상 폐기(DEPRECATED) 표시지만 1.26.70.3 바닐라 위더가 아직 쓴다** `{문서}{바닐라}`. 무엇을 돌려주는지는 문서에 없다.
10. **`minecraft:spawn_on_death`(엔티티 format 1.26.20+)가 생겼다** `{문서}`. 죽을 때 `entity_to_spawn`(기본 자기 자신)을 `spawn_amount`만큼, `filters` 조건으로 스폰하며 `inherit_parent_name` 기본 true다. 26.20.26 프리뷰에서 `filters`가 추가됐다.
11. **`minecraft:on_death` 트리거는 바닐라에서 엔더 드래곤만 쓴다** `{바닐라}`(`minecraft:start_death` 이벤트로 `behavior.dragondeath`를 붙임). 커스텀 엔티티에서 발동하는지는 모른다.

## 2. 피격 신호 후보 (`hurt_time` 대신)

| ID | 후보 | 원리 | 근거 | 확인 방법 |
| --- | --- | --- | --- | --- |
| H1 | 클라이언트에서 체력 감소 감지 | RP `pre_animation`에서 `v.hp_prev`와 `query.health`를 비교해 줄면 `v.hurt_t = query.life_time`을 기록한다. 서버 속성, 스크립트가 필요 없다 | 사실 7 | 커스텀 엔티티에서 `q.health`가 피해마다 몇 틱 안에 바뀌는지, 회복(증가)과 구분되는지, 멀리 있거나 다시 로드된 엔티티의 첫 프레임 값(오탐), 여러 플레이어가 같은 값을 보는지 |
| H2 | `playAnimation`으로 피격 애니메이션 직접 재생 | `world.afterEvents.entityHurt`에서 `hurtEntity.playAnimation("animation.ns.hurt", { controller: "ns_hurt", blendOutTime: 0.1 })`. 같은 `controller` 이름은 이전 재생을 취소하므로 연타 때 처음부터 다시 돈다. 속성 정의가 필요 없다 | `{위키 실측}` `content-rendering-claims.mdx` 272~275행(컨트롤러 이름, 종료식, 소환 직후 지연) | 피격 틱과 재생 시작 지연, 연타 재시작, 플레이어 대상 동작, 사망하는 피해에서도 재생되는지 |
| H3 | BP만으로 H2 | `damage_sensor` 트리거 `on_damage` 이벤트에 `queue_command`로 `playanimation @s animation.ns.hurt ns_hurt 0.1`. 스크립트가 없다 | `/playanimation` `{위키 실측}`, `queue_command`는 이벤트에서 동작 | 이벤트가 피해 적용 전에 돌아 체력과 어긋나는지, 무적 시간 중 피해에도 발동하는지 |
| H4 | 클라이언트 변수 주입 | H2의 `stopExpression`에 `"v.hurt_t = q.life_time; v.hurt_amt = 3; v.hurt_yaw = 90; return 0;"`처럼 넣어 피격 시각, 피해량, 방향을 클라이언트 변수로 보낸다. 애니메이션 컨트롤러는 `q.life_time - v.hurt_t < 0.5`로 연출한다 | `{위키 실측}` `scripting/world-and-dimensions.mdx` "Molang 변수 주입" | 커스텀 엔티티(플레이어 아님)에서도 주입되는지, 주입 변수가 다른 애니메이션·렌더 컨트롤러에서 읽히는지 |
| H5 | 탈것 런타임 id로 `hurt_time` 받기 | `runtime_identifier`를 광산 수레·보트로 두면 서버가 메타데이터 11을 채울 수 있다 | 사실 1, 2 | 값이 채워지는지와 함께 탈것 하드코딩 부작용(파괴 방식, 탑승, 아이템 드롭). 부작용이 커서 실용성은 낮게 본다 |
| H6 | `query.overlay_alpha` | 폐기 표시된 이 쿼리가 현재 피격 오버레이 알파를 돌려준다면 클라이언트가 피격 창을 바로 안다 | 사실 9 | 커스텀 엔티티 RP에서 피격 전후 값을 기록(예: `v.o = q.overlay_alpha`를 위치에 반영해 눈으로 확인). 경고 로그 유무 |
| H7 | 피해 없는 피격 연출 | `"deals_damage": "no_but_side_effects_apply"`가 체력은 그대로 두고 붉은 플래시·넉백·소리를 남긴다면 커스텀 체력 시스템에서도 바닐라 피격 연출을 쓸 수 있다 | 사실 8, `{위키 실측}` `client-1-26-70-findings.md`(체력 유지, `applyDamage` true, `entityHurt` 없음) | 이때 붉은 플래시, 피격음, 넉백, 무적 시간이 생기는지 눈으로 확인 |

판단: 스크립트를 쓸 수 있으면 **H2+H4**가 현재 편법(속성 왕복)보다 간단하고 속성 개수를 쓰지 않는다. 스크립트 없이 RP만으로는 **H1**이 가장 유력하다. 둘 다 실측 전이다.

## 3. 사망 기울기(90도) 후보

| ID | 후보 | 원리 | 근거 | 확인 방법 |
| --- | --- | --- | --- | --- |
| D1 | 역회전을 `death_ticks` 기준으로 | 지금 쓰는 역회전을 `q.anim_time`이 아니라 엔진 시계에 맞춘다. 루트 본(피벗 `[0,0,0]`)에 `"rotation": [0, 0, "math.min(math.sqrt(math.max(0, q.death_ticks + q.frame_alpha - 1) / 20 * 1.6), 1) * -90"]`처럼 둔다. 바닐라 드래곤이 `death_ticks + frame_alpha`를 쓰는 방식이다 | 사실 6, Bedrock Wiki 식 `Math.min(Math.sqrt(Math.max(0, q.anim_time * 20 - 0.5) / 20 * 1.6), 1) * -90`(상수 -0.5는 경험값) | 커스텀 엔티티에서 `q.death_ticks`가 0이 아닌지, 프레임별 기울기를 잡아 식의 상수(−1, 1.6)와 부호가 맞는지. 맞으면 사망 연출을 1초 안에서 자유롭게 쓸 수 있다 |
| D2 | 가짜 사망(크리킹 방식) | `damage_sensor`에서 `"on_damage": {"filters": {"test": "has_damage", "value": "fatal"}, "event": "ns:start_dying"}`, `"deals_damage": "no"`. 이벤트가 `client_sync` 속성 `ns:dying`을 켜고 이동·AI 그룹을 빼며 `minecraft:timer`(원하는 길이) 끝에 `minecraft:instant_despawn` 그룹을 더한다. 엔진 사망 자체가 없으므로 기울기, 20틱 제한, 사망 붉은 효과가 모두 없다 | 사실 8, Bedrock Wiki `death-animations`의 damage_sensor + instant_despawn 방법 | 잃는 것을 채우는 방법: 루트는 `/loot spawn ~ ~ ~ kill @s`(엔티티 루트 테이블 사용) 또는 `minecraft:spawn_entity`, 경험치는 `xp_orb` 소환, 사망 메시지는 `world.sendMessage`, 처치 판정은 스크립트. `/kill`은 `damage_sensor`로 막히지 않는다(`{위키 실측}` entities.mdx 255행)는 점, 스크립트 `beforeEvents.entityHurt` 취소는 `/kill`을 막는다(events.mdx 245행)는 점을 함께 확인 |
| D3 | 사망 시 "시체" 엔티티 | 원본에 `minecraft:spawn_on_death`로 `ns:x_corpse`를 스폰하고, 원본은 렌더 컨트롤러에서 `!q.is_alive`일 때 빈 지오메트리로 숨긴다. 시체가 긴 사망 애니메이션을 돌린 뒤 타이머로 `instant_despawn`. 원본은 진짜로 죽으므로 루트, 경험치, 사망 메시지, `entityDie`가 그대로다 | 사실 10, 렌더 컨트롤러 조건부 지오메트리 `{위키 실측}` | 시체가 원본의 방향(yaw), 위치, 크기를 물려받는지(안 받으면 스크립트 `entityDie`에서 시체를 직접 소환하고 `setRotation`), 원본이 숨겨지는 첫 프레임에 깜빡임이 없는지, `entity_to_spawn`에 `ns:x<ns:event>` 같은 스폰 이벤트 문법이 되는지 |
| D4 | 스크립트판 D3 | `world.afterEvents.entityDie`에서 같은 위치·방향으로 시체를 `spawnEntity`하고 `setProperty`로 변형을 옮긴다 | `entityDie` 이벤트 `{위키 실측}` | 사망 틱과 소환 틱 사이 공백(원본 숨김 시점과 맞추기) |
| D5 | 사망 뒤 변신 | Bedrock Wiki가 소개하는 `!q.is_alive`에서 `minecraft:transformation` 그룹 추가 | `{문서}` Bedrock Wiki `death-animations`의 transformation 방법 | 이미 죽은 엔티티에 이벤트가 적용되는지가 의문. D3가 되면 우선순위 낮음 |
| D6 | 기울지 않는 런타임 id | 엔더 드래곤은 기울지 않고 200틱 동안 죽는다. 기울기가 액터 종류별 분기라면 그 분기를 타는 런타임 id가 후보다 | 사실 6, 11 | 리버싱 R2로 분기 조건을 먼저 본다. 드래곤 런타임 id는 보스 바, 엔드 처리 같은 부작용이 커서 실용성은 낮게 본다 |

## 4. 1초 뒤 사라짐 후보

- 엔진이 사망 20틱 뒤에 제거한다고 본다(Java와 같은 구조로 추정) `{가설}`. `q.death_ticks` 최댓값을 기록하면 확인된다.
- 길게 만드는 실용 경로는 D2(엔진 사망을 피함)와 D3·D4(진짜 사망 + 시체)다. D3·D4가 바닐라 사망의 부수 효과를 모두 남기므로 먼저 시험한다.
- `health.min`으로 죽지 않게 하는 방법은 `min`에 닿은 뒤 영구 무적이 되는 버그 보고가 있어(`{위키 실측}` entities.mdx 256행) D2의 `damage_sensor`나 스크립트 취소를 우선한다.

## 5. 붉은 효과(피격·사망) 후보

| ID | 후보 | 원리 | 근거 | 확인 방법 |
| --- | --- | --- | --- | --- |
| R1 | 끄기 | 모든 렌더 컨트롤러에 `"is_hurt_color": {"r": 0, "g": 0, "b": 0, "a": 0}` | 사실 5(망토), `{위키}` render-controllers.mdx 177행 | 이미 알려진 방법. 컨트롤러가 여러 개면 각 컨트롤러에 넣는다 |
| R2 | 피격과 사망을 나눠 다르게 | 채널 식에서 `q.is_alive`나 `q.death_ticks`로 가른다. 예: `"a": "q.is_alive ? this : 0.0"`(피격만 남기고 사망 붉은색 끔), `"r": "q.is_alive ? this : 0.2"`(사망 때 다른 색) | 사실 5(드래곤의 `query.death_ticks > 1.0 ? ... : this`) | 사망 중에 `is_hurt_color`가 평가되는지는 드래곤이 보여 주지만 커스텀 엔티티에서 사망 20틱 내내 붉은지 확인 |
| R3 | 색과 페이드 | 채널 식에 시간식을 넣는다. 예: `"a": "math.clamp(1 - (q.life_time - v.hurt_t) * 2, 0, 1) * 0.6"`(H1·H4의 `v.hurt_t`) | 사실 5 | 엔진이 붉은 효과를 켜 두는 창의 길이(그 밖에서는 이 식이 쓰이지 않음)를 잰다 |
| R4 | 엔진 창과 무관한 직접 플래시 | `is_hurt_color`의 `a`를 0으로 끄고 `overlay_color`를 H1~H4 신호로 구동한다. 길이, 색, 깜빡임 횟수를 마음대로 정한다 | `{위키 실측}` render-controllers.mdx 175~178행(`overlay_color`를 속성·`pre_animation` 변수로 구동) | `overlay_color`와 엔진 붉은색이 동시에 걸릴 때 섞이는 방식 |
| R5 | 머티리얼 조건 | 붉은 오버레이는 머티리얼의 `USE_OVERLAY` 정의에 달렸다. 커스텀 머티리얼에서 붉은색이 안 보이거나 반투명 파트만 다르게 보일 수 있다 | `{위키}` materials-and-shaders.mdx 292행, Mojira MCPE-217781(여러 렌더 컨트롤러 + `is_hurt_color` 크래시, 1.21.90.21 프리뷰에서 수정) | `entity_alphatest`, `entity_alphablend`, `entity_emissive` 등에서 R2~R4가 같은지 |
| R6 | 불 붙음 틴트 | 별도 필드 `on_fire_color`로 같은 방식 | `{위키}` render-controllers.mdx 177행 | R2 식이 그대로 통하는지 |

판단: **R2와 R4 조합**이 가장 넓게 쓸 만하다. 엔진 붉은색은 사망 때만 끄거나 전부 끄고, 피격 플래시는 직접 그린다.

## 6. 실측 갈래에 넘길 시험 목록

모두 Windows 1.26.70.3 이상, 실험 토글 없이. 커스텀 엔티티 `ns:probe`(사람형 지오메트리, 루트 본 피벗 `[0,0,0]`) 하나로 돈다.

1. `q.hurt_time`, `q.hurt_direction`, `q.overlay_alpha`, `q.health`, `q.death_ticks`, `q.is_alive`를 피격 전·피격 직후·사망 중에 기록한다(값을 본 높이·크기로 옮겨 화면으로 읽거나 `debug_output`).
2. H1: 체력 감소 감지 변수의 첫 반응 프레임과 오탐(재로드, 시야 밖에서 들어올 때).
3. H2·H3·H4: `playAnimation`과 `/playanimation`의 피격 틱 대비 지연, 연타 재시작, 변수 주입.
4. H7: `no_but_side_effects_apply` 때 붉은 플래시·소리·넉백.
5. D1: 사망 중 프레임별 캡처로 엔진 기울기 곡선과 역회전식의 잔차.
6. D3: `spawn_on_death` 시체의 방향·위치 상속, 원본 숨김 깜빡임.
7. D2: 가짜 사망에서 `/loot spawn ~ ~ ~ kill @s`, 경험치, `/kill` 대응.
8. R2·R3: 사망 중 `is_hurt_color` 평가 여부와 엔진 붉은 창 길이(틱).

## 7. 리버싱 갈래에 넘길 질문

- R1: `query.hurt_time`과 `query.hurt_direction`이 읽는 원천. 메타데이터 11·12인지, 그 값을 쓰는 서버 코드가 어떤 액터 종류에서만 도는지.
- R2: 사망 기울기를 적용하는 함수, 각도 식(상수 20, 1.6, 90), 기울기를 건너뛰는 액터 종류 분기(드래곤 등)와 그 조건이 JSON으로 바뀌는지.
- R3: 사망 후 제거까지의 틱 상수(20)와 이를 바꾸는 컴포넌트·런타임 id가 있는지.
- R4: 붉은 오버레이를 켜는 조건(클라이언트 피격 시간 > 0 또는 사망 중)과 지속 틱, `is_hurt_color` 기본값.
- R5: `query.overlay_alpha`의 구현(무엇을 반환하는지).
- R6: `minecraft:spawn_on_death`가 스폰한 엔티티에 넘기는 값(위치, 회전, 이름, 변형).
- R7: `variable.armor_stand.hurt_time`처럼 엔진이 채우는 공개 변수가 다른 액터에도 있는지.

## 출처

- Mojang bedrock-samples 1.26.70.3: `resource_pack/entity/minecart.entity.json`, `render_controllers/warden.render_controllers.json`, `entity/warden.entity.json`, `entity/armor_stand.entity.json`, `animation_controllers/armor_stand.animation_controllers.json`, `render_controllers/ender_dragon.render_controllers.json`, `entity/ender_dragon.entity.json`, `render_controllers/cape.render_controllers.json`, `render_controllers/wither_boss.render_controllers.json`, `render_controllers/iron_golem.render_controllers.json`, `entity/creaking.entity.json`, `behavior_pack/entities/creaking.json`, `behavior_pack/entities/ender_dragon.json`, `metadata/json_schemas/server/entity/1.26.20/minecraft_spawn_on_death.json`
- Molang 문서: https://mojang.github.io/bedrock-samples/Molang.html (`query.hurt_time`, `query.death_ticks`, `query.overlay_alpha`)
- Bedrock Wiki: https://wiki.bedrock.dev/visuals/death-animations , https://wiki.bedrock.dev/visuals/custom-hurt-animations
- 메타데이터 표: https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Bedrock_entity_metadata
- Mojira: https://bugs.mojang.com/browse/MCPE-184179 , https://mojira.dev/MCPE-217781
- 26.20.26 프리뷰 노트: https://feedback.minecraft.net/hc/en-us/articles/44927450403725-Minecraft-Beta-Preview-26-20-26
