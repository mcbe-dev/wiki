# RouteBadge · 커스텀 블록 보관함 안내

**호환성 확인용 RP다.** [26.70 정식판 변경 로그](https://feedback.minecraft.net/hc/en-us/articles/50315932701837-Minecraft-Bedrock-Edition-26-70-Changelog)는 제작자에게 이 UI를 수정하지 말 것을 권하며 향후 호환을 보장하지 않는다. [Signalbox 일반판](../signalbox/README.md)은 혼자서 작동한다. 시험용 월드에만 이 리소스 팩을 추가하고, 제목이나 슬롯이 사라지면 팩을 빼고 다시 들어간다.

Windows 1.26.71.1 정식판, 한국어 클래식 UI, 마우스와 키보드, 로컬 평지, 명령 허용, 실험 기능·LAN·멀티플레이 끔에서 실측했다. 행동 팩과 블록은 1.26.70, 스크립트는 안정판 `@minecraft/server` 2.12.0이다. RP에는 스크립트가 없다. 저장소 루트에서 Node.js 22 이상과 설치된 의존성으로 실행한다. 경로마다 아직 없는 폴더를 쓴다.

```sh
node trials/addon-runtime/routebadge/build.mjs build/routebadge
node --test scripts/routebadge.test.mjs
```

## 화면 적용

출력된 `RouteBadge.mcpack`은 RP 한 개다. [같은 코드](routebadge.json)를 `ui/data_driven_container_screen.json`에 넣는다. `panel_top_half`에서 `$container_title`을 복사하고 `controls` 끝에 라벨을 추가한다. `ignored`로 해당 제목에서만 생성한다. 출력 문구는 언어 파일을 통해 읽는 고정 안내다.

[기본 창](../../../static/img/design/addon-runtime/signalbox/sbBefore.png)과 같은 서바이벌 배치에서 비교했다. [공개 블록 보관함 예제](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/data_driven_container_screen.json)의 위쪽 패널을 기준으로 하고, [상자 화면](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/chest_screen.json)은 별도 대조로 삼았다. 기준 BP의 SHA-256과 초기 물건 구성이 일치한다. 시험용 월드의 빈 위치를 사용한다. 아래 명령은 기존 블록과 해당 칸을 덮어쓴다.

```mcfunction
/tp @s 8.5 -60 4.5 0 16
/setblock 8 -60 8 signalbox:relay
/replaceitem block 8 -60 8 slot.container 0 apple 2
/replaceitem block 8 -60 8 slot.container 4 diamond 4
/replaceitem block 8 -60 8 slot.container 8 paper 3
```

1. [우클릭으로 연 9칸 창](../../../static/img/design/addon-runtime/routebadge/rbBefore.png)에 파란 안내와 원래 제목을 확인한다. `9 -60 8`을 레드스톤 블록으로 바꿔 [양끝이 교환되는 동안 창이 유지되는지](../../../static/img/design/addon-runtime/routebadge/rbAfter.png) 본다. 실측에서는 창이 열린 채 로컬 플레이어 도구로 명령을 전달했다.
2. 종이 3개를 직접 단축바로 옮기고 [닫았다가 다시 연다](../../../static/img/design/addon-runtime/routebadge/rbReturn.png). 안내와 슬롯이 남고, 종이는 단축바에 있다.
3. 실패 조건을 확인한 별도 대조에서 같은 패치 바이트를 `ui/routebadge.json`에 놓고 `ui/_ui_defs.json`으로 등록했다. [제목과 보관함 슬롯이 전부 사라졌다](../../../static/img/design/addon-runtime/routebadge/rbLost.png). 창 종류 37과 전력에 따른 두 칸의 변경 패킷은 그대로 왔다. 이 결과는 이 패치와 해당 빌드에 한정한다.

## 시험용 구성

```sh
node trials/addon-runtime/routebadge/build.mjs build/routebadge-pair pair
node trials/addon-runtime/routebadge/build.mjs build/routebadge-path separate
node trials/addon-runtime/routebadge/build.mjs build/routebadge-lab lab
node trials/addon-runtime/routebadge/build.mjs build/routebadge-keys locale
```

새로 만든 폐기용 월드마다 각 출력의 `behavior_packs`, `resource_packs`와 `world_*.json`을 한 세트씩 적용한다. `pair`와 `separate`는 위 서바이벌 조건에 대응한다. 실패 대조인 `separate`는 배포용 RP 파일을 만들지 않는다. `lab`과 `locale`은 크리에이티브용이다. [Signalbox 시험 동작](../signalbox/lab.js)은 위치와 블록, 인벤토리, 시간과 게임 규칙 등을 바꾼다. `SB_LAB` 표식을 확인하고 한 명으로 실행한다.

- `lab`에서 `/scriptevent signalbox:lab place relay`로 첫 보관함을 놓고 한 번씩 열고 닫는다. 끝의 `relay`를 차례로 `control`, `chest`, `barrel`로 바꾼다. 설치마다 25틱 이상 기다린다. [다른 제목](../../../static/img/design/addon-runtime/routebadge/rbControl.png)에서는 파란 안내가 없고, [일반 상자](../../../static/img/design/addon-runtime/routebadge/rbChest.png)와 [통](../../../static/img/design/addon-runtime/routebadge/rbBarrel.png)에서만 상자 파일에 추가한 빨간 `CHEST` 표식이 보였다.
- `/setblock 8 -60 8 routebadge:other`로 다른 식별자를 가진 블록을 놓고 가운데에 금괴 6개를 넣었다. 이 블록도 제목이 `Signal Box`여서 [파란 안내가 잘못 붙었다](../../../static/img/design/addon-runtime/routebadge/rbOther.png). 이 블록에는 양끝을 바꾸는 컴포넌트가 없다.
- `locale`에서 먼저 `relay`를 같은 방식으로 설치한다. 이어 `/setblock 8 -60 8 routebadge:first`의 식별자를 `routebadge:second`, `routebadge:vanilla`로 바꿔 가며 각각 연다. [생성기](build.mjs)의 `locale` 분기가 언어 키와 조건을 함께 추가한다.

| `container.title` 원본 | 한국어 화면에 표시된 제목 | 생성된 표식 |
| --- | --- | --- |
| `Signal Box` | Signal Box | 전력 안내 |
| `routebadge.box.one` | Signal Box | [KEY 1](../../../static/img/design/addon-runtime/routebadge/rbKeyOne.png) |
| `routebadge.box.two` | Signal Box | [KEY 2](../../../static/img/design/addon-runtime/routebadge/rbKeyTwo.png) |
| `tile.chest.name` | 상자 | [VANILLA KEY](../../../static/img/design/addon-runtime/routebadge/rbVanillaKey.png) |

제목만으로 창을 고를 때는 팩 전용 번역 키를 쓰고 조건에서 그 원본을 비교한다. 두 번째 분기의 예는 `(not ($routebadge_title = 'routebadge.box.two'))`다. 같은 키를 다른 팩이 재사용할 수 있고, 라벨은 권한 검사 역할을 하지 않는다. 영어 표시와 모바일·포켓 UI, 다른 UI 팩을 겹친 환경, 원격 멀티플레이는 확인하지 않았다.

[수신 패킷과 컨트롤 경로](../results/routebadge.json) · [클라이언트의 화면 선택](../../../native-notes/addon-runtime/routebadge.md)
