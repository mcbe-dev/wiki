# Aimline · 사격 대상, 탄 교체, 횡류

Windows Release 1.26.71.1 x64. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`.
REA inspect-pe-resources `ev_65ee380ecf2598b6d80ffec80ac5cd108ab164d1ddac4ac879e98c8c812923eb`. 아래 주소는 정적 VA(이미지 기준 0x140000000). 리터럴의 RIP 상대 참조, .pdata 함수 범위, Capstone 명령을 대조했다. [월드 기록](../../trials/addon-runtime/results/aimline.json)의 상대 틱은 별도 측정이다.

## 획득 후보와 사격 중단

`1442e85da`에서 지정 슬롯의 아이템을 검사한다는 설명을 참조하고 `1442e862c`에서 `150835dbd`의 has_equipment를 읽는다. `1442e863a`에서 같은 문자열의 +5 지점부터 겹쳐 읽는다. `144558dd0` 범위에서 `144558e6a` nearest_attackable_target, `14455ad50` must_see, `14455b2f7` entity_types, `14455b93c` reselect_targets, `14455c1ca` scan_interval을 참조한다. reselect_targets 뒤 `14455b94b`에서 edx=0x30으로 `14455f760` 호출. 이 등록 코드만으로 기존 표적을 잊는 시점을 결정할 수 없다. 획득 이벤트와 발사 및 충돌 시계를 따로 비교한다.

## 생성된 탄에서 발사자 찾기

`1440e9023` projectiles, `1440e9076` minecraft:shooter는 문자열 참조다. 배열의 순환 정책을 뜻하지 않는다. Script 바인딩에서 `14ce9fe9e` EntitySpawnAfterEvent, `14cea005d` entity, `14cea0177`에서 참조한 테이블 `15073e4d0+8`은 `14ceee5b0`으로 이어진다. EntityProjectileComponent(`15083518f`)의 참조 `14bd50418`에 이어 `14bd50989`에서 owner(`150875ef5`)를 참조한다. `14bd50abc` 및 `14bd50b66`의 두 테이블 `1506fbb40+8`, `1506fbb70+8`은 각각 `14bdad970`, `14bdae900`을 가리킨다. 생성 알림 때 owner가 이미 존재하는지는 테스트 포탑에서 직접 확인했다.

## 물속 감속과 횡방향 이동

투사체 판독부의 inertia(`14423bfe8`)와 liquid_inertia(`14423c017`, 문자열 `150949061`)는 서로 다른 float다. 전자는 `150401504`의 0.99를 기본값으로 사용해 `140002120`를 부르고 `14423c00a`에서 +0x38에 저장한다. 후자는 `14423c024`에서 `150338874`의 0.6을 읽어 `14423c02f`에서 같은 함수를 부른 뒤 `14423c039`에서 +0x3c에 저장한다. `14423c28f`의 +0x211, `14423c29e`의 isolated_physics와 `14423c2a5`의 r9b=1은 `144035760` 호출 쪽이다. `1440d8730`은 stick_in_ground 리터럴 참조다. 수로에서 잰 횡속도 변화량을 모든 물 블록에 적용되는 네이티브 상수로 해석하지 않는다.
