# 서버 접속·청크 실측 키트 (`server-join-and-chunks/`)

2026-12-29, Windows Bedrock Dedicated Server(BDS) `1.26.71.1` 일회용 환경 실측 결과와, 추후 클라이언트 부팅 환경에서 바로 실행할 수 있는 NEL MCP 자동화 스크립트를 담은 폴더다. 정적 바이너리 판독은 [bds-1-26-71-chunks-and-limits.md](../../native-notes/bds-1-26-71-chunks-and-limits.md)와 대응한다.

## 대상 빌드

- 제품: Minecraft Bedrock Dedicated Server (Windows) `1.26.71.1`
- 배포 아카이브: `bedrock-server-1.26.71.1-win.zip` (`92,979,311` bytes, SHA-256 `EB4E3845B3D4BB31B4BBB520FA0C102E4106E2F94DF3DD9B17DC57273D2D29ED`)
- 실행 파일: `bedrock_server.exe` (`244,324,208` bytes, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`)
- 기동 로그가 보고한 메타데이터: `Build ID: 54583804`, `Branch: r/26_u7`, `Commit ID: 4f07d80ab7d80d640a3840c9adb577d6051df61e`, `Configuration: Publish`
- 격리 `server.properties`: `server-port=19532`, `online-mode=false`, `allow-list=false`, `enable-lan-visibility=false`, `level-name=trial-world`, `server-name=wiki-trial-12671`

참조 원본(`references/binaries/bds/1.26.71.1/windows/`)은 수정하지 않고 스크래치 사본에서만 실행했다. 월드 DB·바이너리는 저장소에 포함하지 않는다.

## 포함된 파일

| 파일 | 역할 |
| --- | --- |
| [run-bds-trial.ps1](./run-bds-trial.ps1) | Windows BDS 일회용 부팅, `reloadpacketlimitconfig` 라이브 리로드, `server.properties` 경계값 재부팅 자동화 (PowerShell 5.1) |
| [bds-1-26-71-results.json](./bds-1-26-71-results.json) | 9회 부팅 및 6회 리로드의 구조화 실측 결과 원본 |
| [bds-1-26-71-logs.txt](./bds-1-26-71-logs.txt) | 전체 STDOUT/STDERR 캡처 로그 (368줄) |
| [run-nel-client-trial.mjs](./run-nel-client-trial.mjs) | `A·5`(팩 정책) 및 `C·19`(접속 지연)용 NEL MCP 클라이언트 실행기 (Node 22+, 추가 npm 의존성 없음) |

## 실측 완료 (Windows BDS `1.26.71.1`)

총 9회 부팅 모두 `Server started.` 도달, `stop` 명령으로 정상 종료(`exitCode: 0`, `forcedKill: false`, `stderr` 0줄)했다.

### 1. 기본 기동 (`default_boot`)

- 바인드 로그: `Accepting clients on [::]:19532` (듀얼 스택 와일드카드 바인드)
- 시그널링: `online-mode=false`에서도 `Signed in to signaling service successfully` 출력
- 프로파일러: `Profiler config ('bootstrap.json') load result: success=1, errorMessage=(null)`
- 패킷 제한 설정: 정상 로드 시 별도 기동 INFO 로그는 출력되지 않음
- 팩 스택: `Pack Stack - None`

### 2. `reloadpacketlimitconfig` 라이브 리로드

기본 5개 그룹을 유지한 채 패킷 ID `[175, 69]`용 `BucketPacketLimitAlgorithm` 그룹을 추가하고 경계값을 하나씩 바꿔 라이브 리로드했다.

| 케이스 | `drainRatePerSec` | `maxBucketSize` | 기대 | 실제 콘솔 출력 |
| --- | ---: | ---: | --- | --- |
| `valid_custom_175_69` | `20` | `40` | 허용 | `INFO] Packet limit config updated` |
| `drain_rate_neg_1` | `-1` | `40` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `drain_rate_10001` | `10001` | `40` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `max_bucket_0` | `20` | `0` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `max_bucket_10001` | `20` | `10001` | 거부 | `ERROR] Failed to load packet limit config: s` |
| `restore_shipped` | (기본값 복원) | (기본값 복원) | 허용 | `INFO] Packet limit config updated` |

- 유효 범위 밖의 4개 케이스는 모두 `ERROR`로 거부되었다.
- 다만 stdout에 출력된 오류 본문은 필드명이나 허용 범위가 아닌 **리터럴 한 글자 `s`**(`Failed to load packet limit config: s`)였다. 로그 문자열 검증 시 `s` 절단 현상을 고려해야 하며, `bds-1-26-71-logs.txt` 원문에서 `\x00` 등 숨은 바이트는 없음을 확인했다.

### 3. `server.properties` 경계값 기동 동작

| 케이스 | 덮어쓴 속성 | `Server started.` | 클램프 경고/INFO 로그 | `exitCode` / `forcedKill` |
| --- | --- | --- | --- | --- |
| `view_distance_2` | `view-distance=2` | 예 | 없음 (원본 `"2"` 그대로 에코) | `0` / `false` |
| `tick_distance_2` | `tick-distance=2` | 예 | 없음 (원본 `"2"` 그대로 에코) | `0` / `false` |
| `tick_distance_20` | `tick-distance=20` | 예 | 없음 (원본 `"20"` 그대로 에코) | `0` / `false` |
| `compression_snappy_512` | `compression-algorithm=snappy`, `compression-threshold=512` | 예 | 없음 | `0` / `false` |
| `compression_zlib_0` | `compression-algorithm=zlib`, `compression-threshold=0` | 예 | 없음 | `0` / `false` |
| `compression_zlib_1` | `compression-algorithm=zlib`, `compression-threshold=1` | 예 | 없음 | `0` / `false` |
| `max_threads_2` | `max-threads=2` | 예 | 없음 | `0` / `false` |
| `max_threads_8` | `max-threads=8` | 예 | 없음 | `0` / `false` |

- **운영 관찰 포인트**: BDS `1.26.71.1`은 기동 로그 `Contents of server.properties: {...}`에 파일의 **클램프 전 원본 값**을 그대로 출력하고, `view-distance=2`나 `tick-distance=2`/`20`에 대해 콘솔 경고나 INFO를 내지 않는다. 내부 클램프 범위(`view-distance >= 5`, `tick-distance [4, 12]`)는 [정적 판독](../../native-notes/bds-1-26-71-chunks-and-limits.md) 근거를 함께 참고한다.

## 보류 항목 (PENDING)

1. **실제 클라이언트 NEL MCP 실측 (`A·5`, `C·19`, 클라이언트 블롭 캐시 적중률)**
   - 원인: 현재 `C:\` Windows 부팅 환경에서 `Get-AppxPackage *Minecraft*` 결과가 비어 있다(`Microsoft.MinecraftUWP_8wekyb3d8bbwe` 미등록). 따라서 `Invoke-CommandInDesktopPackage`(`NelAiLaunch.exe`)로 클라이언트를 기동할 수 없다(`D:\XboxGames` 및 `D:\nel-ai`는 별도 `D:\` Windows 설치본에 귀속됨).
   - `run-nel-client-trial.mjs`는 `--dry-run`으로 CLI 파싱과 MCP JSON-RPC 페이로드(`state`, `screenshot` PNG, `content_log_tail`, `key`, `click`, `wait`) 검증만 완료했다. 실제 PNG 캡처와 지연 시간 측정은 UWP 패키지가 등록된 `D:\` 부팅 환경에서 실행한다.
2. **오프라인 Go 루프백 와이어 프로브**
   - `go version go1.26.1 windows/amd64`는 설치되어 있으나, `C:\Users\user\go\pkg\mod\github.com\sandertv`가 비어 있어(`gophertunnel` 오프라인 캐시 없음) 핸드셰이크·압축 협상·블롭 캐시 와이어 수준 실측은 보류했다.

## 재실행 방법

### BDS `1.26.71.1` 실측

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File trials/server-join-and-chunks/run-bds-trial.ps1 `
  -BdsDir 'C:\path\to\disposable-bds-1.26.71.1'
```

### NEL MCP 클라이언트 실행기 (Node 22+)

드라이 런(게임 없이 CLI 및 MCP 페이로드 검증):

```powershell
node trials/server-join-and-chunks/run-nel-client-trial.mjs `
  --case pack-policy --label req-on-cold --action decline --dry-run

node trials/server-join-and-chunks/run-nel-client-trial.mjs `
  --case join-time --label pack-10mb --runs 5 --join-button 640,420 --dry-run
```

실제 실행(`D:\` 부팅 환경에서 NEL MCP가 `127.0.0.1:18766`에서 활성화된 상태):

```powershell
# A·5: texturepack-required on/off × cold/warm 캐시 조합마다 라벨을 바꿔 실행
node trials/server-join-and-chunks/run-nel-client-trial.mjs `
  --url http://127.0.0.1:18766/mcp `
  --token-file C:\path\to\nel-token.txt `
  --case pack-policy `
  --label req-on-cold `
  --action decline `
  --server 127.0.0.1:19532

# C·19: 팩 크기별 반복 접속 지연 측정 및 PNG 스크린샷 저장
node trials/server-join-and-chunks/run-nel-client-trial.mjs `
  --url http://127.0.0.1:18766/mcp `
  --token-file C:\path\to\nel-token.txt `
  --case join-time `
  --label pack-10mb `
  --runs 5 `
  --join-button 640,420 `
  --server 127.0.0.1:19532
```

토큰은 `--token-file` 대신 환경 변수 `NEL_MCP_TOKEN`으로도 전달할 수 있다. 출력 PNG와 JSON 요약은 기본으로 `trials/server-join-and-chunks/screenshots/`에 저장되며 `--out-dir`로 변경할 수 있다.
