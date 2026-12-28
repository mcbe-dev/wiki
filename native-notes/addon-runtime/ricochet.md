# 벽 반사에 쓰는 투사체 접촉과 재발사

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#ricochet)

## 블록 접촉 이벤트의 복사본

`14D2DF980`의 14D2DF9DB에서 `projectileHitBlock`을 등록한다. `14CEBD860`의 14CEBD8D9에서 `ProjectileHitBlockAfterEvent` 이름을 구성하고 아래 항목을 나눠 넣는다. 표 주소의 +8을 따라갔다.

| 필드 | 이름 참조 | 표 | 처리 함수와 읽기 위치 |
| --- | --- | --- | --- |
| location | 14CEBDDB7 | 15073F3B0 | 14CF1ACB0 안의 14CF1AF2C·AF33에서 +20·+28 |
| hitVector | 14CEBE0E3 | 15073F3E0 | 14CF1B0F0 안의 14CF1B36C·B373에서 +2C·+34 |
| source | 14CEBE422 | 15073F410 | 14CF1B530 |
| projectile | 14CEBE75C | 15073F440 | 14CF1BB30 |
| getBlockHit | 14CEBEA93 | 15073F470 | 14CF1C100 안의 14CF1C284~C2E1에서 +98~+C8 |

주소와 오프셋은 16진수다. 두 벡터는 이벤트에 저장된 서로 다른 12바이트를 돌려준다. 이때 `getVelocity()`를 다시 호출하지 않는다. `hitVector`의 길이가 1에 가깝다는 결론은 실측한 여섯 면의 값으로 한정한다. `remove_on_hit`에서 이미 사라진 투사체의 위치와 소유자를 읽다가 실패해도 이벤트가 가진 위치·방향·출처를 얻은 사례가 있다.

## 반사 옵션

`14423B930`의 14423C07E에서 `should_bounce`를 읽는다. 14423C0ED의 0, 14423C11E의 1(`if_invulnerable`), 14423C5CC의 2(`if_no_damage_dealt`)가 정의 쪽 +1EF에 들어간다. 스키마 쪽 `14C7EC530`도 두 조건 이름(14C7ED2B3·14C7ED5BC)과 키(14C7EF37E)를 등록한다.

`EntityProjectileComponent`를 등록하는 `14BD50390`에서 14BD53808의 `shouldBounceOnHit`를 찾는다. 1506FBF60과 1506FBF90의 +8이 각각 14BDBFA10과 14BDC08D0이다. 14BDC0086에서 컴포넌트 +265에 한 바이트를 쓰고 14BDC0AF6의 비교와 setne로 0 이외를 true로 돌려준다. 이 불리언만으로 정의의 조건을 구별할 수 없다. 블록 접촉에서 진행 방향이 뒤집히는지는 별도로 검사했다.

## shoot의 방향과 크기

14BD54656의 `shoot` → 14BD548F8의 1506FC080 → +8의 `14BDC4B00`. 14BDC5106~5130에서 3개 성분의 제곱합에 제곱근을 취한다. 14BDC513C에서 작은 길이를 확인해 영벡터로 두거나 14BDC5152·515C에서 각 성분을 길이로 나눈다. 14BDC5183~518D에서 방향 주소(R8)와 길이(XMM3)를 함께 `144240D90`으로 전달한다. 진입 후 144240DDF가 XMM3을 XMM6으로 보존한다.

따라서 단위 방향을 그대로 전달한 실험과 저장한 속력을 다시 곱한 실험은 입력 길이부터 다르다. 재발사 직후 속도 성분이 모두 0인 경우도 있어 다음 틱 이동으로 대조했다. 충돌 시 속도 제한, 사수 귀속의 전체 내부 경로, BDS 바이너리까지 이 함수만으로 설명하지 않는다.
