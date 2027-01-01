# 실측·시험 키트 (`trials/`)

게임 실측용 팩 생성기, 관찰 스크립트, 재현 절차를 담은 폴더다. 각 폴더의 `README.md`에서 대상 빌드와 실행 방법을 확인한다.

| 폴더 | 설명 |
| --- | --- |
| [play-menu/](./play-menu/README.md) | 기존 시작 화면용 전역 서버 단축키와 월드 정렬 대조 시험 (Windows 1.26.71.1·Preview 1.27.0.22) |
| [addon-runtime/](./addon-runtime/README.md) | 동적 속성과 업데이트, 기계 회수, 상태별 블록 훅, 이벤트 취소와 구독, 서버 폼, 아이템 아이콘, 피처 룰과 청크의 비교 팩과 게임 기록(Windows 1.26.71.1) |
| [bds-physics-and-combat/](./bds-physics-and-combat/README.md) | Windows BDS `1.26.71.1` 넉백·전투·이동·수영·엘리트라·버블 칼럼·립타이드 `rebuilt` 파이썬 모델, 단위 테스트 **`189/189` 통과**(`test_models.py`), `@minecraft/server` 실측 프로브(인게임 관찰 대기) |
| [inventory-extension/](./inventory-extension/README.md) | `common.inventory_panel`에 `ext.root` 확장 패널을 붙이는 리소스 팩 실험 |
| [meridian-vault/](./meridian-vault/README.md) | Meridian Vault 필드 실측 관찰 스크립트(`observer.js`) 및 재현 절차 (Windows 1.26.71.1) |
| [pack-art/](./pack-art/README.md) | 텍스처·알파·트랙 대조용 팩 생성기 (`generate.py`, `alpha.py`, `tracks.py`, Windows 1.26.71.1) |
| [particle-contact/](./particle-contact/README.md) | 파티클 접촉·만료 대조용 팩 생성기 (`generate.py`, `shared.py`, `angle.py`) |
| [r101-160/](./r101-160/README.md) | Bedrock R101–R160 런타임 실측 키트 (Windows 1.26.71.1, 결과는 `native-notes/runtime-trials-1-26-71/`) |
| [r161-190/](./r161-190/README.md) | R161–R190 Vibrant Visuals 화면 필터 연구 키트 (결과는 `native-notes/runtime-trials-1-26-71/`) |
| [render-layers/](./render-layers/README.md) | Layer Lab 렌더 레이어 대조용 팩 생성기 (`generate.py`, `spin.py`, Windows 1.26.71.1) |
| [render-masks/](./render-masks/README.md) | 엔티티 마스크·스텐실 프로브 생성기 (`native-notes/render-masks/findings.md` 대응, Windows 1.26.71.1) |
| [server-join-and-chunks/](./server-join-and-chunks/README.md) | Windows BDS `1.26.71.1` **라이브 NetherNet 와이어 벤치마크**(`run-wire-probe.go`, `bds-1-26-71-wire-results.json` Suites A–F, `bds-1-26-71-packopt-results.json`: `PackOptimizerConfigPath` `brarchive`/`brpak`/`unpacked`·`server-build-radius-ratio` 스윕·`cdn_config.json` `reloadconfig` 라이브 증명, `bds-1-26-71-join-verify.json`: `client-throttle-*` `+0x1f4` 와이어 증명·`max-threads=2/4/8/16` 절벽·`snappy` vs `zlib` 1 MiB 팩 전송, `bds-1-26-71-next-level-opt.json`: `commands.json` `0 B` 델타·`vd=4/6/8/12` 고정 `51`청크·`compression-threshold=1..1024`·Go `2.49 MB` 버스트 압축 마이크로벤치, `bds-1-26-71-hidden-keys.json`: 숨겨진 키 16케이스·`enable-script=false`·`PlayerListPacket` `17,140 B → 220 B` (`-98.7%`)·콜드/웜 기동·`FeatureRegistryPacket(191)` `139,733 B` vs `0 B`, `bds-1-26-71-block-perm-bench.json`: 커스텀 블록·퍼뮤테이션 `0..65,536` 13/13 라이브 케이스·`~1.66–1.77 KB/perm`·`F_50x16_r64` `StartGame` `5.8×`·`E_50x1` vs `C_50x256`·`G_50x256_seq`·Go `XXH64`/`FNV-1a-32` 마이크로벤치, `bds-1-26-71-perm-micro-opt.json`: 25/25 마이크로 최적화·OR 병합 `2.64×`·`7/10` 컴포넌트 와이어 감사·트레이트 `+145/+139 B/blk`·`1×256` vs `16×16` 분할), 패킷 제한·`server.properties` 클램프 실측 키트 및 NEL MCP 클라이언트 실행기(`A·5`, `C·19` 대기) |

## 실측 로그 자동 대조

`node scripts/regression.mjs --bus trials/hud-bus/windows-1.26.71.1.txt`는 [실제 단독 시험](./hud-bus/windows-1.26.71.1.txt)의 마지막 Bus 행을 읽고 400틱을 다시 계산한다. 새 시험은 같은 형식의 콘솔 로그를 넣는다. 제목 수와 글자 수, 건너뛴 횟수와 보조 호출 수를 비교한다. 경과 시간과 화면 반응은 별도로 확인한다.

`node scripts/regression.mjs baseline.json static/ai/knowledge.json`은 보관해 둔 knowledge.json과 현재 시험을 비교한다. 빌드만 다르게 허용하려면 `--across`를 붙인다. 입력·기기·설정·단위가 다르면 별도 행으로 남긴다. 측정값이나 반복 수가 바뀌거나 자료가 빠지면 종료 코드 2와 검토할 원자료를 출력한다. 보류와 문서 참조도 검토 대상이다. 값의 변경만으로 성능 저하를 확정하지 않는다.

Bedrock MCP가 직접 연결된 단독 시험 월드에서 HUD Bus 1.1.0만 활성화한다. `node scripts/measure-bus.mjs 18088 full` 또는 끝에 `dirty`를 쓴다. 포트는 현재 시험 인스턴스의 값으로 바꾼다. 실행 시 게임에 해당 명령을 한 번 보내고 새 채팅 기록에서 완료 행만 출력한다. 채팅 기록 수집 기능이 필요하다. 다른 플레이어가 있는 월드에서는 실행하지 않는다.
