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

## 보류 항목 (PENDING)

1. **실제 클라이언트 NEL MCP 실측 (`A·5`, `C·19`, 클라이언트 블롭 캐시 적중률, GPU 아틀라스/퍼뮤테이션 로딩 시간)**
   - 원인: 현재 부팅 환경에서 `Microsoft.MinecraftUWP_8wekyb3d8bbwe`가 등록되어 있지 않아 클라이언트를 기동할 수 없다.
   - `run-nel-client-trial.mjs`는 `--dry-run` 검증만 완료했다.
2. **`cdn_config.json` 비어 있지 않은 `DownloadURL` 라이브 재현**
   - 루트 `cdn_config.json`의 평면 맵과 배열 스키마 모두 `ResourcePacksInfo.DownloadURL`이 빈 문자열로 돌아왔다. 유효한 CDN 매칭을 유발하는 정확한 스키마/조건(예: `system_resource_packs` 등록 등)은 추가 확인이 필요하다.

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
