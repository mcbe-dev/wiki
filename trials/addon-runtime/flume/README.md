# Flume · 호퍼 보관함

Windows 정식판 1.26.71.1 로컬 서바이벌에서 행동 팩 하나만 켰다. 평지, 명령 허용, 실험 기능·LAN·멀티플레이 끔, 한국어, 클래식 UI, 마우스와 키보드다. 팩 최소 엔진과 블록 포맷은 1.26.70, 스크립트는 안정판 `@minecraft/server` 2.12.0이다. 저장소 루트에서 Node.js 22 이상과 설치된 의존성으로 아래 명령을 실행한다. 출력 폴더는 새 경로로 지정한다.

```sh
node trials/addon-runtime/flume/build.mjs build/flume
node --test scripts/flume.test.mjs
```

## 직접 만들기

`Flume.mcpack`을 가져와 활성화한다. 일반판은 명령을 실행하거나 월드에 설비를 만들어 주지 않는다.

1. 2×2 격자에서 [상자와 구리 주괴를 하나씩](../../../static/img/design/addon-runtime/flume/flumeCraft.png) 놓고 [Flume Crate를 가져간다](../../../static/img/design/addon-runtime/flume/flumeMade.png). 일반판에서는 재료를 명령으로 받고 수동 제작·설치한 뒤 `/testforblock 8 -59 7 flume:crate`로 위치를 확인했다.
2. [설비 배치](../../../static/img/design/addon-runtime/flume/flumeTower.png)처럼 위에서부터 통 → 아래를 향한 호퍼 → 보관함 → 옆을 향한 호퍼로 연결한다. 아래 호퍼의 출구에 통을 놓고 반대편에 레드스톤 블록을 붙인다. 시험에서는 보관함 이외의 설비를 명령으로 배치했다. 아래는 보관함을 미리 설치한 경우의 재현 명령이다.

```mcfunction
setblock 7 -60 7 redstone_block
setblock 9 -60 7 barrel
setblock 8 -60 7 hopper ["facing_direction"=5]
setblock 8 -58 7 hopper
setblock 8 -57 7 barrel
replaceitem block 8 -57 7 slot.container 0 diamond 4
```

3. 몇 초 뒤 보관함을 열면 [다이아몬드 네 개](../../../static/img/design/addon-runtime/flume/flumeLoaded.png)가 있다. 열린 상태에서 Bedrock MCP로 로컬 플레이어의 `/setblock 7 -60 7 air`를 실행했다. [빈 보관함](../../../static/img/design/addon-runtime/flume/flumeUnloaded.png)을 닫고 [옆 통](../../../static/img/design/addon-runtime/flume/flumeOutput.png)을 열어 네 개를 확인했다. 명령 대신 지연 회로로 잠금을 풀도록 배치할 수도 있다. 회로 쪽은 시험하지 않았다.
4. [패킷과 스크립트 기록](../results/flume.json)의 `demo`에서 보관함은 창 3, 옆 통은 창 4였다. 창 3의 첫 슬롯은 4 → 3 → 2 → 1 → 0이 됐다. 창을 닫은 것은 그 뒤다. 중복 패킷 행을 아이템 증가로 세지 않는다. 일반판 파일 다섯 개는 실제 플레이한 월드의 BP와 일치했다.

## 동작 범위

[블록 정의](build.mjs)는 [컨테이너](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_block_entity?view=minecraft-bedrock-stable)의 `slot_count`와 `title`을 사용한다. `show_ui_on_interaction`은 생략했다. [1.26.70 변경 기록](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog)의 블록 인벤토리와 별도로 호퍼에 이송을 맡길 수 있는지는 실물로 확인했다.

- [틱 처리](main.js)는 아래 호퍼의 출구 방향을 제한하지 않는다. 위와 사방의 호퍼는 출구가 보관함을 향해야 한다. 확인한 `facing_direction`은 아래 0, 북 2, 남 3, 서 4, 동 5다. `toggle_bit`가 거짓인 호퍼만 처리한다. 이웃 청크가 없어 블록을 얻지 못하면 그 방향을 건너뛴다.
- [이송](route.js)은 8틱마다 아래로 하나를 먼저 내보내고 위·서·동·북·남 순서로 물건을 하나씩 받을 수 있다. 이전 슬롯과 합칠 수 있으면 먼저 합친다. 물건의 복사본으로 수량을 바꾸고 받는 쪽 쓰기가 예외를 던지면 원래 칸을 복구한다. 두 쓰기를 하나의 원자적 명령으로 보장하지 않는다.
- 속도, 순서와 충돌 처리는 예제의 규칙이다. 다른 팩의 동시 쓰기, 호퍼 광산 수레, 대규모 성능, 청크 경계에서 반복 로딩, 명령 비허용, 모바일·원격 멀티플레이는 확인하지 않았다.

## 실험판

```sh
node trials/addon-runtime/flume/build.mjs build/flume-lab lab
node trials/addon-runtime/keyring/survival.mjs build/flume-lab PATH_TO_CLOSED_CREATIVE_FLAT build/FlumeLab.mcworld
```

**별도 폐기용 평지에서만** 사용한다. 원본은 Y −60에 서는 크리에이티브 평지를 저장하고 닫은 폴더다. 원본에서 명령을 허용하고 실험과 멀티플레이를 끈다. [변환기](../keyring/survival.mjs)는 기존 저장 DB를 복사하지 않는다. [실험 명령](lab.js)은 플레이어를 이동시키고 시간과 난이도 등을 바꾸며 `6 -60 6`에서 `28 -55 28`까지 비운다. 일반판과 함께 켜지 않는다.

`/scriptevent flume:lab bench`를 실행하고 9초 이상 기다린다. 채팅의 `FM` 뒤에 틱·단계·조건별 수량이 나온다. `start`에서 100틱 뒤 `end`를 비교하고, 잠금 대조는 전력을 제거하고 40틱 뒤 `unlock`도 본다.

| 조건 | 결과 |
| --- | --- |
| `lineBarrel`, `linePlain`, `line` | 아래·가운데·위 0·2·3에서 각각 5·0·0, 0·2·3, 5·0·0 |
| `sideBarrel`, `sidePlain`, `side` | 네 옆면에 사과를 1·2·3·4개 넣어 가운데 10, 0, 10 |
| `inLock`, `outLock` | 전력을 끊은 뒤에만 입력 3개와 출력 2개가 각각 이동 |
| `away`, `full` | 반대쪽 출구와 꽉 찬 목적지에서는 원래 호퍼에 3개 유지 |
| `mix` | 보관함 마지막 칸의 사과 63개가 64개가 됐다. 입력의 첫 칸 막대기는 남고 두 번째 칸 사과 하나가 이동했다 |
| `tag`, `named` | 곡괭이의 이름·설명·동적 속성 47, 종이 세 장의 이름·설명 유지 |

첫 실험은 종이에 동적 속성을 쓰려다 묶을 수 있는 아이템에서 지원하지 않는다는 예외로 중단됐다. `firstAttempt`에 기록하고, 해당 검사를 곡괭이로 옮긴 뒤 전체 13조건을 다시 실행했다.

창을 연 채로 비교하는 실험은 `/scriptevent flume:lab open`으로 시작한다. [빈 보관함](../../../static/img/design/addon-runtime/flume/flumeEmpty.png)을 열고 같은 플레이어의 명령을 Bedrock MCP로 보냈다. 마지막 단어를 `feed`로 바꾸면 [옆에서 다이아몬드 세 개](../../../static/img/design/addon-runtime/flume/flumeFeed.png)가 들어온다. `drain`으로 아래 호퍼의 전력을 끊어 [빈 화면](../../../static/img/design/addon-runtime/flume/flumeDrain.png)과 호퍼 안의 세 개를 확인했다. 이 비교는 첫 월드에서 수행했다. `open`은 실패했던 속성 시험을 실행하지 않는다.

[네이티브 판독](../../../native-notes/addon-runtime/flume.md)은 블록 액터 종류별 후보와 인벤토리 접근자 등록을 다룬다.
