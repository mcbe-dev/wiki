# 서버 접속·청크 실측 키트 (`server-join-and-chunks/`)

2026-12-29, Windows Bedrock Dedicated Server(BDS) `1.26.71.1` 일회용 환경의 **기동/리로드 실측**과 **NetherNet 루프백 와이어 프로브 실측(`{실측}`)** 결과, 그리고 추후 클라이언트 부팅 환경에서 바로 실행할 수 있는 NEL MCP 자동화 스크립트를 담은 폴더다. 정적 바이너리 판독은 [bds-1-26-71-chunks-and-limits.md](../../native-notes/bds-1-26-71-chunks-and-limits.md), [bds-1-26-71-join-and-network.md](../../native-notes/bds-1-26-71-join-and-network.md), [client-bds-1-26-71-join-packs-net-deep.md](../../native-notes/client-bds-1-26-71-join-packs-net-deep.md)와 대응한다.

## 대상 빌드

- 제품: Minecraft Bedrock Dedicated Server (Windows) `1.26.71.1`
- 배포 아카이브: `bedrock-server-1.26.71.1-win.zip` (`92,979,311` bytes, SHA-256 `EB4E3845B3D4BB31B4BBB520FA0C102E4106E2F94DF3DD9B17DC57273D2D29ED`)
- 실행 파일: `bedrock_server.exe` (`244,324,208` bytes, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`)
- 기동 로그 메타데이터: `Build ID: 54583804`, `Branch: r/26_u7`, `Commit ID: 4f07d80ab7d80d640a3840c9adb577d6051df61e`, `Configuration: Publish`
- 와이어 프로토콜: **`2259`** (`gophertunnel@v1.64.0` `1.26.70`과 호환)
- 전송 계층: **NetherNet** (HTTP/TCP 시그널링 + WebRTC DTLS/SCTP over UDP; `BatchHeader=nil`, 앱 계층 암호화 비활성화 `DisableEncryption=true`)
- 격리 `server.properties`: `server-port=19532`, `online-mode=false`, `allow-list=false`, `enable-lan-visibility=false`, `emit-server-telemetry=false`, `level-name=wire-world` (기동 시험은 `trial-world`)

참조 원본 바이너리는 수정하지 않고 일회용 스크래치 사본에서만 실행했다. 월드 DB·바이너리·합성 팩은 저장소에 포함하지 않는다.

## 포함된 파일

| 파일 | 역할 |
| --- | --- |
| [run-bds-trial.ps1](./run-bds-trial.ps1) | Windows BDS 일회용 부팅, `reloadpacketlimitconfig` 라이브 리로드, `server.properties` 경계값 재부팅 자동화 (PowerShell 5.1) |
| [bds-1-26-71-results.json](./bds-1-26-71-results.json) | 9회 부팅 및 6회 리로드의 구조화 실측 결과 원본 |
| [bds-1-26-71-logs.txt](./bds-1-26-71-logs.txt) | 기동/리로드 전체 STDOUT/STDERR 캡처 로그 (368줄) |
| [run-wire-probe.go](./run-wire-probe.go) | Go(`gophertunnel@v1.64.0` + `go-nethernet`) NetherNet 루프백 와이어 프로브 (`ping`/`single`/`concurrent`, 버스트 전송, 타임라인 캡처) |
| [bds-1-26-71-wire-results.json](./bds-1-26-71-wire-results.json) | Suites A–F 라이브 와이어 실측 결과 원본 (`{실측}`) |
| [bds-1-26-71-packopt-results.json](./bds-1-26-71-packopt-results.json) | `PackOptimizerConfigPath`·AES-256-CFB8 압축 팽창·와이어 전송·`server-build-radius-ratio` 스윕·`cdn_config.json` 라이브 증명 원본 (`{실측}`) |
| [bds-1-26-71-join-verify.json](./bds-1-26-71-join-verify.json) | `client-throttle-*` `+0x1f4` 복사 버그 와이어 증명·`max-threads`(`2/4/8/16`) 스윕·`snappy` vs `zlib` 1 MiB 팩 전송 원본 (`{실측}`) |
| [bds-1-26-71-next-level-opt.json](./bds-1-26-71-next-level-opt.json) | `config/commands.json` 효과 검증·`view-distance`(`4/6/8/12`) 스윕·`compression-threshold`(`1..1024`) 스윕·Go `2.49 MB` 버스트 압축 마이크로벤치 원본 (`{실측}`) |
| [bds-1-26-71-hidden-keys.json](./bds-1-26-71-hidden-keys.json) | 숨겨진 `server.properties` 키 16케이스(`enable-script=false`, `server-wakeup-frequency`, `disable-persona`/`disable-custom-skins`/`disable-emote-chat`, 콜드/웜 기동, `FeatureRegistryPacket(191)` 게이트) 원본 (`{실측}`) |
| [bds-1-26-71-block-perm-bench.json](./bds-1-26-71-block-perm-bench.json) | 커스텀 블록·퍼뮤테이션 `0..65,536` 13/13 라이브 스케일링(`E_50x1` vs `C_50x256`, `F_50x16_r16`/`r64`, `G_50x256_seq`) 및 Go `XXH64`/`FNV-1a-32` 마이크로벤치 원본 (`{실측}`) |
| [bds-1-26-71-perm-micro-opt.json](./bds-1-26-71-perm-micro-opt.json) | 퍼뮤테이션 마이크로 최적화 25/25 라이브 케이스(상태 타입·길이·OR 병합 `2.64×`·`q.` vs `query.`·10종 컴포넌트 와이어 감사·트레이트 vs 수동·`1×256` vs `16×16` 분할) 원본 (`{실측}`) |
| [run-nel-client-trial.mjs](./run-nel-client-trial.mjs) | `A·5`(팩 정책) 및 `C·19`(접속 지연)용 NEL MCP 클라이언트 실행기 (Node 22+, 추가 npm 의존성 없음) |

## 실측 완료 (1) — 기동·리로드 (`bds-1-26-71-results.json`)

총 9회 부팅 모두 `Server started.` 도달, `stop` 명령으로 정상 종료(`exitCode: 0`, `forcedKill: false`, `stderr` 0줄)했다.

### 기본 기동 (`default_boot`)

- 바인드 로그: `Accepting clients on [::]:19532` (듀얼 스택 와일드카드 바인드)
- 시그널링: `online-mode=false`에서도 `Signed in to signaling service successfully` 출력
- 프로파일러: `Profiler config ('bootstrap.json') load result: success=1, errorMessage=(null)`
- 패킷 제한 설정: 정상 로드 시 별도 기동 INFO 로그는 출력되지 않음
- 팩 스택: `Pack Stack - None`

### `reloadpacketlimitconfig` 라이브 리로드

기본 5개 그룹을 유지한 채 패킷 ID `[175, 69]`용 `BucketPacketLimitAlgorithm` 그룹을 추가하고 경계값을 하나씩 바꿔 라이브 리로드했다.

| 케이스 | `drainRatePerSec` | `maxBucketSize` | 기대 | 실제 콘솔 출력 |
| --- | ---: | ---: | --- | --- |
| `valid_custom_175_69` | `20` | `40` | 허용 | `INFO] Packet limit config updated` |
| `drain_rate_neg_1` | `-1` | `40` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `drain_rate_10001` | `10001` | `40` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `max_bucket_0` | `20` | `0` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `max_bucket_10001` | `20` | `10001` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `restore_shipped` | (기본값 복원) | (기본값 복원) | 허용 | `INFO] Packet limit config updated` |

- 유효 범위 밖의 4개 케이스는 모두 `ERROR`로 거부되었으나, 오류 본문은 리터럴 한 글자 `s`(`Failed to load packet limit config: s`)였다.

### `server.properties` 경계값 기동 동작

- `view-distance=2`, `tick-distance=2`, `tick-distance=20`, `compression-algorithm=snappy`/`compression-threshold=512`, `compression-algorithm=zlib`/`compression-threshold=0`/`1`, `max-threads=2`/`8` 모두 `Server started.` 도달(`exitCode: 0`).
- BDS `1.26.71.1`은 기동 로그 `Contents of server.properties: {...}`에 클램프 전 원본 값을 그대로 출력하고 별도 클램프 경고 INFO를 내지 않는다.

## 실측 완료 (2) — NetherNet 루프백 와이어 프로브 (`bds-1-26-71-wire-results.json`)

Go `1.26.1` + `github.com/sandertv/gophertunnel@v1.64.0` + `github.com/df-mc/go-nethernet@v1.0.27-0.20261104184408-4c06b550759d`로 실제 `PlayStatus(PlayerSpawn)`까지 접속을 완주하며 측정했다.

### Suite A — 전체 접속 타임라인 및 조인 버스트 패킷 크기 (`zlib`, `threshold=1`, `view-distance=12`)

- **NetherNet 핸드셰이크(WebRTC DTLS/SCTP)**: `439.0 ms` (스모크 테스트) / `bds-1-26-71-wire-results.json` Suite A 기준 `spawn = 3,081.7 ms`, `StartGame = 89,536 B`(비압축), `125` 바닐라 커스텀/레지스트리 블록 엔트리, 디코드 오류 없음.
- **`RequestNetworkSettings (193)` → `NetworkSettings (143)`**: 압축 이전(`pre_comp`) 전송, 이후 모든 배치에 1바이트 압축 알고리즘 접두사(`0x00`=zlib, `0x01`=snappy, `0xff`=none) 사용.
- **`ServerToClientHandshake (3)`**: NetherNet(`DisableEncryption=true`)에서도 BDS가 핸드셰이크 패킷을 전송하며 클라이언트는 앱 계층 암호화를 켜지 않고 `ClientToServerHandshake (4)`로 응답한다.
- **47-패킷 조인 버스트 단일 배치 (`2,490,016 B` 비압축 → `328,733 B` zlib 와이어, `7.57×` 압축)**:

| 패킷 (ID) | 비압축 바이트 | 비고 |
| --- | ---: | --- |
| `CraftingData` (`52`) | `1,075,195` | 조인 버스트 최대(≈43%) |
| `AvailableCommands` (`76`) | `406,237` | ≈16% |
| `BiomeDefinitionList` (`122`) | `338,760` | ≈14% |
| `JigsawStructureData` (`313`) | `209,537` | ≈8% |
| `FeatureRegistry` (`191`) | `139,733` | ≈6% |
| `ItemRegistry` (`162`) | `116,731` | ≈5% |
| `StartGame` (`11`) | `89,536` | ≈3.6% (`125` 블록 엔트리) |
| `CreativeContent` (`145`) | `57,207` | ≈2.3% |
| `VoxelShapes` (`337`) | `23,180` | ≈0.9% |
| `AvailableActorIdentifiers` (`119`) | `9,037` | — |
| `PlayerList` (`63`) | `8,562` × 2 | — |

### Suite B — 압축 매트릭스 (`zlib` vs `snappy` × `threshold=0, 1, 256, 1024`, 각 5회)

| 알고리즘 | `threshold` | `ok` | 조인 버스트 배치 와이어(중앙값) | 배치 접두사 | `time_to_spawn` 중앙값 (ms) |
| --- | ---: | ---: | ---: | --- | ---: |
| `zlib` | `0` | `5/5` | **`2,490,006 B`** | `none` (`0xff`) | `2,718.7` |
| `zlib` | `1` | `5/5` | `328,745 B` | `zlib` (`0x00`) | `2,690.8` |
| `zlib` | `256` | `5/5` | `328,794 B` | `zlib` (`0x00`) | `2,801.4` |
| `zlib` | `1024` | `5/5` | `328,737 B` | `zlib` (`0x00`) | `2,836.9` |
| `snappy` | `0` | `5/5` | **`2,490,006 B`** | `none` (`0xff`) | `2,964.5` |
| `snappy` | `1` | `5/5` | `525,807 B` | `snappy` (`0x01`) | `2,770.4` |
| `snappy` | `256` | `5/5` | `525,810 B` | `snappy` (`0x01`) | `3,035.1` |
| `snappy` | `1024` | `5/5` | `525,867 B` | `snappy` (`0x01`) | `2,768.0` |

- **정적 분석(`0x1343250`) 라이브 확인**: `compression-threshold=0`은 "전부 압축"이 아니라 **전부 비압축(`0xff`)** 으로 동작하며 조인 버스트 와이어가 `zlib` 대비 **`7.57×`** 커진다.
- `snappy`는 `zlib` 대비 조인 버스트 와이어가 **`1.60×`** (`525.8 KB` vs `328.7 KB`) 크다.
- 압축 결과가 원본 이상인 소형 패킷(예: `67 B` `PacketViolationWarning`)은 `threshold=1`에서도 `0xff` 비압축으로 전송됨을 확인했다.

### Suite C — 리소스 팩 전송 (`ResourcePackChunkData`, 필수 거부, `cdn_config.json`)

| 팩 크기 | `DataChunkSize` | 청크 수 | 실제 전송 바이트 | 마지막 청크 | 전송 시간 | 처리율 | `Refused` 연결 종료 코드 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 MiB (`1,048,576 B` 페이로드) | **`102,400 B`** (`100 KiB`) | `11` | `1,049,407 B` | `25,407 B` | `437.9 ms` | `2.29 MiB/s` | **`54`** (`MissingClient`) |
| 5 MiB (`5,242,880 B` 페이로드) | **`102,400 B`** (`100 KiB`) | `52` | `5,244,991 B` | `22,591 B` | `2,007.4 ms` | `2.49 MiB/s` | **`54`** (`MissingClient`) |

- **정적 미확인 해소**: BDS `1.26.71.1`의 실제 `ResourcePackDataInfo.DataChunkSize` 및 `ResourcePackChunkData` 청크 크기는 **`102,400 B` (`0x19000` = `100 KiB`)** 로 실측되었다.
- **`texturepack-required=true` + `PackResponseRefused`**: 즉시 `Disconnect(Reason=54, Message="")`로 종료된다.
- **`cdn_config.json` 관찰**: 루트 디렉터리 `cdn_config.json`에 평면 맵(`{"<uuid>_<ver>": "https://..."}`)과 배열 형식(`[{"packId","version","cdnUrl"}]`)을 각각 배치하고 `content-log-level=verbose`로 실행했으나, `ResourcePacksInfo.DownloadURL`은 빈 문자열(`""`)로 유지되었고 stdout에도 CDN 관련 오류/불일치 로그가 출력되지 않았다(추가 트리거 조건 미확인 — 아래 보류 항목 참고).

### Suite D — 커스텀 블록·퍼뮤테이션 스케일링 (각 3회, 검증 오류 `0`건)

| 케이스 | 정의 블록/퍼뮤테이션 | `StartGame` 블록 수 | `StartGame` 비압축 | 체크섬 (`hashes=true`/`false`) | 조인 배치 Raw (`true`/`false`) | `spawn` 중앙값 (ms) |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| `vanilla_baseline` | `0` / `0` | `125` | `89,537 B` | `0x8d80af302da2883` (동일) | `2,490,005` / `2,481,679 B` | `4,389.0` / `4,940.3` |
| `50_blocks_x1_perm` | `50` / `50` | `175` | `107,088 B` | `0xc96f9a6b71bb17ad` (동일) | `2,510,256` / `2,501,954 B` | `5,023.3` / `5,128.5` |
| `50_blocks_x4_perms` | `50` / `200` | `175` | `109,138 B` | `0x82ffcaeff68f4019` (동일) | `2,512,306` / `2,504,067 B` | `4,881.2` / `4,927.5` |
| `50_blocks_x64_perms` | `50` / `3,200` | `175` | `111,838 B` | `0x2d9cf4ac3ba6b8f0` (동일) | `2,515,006` / `2,507,075 B` | `4,929.8` / `4,983.1` |

- **`block-network-ids-are-hashes=false` 패킷별 차이**: `StartGame (11)` 크기와 `ServerBlockStateChecksum`은 **완전히 동일**하지만, **`CraftingData (52)`가 `-5,872 B`**, **`CreativeContent (145)`가 `-2,454 B`** 줄어 총 조인 버스트가 **`-8,326 B` raw / `-7,789 B` zlib 와이어** 감소했다.
- `50` 블록(`format_version: "1.21.50"`)을 `1`→`4`→`64` 퍼뮤테이션(`3,200` 총 상태)으로 늘려도 `StartGame` 증분은 `+17.6 KB` → `+19.6 KB` → `+22.3 KB`에 그쳤다(상태 정의 NBT만 전송되고 클라이언트 확장 비용은 별도).

### Suite E — 패킷 레이트 리미터 및 튜닝 레버

#### `enable-packet-rate-limiter=true` 라이브 발동 확인

| 케이스 | 전송 수 | 와이어 `PacketViolationWarning (156)` | BDS 콘솔 출력 | 결과 |
| --- | ---: | --- | --- | --- |
| `356` (`matchmaking_cancel`) | `30` | `3`건 (`type=0, sev=0/1/2`, `"Packet limit reached"`) | `ERROR] Packet Limit Violation on packet id 356` × 3 | 즉시 연결 종료 |
| `9` (`Text`) | `90` | `3`건 (`type=0, sev=0/1/2`, `"Packet limit reached"`) | `ERROR] Packet Limit Violation on packet id 9` × 3 | 즉시 연결 종료 |
| `97` (`BookEdit`) | `90` | `3`건 (`type=0, sev=0/1/2`, `"Packet limit reached"`) | `ERROR] Packet Limit Violation on packet id 97` × 3 | 즉시 연결 종료 |

- **정적 분석 보완 포인트**: 유효 패킷이 버킷 한도를 초과할 때 BDS는 콘솔 `ERROR` 3회 및 연결 종료와 **동시에** 와이어상으로 `PacketViolationWarning (156)` **3건**(`"Packet limit reached"`)도 전송했다(3스트라이크 차단 동작 일치).

#### 서버 튜닝 레버 비교 (각 3회)

| 케이스 | `SCTPRecoveryProfile` (와이어) | `ClientSideGeneration` (와이어) | 초기 청크 수 (중앙값) | 청크 비압축 합계 | `spawn` 중앙값 (ms) |
| --- | ---: | --- | ---: | ---: | ---: |
| `vd6_default` | `0` (`default`) | `true` | `153` | `436,911 B` | `3,721.0` |
| `vd12_default` (`ratio=Disabled`) | `0` (`default`) | `true` | **`71`** | **`206,251 B`** | **`2,873.1`** |
| `vd12_ratio_1.0` | `0` (`default`) | **`false`** | **`529`** | **`1,417,669 B`** | `7,012.1` |
| `vd12_ratio_0.2` | `0` (`default`) | **`false`** | **`529`** | **`1,417,669 B`** | `7,876.9` |
| `vd12_csgen_false` | `0` (`default`) | **`false`** | **`529`** | **`1,417,669 B`** | `7,579.8` |
| `vd12_sctp_fast` | **`1` (`fast`)** | `true` | `71` | `206,251 B` | `2,816.6` |

- `transport-recovery-profile=fast`는 `NetworkSettings.SCTPRecoveryProfile` 와이어 값을 `0`→`1`로 바꾼다.
- `server-build-radius-ratio`를 `Disabled`가 아닌 숫자(`0.2` 또는 `1.0`)로 설정하면 `StartGame.ClientSideGeneration`이 **`false`** 로 내려가며 Go 클라이언트 기준 초기 전송 청크가 **`71` → `529`개 (`7.45×`)**, 스폰 시간이 **`2.87 s` → `6.7–7.9 s` (`2.3–2.7×`)** 로 급증했다.

### Suite F — 동시 다중 클라이언트 접속 (`1`, `5`, `10`, `view-distance=8`, `threshold=1`)

| 알고리즘 | 동시 접속 | 성공 | 전체 벽시계 (ms) | `spawn` p50 (ms) | p95 (ms) | max (ms) | 총 와이어 수신 | BDS RAM 증분 | BDS CPU 증분 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `zlib` | `1` | `1/1` | `5,071.9` | `4,271.1` | `4,271.1` | `4,271.1` | `462,566 B` | `+109.3 MB` | `+9.28 s` |
| `zlib` | `5` | `5/5` | `7,095.2` | `6,292.9` | `6,293.8` | `6,294.1` | `2,326,528 B` | `+115.4 MB` | `+10.50 s` |
| `zlib` | `10` | `10/10` | `9,946.7` | `9,142.3` | `9,144.5` | `9,144.5` | `4,673,088 B` | `+116.3 MB` | `+11.52 s` |
| `snappy` | `1` | `1/1` | `5,103.1` | `4,302.7` | `4,302.7` | `4,302.7` | `750,067 B` | `+110.7 MB` | `+9.05 s` |
| `snappy` | `5` | `5/5` | `6,778.8` | `5,978.1` | `5,978.1` | `5,978.1` | `3,827,816 B` | `+127.8 MB` | `+10.56 s` |
| `snappy` | `10` | `10/10` | `9,158.9` | `8,357.7` | `8,358.0` | `8,358.2` | `7,659,142 B` | `+145.1 MB` | `+11.66 s` |

- `10`명 동시 접속 시 `snappy`는 `zlib` 대비 `spawn` p50이 **`785 ms` (`8.6%`) 빠르지만**, 총 와이어 수신량은 **`1.64×`** (`7.66 MB` vs `4.67 MB`), BDS WorkingSet 증분은 **`+28.8 MB`** 더 컸다.

## 실측 완료 (3) — PackOptimizer·암호화 팽창·반경 비율 스윕·CDN 라이브 증명 (`bds-1-26-71-packopt-results.json`)

### 1. 공식 Windows BDS `1.26.71.1` `PackOptimizerConfigPath` 및 라이브 와이어 전송

`1.26.65.1` 정식판과 달리 **Windows BDS `1.26.71.1`은 `PackOptimizerConfigPath`를 정상 활성화**하고 `brarchive`/`brpak`/`unpacked` 3모드 모두 `exitCode: 0`(`Quit correctly`)으로 완료했다. 합성 애드온(RP `248`파일 `982,740 B`, BP `144`파일 `90,602 B`, `200+` 주석·들여쓰기 JSON + PNG + `.lang`)으로 측정했다.

| 팩 변형 (`synth_rp_fv2`) | 파일 수 | 원본/폴더 바이트 | `pack_optimization_version` | 평문 Deflate `.mcpack` | AES-256-CFB8 암호화 `.mcpack` (배율) | BDS 기동 (ms) | 와이어 `ResourcePackChunkData` 수신 (`chunks`, `tx`) | 총 `wire_bytes_in` (1회차) |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| `pretty_loose` | `248` | `982,740 B` | 없음 | `323,979 B` | `1,036,810 B` (`3.200×`) | `11,529.96`* | `328,939 B` (`4`, `158.65 ms`) | `686,929 B` |
| `minified_loose` | `248` | `374,805 B` | 없음 | `289,527 B` | `429,000 B` (`1.482×`) | `4,743.75` | `294,487 B` (`3`, `131.87 ms`) | `701,017 B` |
| `brarchive` | **`17`** | `439,313 B` | `"0.1.0"` | `215,764 B` | `443,105 B` (`2.054×`) | `4,394.72` | **`216,104 B`** (`3`, `132.71 ms`) | **`607,606 B`** |
| `brpak` (ZIP STORE) | **`1`** | `407,718 B` | `"1.0.0"` | `210,807 B`† | `408,194 B` (`1.936×`) | **`3,671.50`** | **`407,718 B`** (`4`, `166.33 ms`) | `822,758 B` |
| `unpacked` (minify) | `248` | `374,841 B` | `"0.1.0"` | `289,549 B` | `429,022 B` (`1.482×`) | `6,557.28` | `294,509 B` (`3`, `117.28 ms`) | `697,404 B` |

- `*` `pretty_loose` 기동(`11,529.96 ms`)은 신규 월드 최초 생성 포함, 나머지 4종은 동일 월드 웜 재기동 값이다.
- `†` `brpak`을 외부 Deflate ZIP으로 다시 묶었을 때의 크기(`210,807 B`). 실제 BDS `1.26.71.1`은 `.brpak`(**ZIP STORE**, `compress_types: [0]`)을 그대로 `ResourcePackChunkData`로 전송하므로 **`brarchive`(`216,104 B`)가 와이어에서 가장 작고**, `brpak`은 **`407,718 B`(`1.89×`)** 가 된다. 반면 웜 기동 속도는 `brpak`(`3,671.50 ms`)이 가장 빨랐다.
- `synth_bp_fv2` (`144`파일 `90,602 B` → pretty Deflate `62,461 B`, minified `48,548 B`, `brarchive` `16,720 B` / 암호화 `91,141 B` = **`5.451×`**, `brpak` `63,360 B` → 외부 Deflate `13,408 B`).
- **공식 `1.26.71.1` vs `1.27.0.20` 프리뷰 차이**: `1.26.71.1`의 `.brpak`은 ZIP 코멘트가 **`BRPAK/1`**(콜론 없음)이고 **`__brpak_index.bin` 항목이 없다**. `brarchive` 헤더는 `magic=0x267052a0b125277d`, `version=1`, `256 B` 엔트리(`1B name_len + 247B name + u32 offset + u32 size`)이며 `format_version: 2`와 `3` 모두 `"pack_optimization_version": "0.1.0"`을 받았다. `textures/blocks.brarchive`·`textures/items.brarchive`가 PNG까지 묶었고, `texts.brarchive` 안의 `en_US.lang`은 `0 B` 자리표시자다.
- `brpak → brarchive` 재변환은 `skip already optimized pack` 로그와 함께 `248`개 풀린 파일로 출력되었으며(`has_brarchive: false`), `brpak → unpacked`는 `248`개 풀린 파일, `brpak → brpak`은 `1`개 `.brpak`으로 완료되었다.
- 주의: 합성 BP의 `recipes/recipe_*.json`은 1.20+ `unlock` 필드가 빠져 모든 5변형에서 동일한 레시피 오류가 출력되었으나, 이는 오히려 5변형 모두 동일한 BP 파싱 경로를 탔음을 확인해 준다.

### 2. `server-build-radius-ratio` 전체 스윕 (`view-distance=12`, `client-side-chunk-generation-enabled=true`, 각 3회)

| `server-build-radius-ratio` | `ClientSideGeneration` (와이어) | 초기 청크 수 (중앙값) | 청크 비압축 합계 (중앙값) | `spawn` 중앙값 (ms) | `wire_bytes_in` (중앙값) | BDS 종료 코드 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **`Disabled`** | **`true`** | **`65`** | **`44,571 B`** | **`3,107.37`** | **`343,629 B`** | `0` |
| `0.0` | **`false`** | `545` | `1,100,381 B` | `7,445.65` | `524,349 B` | `0` |
| `0.1` | **`false`** | `545` | `1,100,381 B` | `7,079.61` | `526,869 B` | `0` |
| `0.2` | **`false`** | `545` | `1,100,381 B` | `7,736.74` | `528,468 B` | `0` |
| `0.5` | **`false`** | `545` | `1,100,381 B` | `7,546.43` | `524,318 B` | `0` |
| `1.0` | **`false`** | `545` | `1,100,381 B` | `7,686.79` | `524,166 B` | `0` |

- 숫자 값(`0.0`, `0.1`, `0.2`, `0.5`, `1.0`)을 넣는 순간 **값과 무관하게** `StartGame.ClientSideGeneration`이 `false`로 내려가고 초기 청크 수가 **`65` → `545`개 (`8.38×`)**, 비압축 합계가 **`44,571 B` → `1,100,381 B` (`24.69×`)**, 스폰 시간이 **`3.11 s` → `7.08–7.74 s`** 로 증가했다(정적 분석 `0x123714f..0x1237160`의 `has_value()` 분기와 일치).

### 3. `cdn_config.json` 라이브 와이어 증명 (`reloadconfig` 트리거)

`cdn_config.json`(BDS 루트 `server.properties` 옆, 평면 맵 `{"<uuid>_<semver>": "https://..."}`)은 **기동 시 읽지 않고 콘솔/op 명령 `reloadconfig`를 실행해야 로드**된다.

| 케이스 | `reloadconfig` 이전 `DownloadURL` | `reloadconfig` 콘솔 로그 | `reloadconfig` 이후 와이어 `DownloadURL` |
| --- | --- | --- | --- |
| 파일 없음 | `""` | `INFO] No CDN config file found at: cdn_config.json for dedicated server` | `""` |
| 잘못된 JSON | — | `ERROR] Failed to parse CDN config` | `""` |
| UUID/버전 불일치 | — | `Pack configurations have been reloaded` (접속 시 `ERROR] Mismatch detected between CDN config and required resource packs.` → `Reverting to legacy world pack downloading.`) | `""` |
| 정상 1:1 (`texturepack-required=true`) | **`""`** | `INFO] Pack configurations have been reloaded from disk from 'config'` | **`https://cdn.example.invalid/synth_rp_1.0.0.mcpack`** |
| 정상 1:1 (`texturepack-required=false`) | — | `INFO] Pack configurations have been reloaded from disk from 'config'` | **`https://cdn.example.invalid/synth_rp_1.0.0.mcpack`** |

- 이전 Suite C(`bds-1-26-71-wire-results.json`)에서 `DownloadURL`이 빈 문자열이고 로그도 없었던 원인은 **`reloadconfig` 미실행**이었음이 라이브로 입증되었다.

## 실측 완료 (4) — `client-throttle` 버그·`max-threads` 절벽·`snappy` vs `zlib` 팩 전송 (`bds-1-26-71-join-verify.json`)

Windows BDS `1.26.71.1`(프로토콜 `2259`, NetherNet 루프백)에서 미검증 항목 3건을 추가 실측했다. `{실측}`

1. **`client-throttle-*` `+0x1f4` 복사 버그 라이브 와이어 증명 (`NetworkSettingsPacket`)**:
   - 기본 생략 → `ClientThrottle=false`, `ClientThrottleThreshold=0`, `ClientThrottleScalar=0`
   - `4` / `0.5` → `ClientThrottle=false`, `ClientThrottleThreshold=0`, **`ClientThrottleScalar=0.5`**
   - `10` / `0.25` → `ClientThrottle=false`, `ClientThrottleThreshold=0`, **`ClientThrottleScalar=0.25`**
   - `Scalar`만 와이어로 전달되고 `ClientThrottle`·`Threshold`는 `false`/`0`으로 고정됨을 라이브로 확인했다(`JVThr_*` 사용자명 형식 오류로 `NetworkSettingsPacket` 수신 `454.9–504.7 ms` 이후 연결 종료 코드 `143`). `{실측}`
2. **`max-threads` 스윕 (`2, 4, 8, 16`, `view-distance=12`, `client-side-chunk-generation-enabled=false`, 웜 LevelDB, 각 2회)**:
   - `max-threads=2`(`<4`, `20`/틱): `short_500ms` `161, 161`청크(스폰 `7,637.7, 7,626.5 ms`), `full_4000ms` **`325, 370`청크**(평균 `347.5`, 4초 후에도 **`529` 미도달**).
   - `max-threads=4`(`>=4`, `40`/틱): `short_500ms` `216, 169`청크(스폰 `3,397.4, 4,318.6 ms`), `full_4000ms` **`529, 529`청크**.
   - `max-threads=8`: `short_500ms` `214, 132`청크(스폰 `2,991.6, 3,913.6 ms`), `full_4000ms` **`529, 529`청크**.
   - `max-threads=16`: `short_500ms` `219, 529`청크(스폰 `2,995.1, 7,095.8 ms`), `full_4000ms` **`529, 529`청크**.
   - 정적 분석의 `workerThreadCount < 4 ? 20 : 40` 청크/틱 예산 분기와 일치하는 명확한 절벽이 `2` vs `>=4` 사이에서 관찰됐다. `{실측}`
3. **`compression-algorithm=snappy` vs `zlib` 1 MiB `ZIP_STORED` 팩 전송**(`1,049,279 B`, `compression-threshold=1`, 각 2회):
   - 양쪽 모두 `DataChunkSize`는 **`102,400 B` (`0x19000`)**(`11`청크: `10×102,400 B + 25,279 B`).
   - `zlib`: 전송 `421.72, 433.46 ms`(평균 **`427.59 ms`**, `2.341 MB/s`), `wire_bytes_in` 평균 **`1,432,083.5 B`**.
   - `snappy`: 전송 `406.51, 416.27 ms`(평균 **`411.39 ms`**, `2.433 MB/s`, **`-3.8%`**), `wire_bytes_in` 평균 **`1,673,293.0 B` (`+16.8%`)**. `{실측}`

## 실측 완료 (5) — `commands.json`·`view-distance`·`compression-threshold`·압축 마이크로벤치 (`bds-1-26-71-next-level-opt.json`)

Windows BDS `1.26.71.1`(프로토콜 `2259`, NetherNet 루프백)에서 차세대 버스트 트림 가설 3건과 Go 압축 마이크로벤치마크를 추가 실측했다. `{실측}`

1. **`config/commands.json` 및 `AvailableCommandsPacket (76)` — 효과 없음 (`0 B` 델타)**:
   - 기본(`allow-cheats=false`, `member`, 파일 없음): `406,237 B` raw (`burst_raw=2,490,017 B`, `burst_wire=328,842 B`).
   - `config/commands.json`(바닐라 명령어 30개 `"internal"`): **`406,237 B` raw (`0 B` 델타)**, `burst_raw=2,490,020 B`, `burst_wire=328,791 B`.
   - `allow-cheats=true` + `operator` 및 `allow-cheats=false` + `visitor`: 모두 `406,237 B` raw.
   - 바닐라 BDS `1.26.71.1`은 런타임 `config/commands.json`을 읽거나 권한/치트 여부에 따라 `AvailableCommandsPacket`을 축소하지 않는다. `{실측}`
2. **`view-distance` 스윕 (`4, 6, 8, 12`, `server-build-radius-ratio=Disabled`, `csgen=true`, 각 2회)**:
   - `vd=4`(`r=5` 하한 클램프)·`vd=6`·`vd=8`·`vd=12` 모두 동일한 **`51`청크(`123,014 B` raw)** 초기 링을 전송했다(`wire_bytes_in` `356,818–358,176 B`, `spawn` `2,477.2–2,534.9 ms`).
   - `csgen=true` + `ratio=Disabled` 환경에서는 `view-distance` 축소만으로 초기 청크 버스트가 줄지 않는다. `{실측}`
3. **`compression-threshold` 스윕 (`1, 64, 128, 256, 512, 1024`, `vd=12`, `csgen=true`, `51`청크)**:
   - `zlib`: `wire_bytes_in` 평탄(`356,559–358,341 B`, `burstWire=328,747–328,794 B`), 배치 분포 `zlib=25 / 0xff=44` → `zlib=13 / 0xff=58`.
   - `snappy`: `wire_bytes_in` 평탄(`578,904–580,565 B`, `zlib` 대비 `+62%`, `burstWire=530,653–531,665 B`), 배치 분포 `snappy=20 / 0xff=49` → `snappy=15 / 0xff=52`. `{실측}`
4. **Go 압축 마이크로벤치마크 (실제 캡처 조인 버스트 `2,490,017 B`, 20회 중앙값)**:
   - `zlib_level_7`(BDS 기본): `328,744 B` (`13.20%`), 인코드 `51.2494 ms` (`46.34 MB/s`), 디코드 `5.2006 ms` (`456.61 MB/s`).
   - `zlib_level_4`: `356,694 B` (`14.32%`, `+8.50%`), 인코드 `20.1933 ms` (`117.60 MB/s`), 디코드 `6.2010 ms` (`382.95 MB/s`).
   - `zlib_level_1`: `413,938 B` (`16.62%`, `+25.91%`), 인코드 `10.1136 ms` (`234.80 MB/s`), 디코드 `7.5684 ms` (`313.76 MB/s`).
   - `snappy`: `509,826 B` (`20.47%`, `+55.08%`), 인코드 `2.0472 ms` (`1,159.96 MB/s`), 디코드 `1.0186 ms` (`2,331.30 MB/s`).
   - 단독 `AvailableCommandsPacket` (`406,237 B`): `zlib_7` `88,538 B`(`17.83`/`1.86 ms`), `zlib_4` `93,038 B`(`5.07`/`1.89 ms`), `zlib_1` `110,760 B`(`2.53`/`2.02 ms`), `snappy` `143,170 B`(`0.65`/`0.23 ms`).
   - 정적 버스트 1회 사전 압축에는 `zlib_level_7`이 크기와 클라이언트 디코드 모두에서 `zlib_level_1`을 앞서고, 동적 CPU 병목 트래픽에는 `snappy`(인코드 `25×`, 디코드 `5.1×` 빠름)가 유리하다. `{실측}`

## 실측 완료 (6) — 숨겨진 `server.properties` 키 16케이스 (`bds-1-26-71-hidden-keys.json`)

Windows BDS `1.26.71.1`(루프백 `19532`/`19533`, `online-mode=false`, `emit-server-telemetry=false`)에서 숨겨진 `server.properties` 키 16케이스를 라이브 실측했다. `{실측}`

- **수용·에코**: 테스트한 모든 숨겨진 키(`enable-script`, `server-wakeup-frequency`, `raknet-joinflood-protection`, `minecraft-services-timeout`, `allow-unconnected-pings`, `allow-subclient-login`, `enable-packet-receipt-eventing`, `disable-emote-chat`, `disable-persona`, `disable-custom-skins`)가 BDS 단일 행 JSON 로그 `Contents of server.properties: {...}`에 수용·출력됐다. `{실측}`
- **`enable-script=false`**: `[INFO] Scripting has been DISABLED` 로그 출력; 기동 `3,235.37 ms`(vs `true` `3,039.38 ms`), 스폰 `2,456.08 ms`(vs `2,520.08 ms`), `wire_in=348,107 B`(팩 없는 월드에서 와이어 크기 변화 미미). `{실측}`
- **`server-wakeup-frequency`**: `20`→`60`→`100`에서 기동 `3,417.72`/`3,202.72`/`3,270.76 ms`, 스폰 `2,665.11`/`2,554.43`/`2,517.84 ms`(소폭 스폰 개선 추세, 추가 로그 없음). `{실측}`
- **스킨/이모트 비활성화(`disable-persona=true` + `disable-custom-skins=true` + `disable-emote-chat=true`)**: **`PlayerListPacket`이 `17,140 B`(`baseline_warm`) / `17,142 B`에서 `220 B`로 `-16,920 B` (`-98.7%` raw) 감소**했다(`raw_in=2,560,198 B`, `wire_in=347,982 B`, `StartGame=89,549 B` 변동 없음). `{실측}`
- **기타 숨겨진 키(`raknet-joinflood-protection`, `minecraft-services-timeout`, `allow-unconnected-pings`, `allow-subclient-login`, `enable-packet-receipt-eventing`)**: 모두 수용·에코, 기동 `3,039–3,349 ms`, 스폰 `2,464–2,564 ms`, `wire_in=348,402–349,535 B`. HTTP 시그널링 `-mode ping`은 `baseline_cold`와 `allow_unconnected_pings_false` 모두 `decode response body: EOF`를 반환했다. `{실측}`
- **콜드 vs 웜 기동**: `baseline_cold` **`7,271.30 ms`** vs `baseline_warm` **`3,333.44 ms`** (**`-3,937.86 ms` / `-54.2%`**). `{실측}`
- **`FeatureRegistryPacket (191)` 라이브 게이트**: `client-side-chunk-generation-enabled=true`(`baseline_warm`) → `csgen=True`, **`139,733 B`**, `51` `LevelChunk`, `wire_in=350,622 B`, `raw_in=2,591,966 B`, `spawn=2,495.86 ms`; `false`(`server-build-radius-ratio=Disabled`) → `csgen=False`, **`0 B`**, `356` `LevelChunk`(`+305`), `wire_in=462,900 B`(`+112,278 B`), `raw_in=2,818,465 B`(`+226,499 B`), `spawn=2,809.88 ms`(`+314.02 ms`). `{실측}`

## 실측 완료 (7) — 커스텀 블록·퍼뮤테이션 `0..65,536` 스케일링 벤치마크 (`bds-1-26-71-block-perm-bench.json`)

Windows BDS `1.26.71.1`(프로토콜 `2259`, NetherNet 루프백, `format_version: "1.21.50"`, 콘텐츠 오류 `0`건)에서 **13/13 라이브 케이스(`0..65,536` 퍼뮤테이션)**와 Go `XXH64`/`FNV-1a-32` 마이크로벤치마크를 측정했다. `{실측}`

- **RAM ↔ 총 퍼뮤테이션 `P_tot`**: 정상 상태(steady) RAM이 기준(`A_baseline` `318.50 MB`) 대비 **`~1.66–1.77 KB/perm`**로 선형 증가했다(`C_50x256` `1.772`, `D_4x4096` `1.655` / `+26.48 MB` for 4블록, `D_100x256` `1.658`, `D_256x256` `1.681` / `+107.61 MB` steady · `554.56 MB` peak). `{실측}`
- **`StartGame` 와이어 ↔ 블록 수 `B` + `permutations[]` 규칙 `E`**: `StartGame` 증분은 블록당 **`~192 B/blk`**(`E_50x1` `191.86`, `B_200x1` `192.46`; `ItemRegistry` `~17.5 B/blk`), 규칙당 **`~129–155 B/rule`**이었다. `F_50x16_r64`(`3,200`규칙)는 `C_50x16`(`0`규칙) 대비 `StartGame` raw가 `102,627 B` → **`597,077 B` (`5.8×`, `+494,450 B`)**로 급증했으나 체크섬(`9889427898914779505`)은 동일했다. `{실측}`
- **붕괴 아키텍처 (`E_50x1` vs `C_50x256`)**: `50×256` → `50×1` 축소 시 기동 **`-228.37 ms`**, steady RAM **`-22.62 MB`**, peak RAM **`-19.93 MB`**, `StartGame` raw **`-6,298 B`** 절감. `{실측}`
- **`G_50x256_seq` (`block-network-ids-are-hashes=false` vs `C_50x256`)**: 체크섬(`14933815827708468062`) 동일, `StartGame` raw `+1 B`, 기동 `-290.64 ms`, steady RAM `-3.15 MB`, 배치 와이어 `-7,431 B`, `CraftingData` `-5,872 B`, `CreativeContent` `-2,454 B`. `{실측}`
- **Go `XXH64`/`FNV-1a-32` 순수 해시 CPU 마이크로벤치(10회 중앙값, 평균 `52–53 B`)**: `65,536` 퍼뮤테이션 기준 `XXH64` **`1.203 ms`**(`18.35 ns/perm`), `FNV-1a-32` **`6.510 ms`**(`99.33 ns/perm`). `1,000`=`0.020`/`0.093 ms`, `10,000`=`0.152`/`0.968 ms`, `131,072`=`3.091`/`13.933 ms` — 순수 해시 CPU가 아닌 메모리 할당·가상 직렬화·`O(E)` Molang 파싱이 지배 병목임을 입증한다. `{실측}`

## 실측 완료 (8) — 퍼뮤테이션 마이크로 최적화 25/25 케이스 (`bds-1-26-71-perm-micro-opt.json`)

Windows BDS `1.26.71.1`(프로토콜 `2259`, NetherNet 루프백, `format_version: "1.21.50"`, 콘텐츠 오류 `0`건)에서 **25/25 라이브 케이스**와 10종 컴포넌트 `StartGame` NBT 와이어 감사를 수행했다. `{실측}`

- **상태 타입·카디널리티 (`50`블록, `800`퍼뮤테이션 동일 체크섬 `9889427898914779505`)**: `int[0..15]` == `int[1..16]` (`101,577 B`) < `str_enum_16` (`102,377 B`) < `bool×4` (`104,027 B`). `2×int[0..4]`는 유효 `25`개지만 밀집 슬롯 `8×8=64`개(`102,228 B`, 체크섬 `13861007278259397536`). `{실측}`
- **상태 이름·값 길이**: `2d_long_str`(`132,829 B`)는 `2b_long_int`(`104,028 B`) 대비 `36 B` 긴 enum 값(`50×16`)으로 **`+28,801 B`** 증가했다(`2a_short_int` `101,577 B` vs `2c_short_str` `102,379 B`). `{실측}`
- **규칙 OR 병합 및 `q.` vs `query.` (`50`블록 × `16`퍼뮤테이션, 기준 `3a_r0` `101,577 B`)**: `3b_r1_or16_q`(`128,928 B`, **`+27,351 B`**) vs `3c_r4_or4_q`(`137,878 B`, `+36,301 B`) vs `3d_r16_q`(`173,878 B`, **`+72,301 B`, `2.64×`**). `query.`를 `q.`로 축약하면 `3e_r16_query`(`177,077 B`) → `3d_r16_q`(`173,878 B`), `3f_r1_or16_query`(`132,127 B`) → `3b_r1_or16_q`(`128,928 B`)로 각각 **`-3,199 B`**(약 `-3,200 B`) 절감된다. `{실측}`
- **컴포넌트 와이어 감사 (`4_component_wire_audit`, 10종 중 `7/10` 전송)**: `StartGame` NBT 전송 **`7종`**(`minecraft:collision_box`, `minecraft:destructible_by_mining`, `minecraft:friction`, `minecraft:geometry`, `minecraft:light_emission`, `minecraft:material_instances`, `minecraft:selection_box`), 서버 측 스트립 **`3종`**(`minecraft:flammable`, `minecraft:map_color`, `minecraft:loot`). `{실측}`
- **트레이트 vs 수동 enum (`50`블록)**: `placement_direction(cardinal_direction)`(`109,477 B`) vs 수동(`102,227 B`) = **`+7,250 B` (`+145 B/blk`)**; `placement_direction(facing_direction)`(`109,478 B`) vs 수동(`102,527 B`) = **`+6,951 B` (`+139 B/blk`)** 와이어 오버헤드 발생. `{실측}`
- **블록 분할 트레이드오프 (`256`총 퍼뮤테이션, 기준 `89,536 B`)**: `1×256`(`89,811 B`, **`+275 B`**) vs `16×16`(`93,383 B`, **`+3,847 B`, `14.0×`** 큰 `StartGame` 증분); 동일 `16`총 퍼뮤테이션의 `4×4`(`90,449 B`) vs `16×1`(`92,599 B`). `{실측}`

## 보류 항목 (PENDING)

1. **실제 클라이언트 NEL MCP 실측 (`A·5`, `C·19`, 클라이언트 블롭 캐시 적중률, GPU 아틀라스/퍼뮤테이션 로딩 시간)**
   - 원인: 현재 부팅 환경에서 `Microsoft.MinecraftUWP_8wekyb3d8bbwe`가 등록되어 있지 않아 클라이언트를 기동할 수 없다.
   - `run-nel-client-trial.mjs`는 `--dry-run` 검증만 완료했다.

## 재실행 방법

### BDS `1.26.71.1` 기동·리로드 실측

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File trials/server-join-and-chunks/run-bds-trial.ps1 `
  -BdsDir '<path-to-disposable-bds-1.26.71.1>'
```

### Go NetherNet 와이어 프로브 (`run-wire-probe.go`)

임시 빌드 디렉터리에 `run-wire-probe.go`를 `main.go`로 복사하고 `gophertunnel@v1.64.0`과 `go-nethernet`으로 빌드한다(저장소에 `go.mod`/`go.sum`/바이너리를 남기지 않기 위함):

```powershell
# go.mod에 github.com/sandertv/gophertunnel v1.64.0, github.com/df-mc/go-nethernet 지정 후:
go mod tidy
go build -o wireprobe.exe .

# 단일 접속 타임라인 캡처
./wireprobe.exe -mode single -addr http://127.0.0.1:19532 -user Probe -radius 12 -post-spawn-ms 1500 -timeline=true

# 동시 10명 접속 벤치마크
./wireprobe.exe -mode concurrent -clients 10 -addr http://127.0.0.1:19532 -radius 8 -post-spawn-ms 800

# 패킷 레이트 리미터 버스트 테스트 (ID 356 / 9 / 97)
./wireprobe.exe -mode single -addr http://127.0.0.1:19532 -radius 6 -burst-pkt matchmaking_cancel -burst-count 30
```

### NEL MCP 클라이언트 실행기 (Node 22+)

```powershell
node trials/server-join-and-chunks/run-nel-client-trial.mjs `
  --case pack-policy --label req-on-cold --action decline --dry-run

node trials/server-join-and-chunks/run-nel-client-trial.mjs `
  --case join-time --label pack-10mb --runs 5 --join-button 640,420 --dry-run
```
