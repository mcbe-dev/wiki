# 물리·전투 재구현 모델 및 실측 키트 (`bds-physics-and-combat/`)

Windows Bedrock Dedicated Server(BDS) `1.26.71.1` 정적 바이너리 판독 결과를 IEEE-754 `float32` 연산과 65,536-엔트리 사인 LUT 기준으로 그대로 옮긴 `rebuilt` 파이썬 모델, 단위 테스트, 그리고 추후 인게임 실측으로 `observed`로 승격하기 위한 `@minecraft/server` 관찰 스크립트를 담은 폴더다.

## 대상 빌드

- 제품: Minecraft Bedrock Dedicated Server (Windows) `1.26.71.1`
- 실행 파일: `bedrock_server.exe` (`244,324,208` bytes)
- SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- 참조 클라이언트(정적 교차 검증, 읽기 전용): `Minecraft.Windows.exe` `1.26.71.1` (`8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`)

## 관련 문서

- 위키 문서:
  - [knockback-and-combat.mdx](../../docs/server/knockback-and-combat.mdx)
  - [movement-and-fluid-physics.mdx](../../docs/server/movement-and-fluid-physics.mdx)
- 정적 바이너리 노트:
  - [bds-1-26-71-knockback-and-combat.md](../../native-notes/bds-1-26-71-knockback-and-combat.md)
  - [bds-1-26-71-movement-and-elytra.md](../../native-notes/bds-1-26-71-movement-and-elytra.md)
  - [bds-1-26-71-swimming-and-fluids.md](../../native-notes/bds-1-26-71-swimming-and-fluids.md)
  - [bds-1-26-71-physics-combat-gaps.md](../../native-notes/bds-1-26-71-physics-combat-gaps.md)
  - [bds-1-26-71-causal-chains-combat.md](../../native-notes/bds-1-26-71-causal-chains-combat.md)
  - [bds-1-26-71-causal-chains-physics.md](../../native-notes/bds-1-26-71-causal-chains-physics.md)

## 검증 상태 (`rebuilt` vs `observed`)

| 항목 | 상태 | 비고 |
| --- | --- | --- |
| `knockback_model.py` (`Mob::knockback`, `getScaledKnockbackForce`, `extra_knockback_approach`, 투사체·폭발·무적 틱·치명타 9게이트) | `rebuilt` | 정적 판독(`{code}`) 기반 파이썬 재구현 완료, 단위 테스트 통과 |
| `movement_swim_elytra_model.py` (중력·항력·점프·마찰·낙하·엘리트라·폭죽·수영·Depth Strider·유체 흐름·버블 칼럼·Respiration·립타이드) | `rebuilt` | 정적 판독(`{code}`) 기반 파이썬 재구현 완료, 단위 테스트 통과 |
| 라이브 게임/BDS 실측 (`>= 100` 샘플) | **대기(PENDING)** | 인게임 관찰 미실행 — `probe-script.js`로 추후 `rebuilt` → `observed` 승격 필요 |

> [!NOTE]
> 이 폴더의 모든 파이썬 모델은 정적 바이너리 분석에서 확인된 공식·상수(`{code}`)를 재구현한 `rebuilt` 산출물이며, 아직 실제 실행 중인 BDS/클라이언트 프로세스에서 측정(`observed`)하지 않았다.

## 포함된 파일

| 파일 | 역할 |
| --- | --- |
| [knockback_model.py](./knockback_model.py) | `Mob::knockback`, `Player::knockback`, `getScaledKnockbackForce`, `ReapplyDefault`/`MultiplyReduced`, `scale_with_damage`, 영벡터 폴백, `[-128, 128]` 수평 클램프, `1.2f` 수직 배율+캡, `0x0c * 1.15f` 인챈트, `+1.0f` 스프린트, `Punch * 1.6f`, `ProjectileComponent` 기본값/바닐라 JSON, `FishingHook::pullInEntity` 이중 `sqrtss`, `Explosion::explode`/`getSeenPercent`, `Player::isBlocking` `5`틱 지연, 방패 전체 인과 체인(`100`틱 도끼 무력화, 반동 `{0.6,0.6,0.4,0.5}`, 내구도 `floor(dmg)+1`, 관통 우회), 저항(`11`, `amp>3 => 0`), 갑옷/헬멧 `0.75×`, `invulnerableTime=10`/`lastHurt` 델타 덮어쓰기+`Mob::knockback` 재호출, `0`피해 넉백 게이트(`cause 5/29` 제외), 9게이트 치명타 `1.5f` 재구현 |
| [movement_swim_elytra_model.py](./movement_swim_elytra_model.py) | 중력/항력, `LevitateSystem`, `SneakingSystem`, `ItemUseSlowdownSystem`(`0.35f`), 점프/`jumpDelay=10`, 마찰/가속 세제곱(`0.546000063f / drag`), `Soul Speed`(`op=0, operand=2`), `stuckInBlock`(`web`, `Weaving (33)` `(0.5,0.25,0.5)`, `powder_snow`, `sweet_berry_bush`), `calculateFallDamage`(`3.0f`+점프 강화)/`onFallOn` 블록·반발 계수/EPF, 겉날개 벽 충돌 `(oldH-newH)*10-3`, `GlideMoveSystem`+폭죽 부스트·`ElytraFlightTimeTicksComponent` `20`틱 주기, `SwimTriggerSystem`/`SwimControlSystem`, Depth Strider, 용암 항력 `0.5f`, 물/용암 흐름(`0.014f`/`0.0035f`)·틱 지연(`5`/`30`/`10`), 거품 기둥, 수중×공중 채굴 `0.04×`+친수성(`8`) 우회, Respiration 확률, 거북 등딱지 `200`틱, 립타이드, `ReplayStatePolicy` 상수 재구현 |
| [test_models.py](./test_models.py) | 경계값·영벡터·음수·캡/클램프·레벨 `0..3`·피치 `-90..+90` 스윕·표면/잠수 버블 칼럼·무적 틱 델타 및 넉백 재호출·저항 `11`·방패 `100`틱 무력화·`Weaving (33)`·`Soul Speed` `op=0`·수중×공중 채굴 `0.04×`·겉날개 벽 충돌을 검증하는 189개 단위 테스트 |
| [probe-script.js](./probe-script.js) | `@minecraft/server` 라이브 관찰 스크립트(틱별 위치·속도·회전·낙하 거리·수영·활강 상태 및 `entityHurt` 이벤트 JSONL 로깅, `[PHYSICS_PROBE] ` 접두어) |

## 단위 테스트 실행

```powershell
python -B -X utf8 trials\bds-physics-and-combat\test_models.py
```

실행 결과(`Python 3.13.7`, 종료 코드 `0`):

```text
Ran 189 tests in 0.009s

OK
```

## 인게임 실측 절차 (`rebuilt` → `observed`)

1. 일회용 테스트 월드의 Behavior Pack에 [probe-script.js](./probe-script.js)를 연결한다(`@minecraft/server`).
2. 다음 시나리오를 수행해 `[PHYSICS_PROBE] ` 접두어 JSONL 로그를 **최소 100샘플 이상** 수집한다(스크립트 기본 상한 `2000`샘플).
   - 기본 블록/얼음/푸른 얼음/영혼 모래/꿀 블록 위 걷기·스프린트·점프
   - 수영 진입/유지/이탈(표면·잠수), Depth Strider `0..3`, 영혼 모래/마그마 버블 칼럼
   - 엘리트라 활강 + 폭죽 부스트(Flight `1..3`), 립타이드 `1..3`
   - 근접 타격(일반·스프린트·Knockback I/II·치명타), Punch 화살, TNT/돌풍구 폭발
3. 수집된 JSONL 로그의 틱 간 속도 변화량(`vel[t+1] - vel[t]`)과 `hurt` 이벤트를 `knockback_model.py` / `movement_swim_elytra_model.py` 예측값과 대조해 오차 허용 범위 내 일치 시 상태를 `observed`로 승격한다.
