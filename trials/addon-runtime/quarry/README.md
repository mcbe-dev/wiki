# Quarry Journal · 채굴 일지

Windows 정식판 1.26.71.1, 로컬 평지, 실험 기능 끔, 명령 켬. 영어 클래식 UI와 키보드·마우스에서 아래 BP와 RP만 사용했다. `@minecraft/server` 2.12.0을 요구한다. [실측값](../results/quarry.json) · [화면](../../../static/img/design/addon-runtime/quarry/) · [클라이언트 판독](../../../native-notes/addon-runtime/quarry.md)

## 실행

저장소 루트에서 설치를 마친 뒤 새 출력 경로로 빌드한다.

```sh
node trials/addon-runtime/quarry/build.mjs build/quarry-demo
node --test scripts/quarry.test.mjs
```

`build/quarry-demo/Quarry.mcaddon`을 가져와 **두 팩을 모두** 적용한다. 실측은 같은 출력의 폴더 두 개로 진행했다. 압축 안의 파일 21개와 월드 파일을 비교했다. 가져오기 화면은 확인하지 않았다.

1. 정면에 두세 칸 여유를 두고 `/quarry:sample`을 실행한다. 떠 있는 [책](../../../static/img/design/addon-runtime/quarry/book.png)을 우클릭한 뒤 창을 그대로 둔다. 100틱마다 [큰 값](../../../static/img/design/addon-runtime/quarry/sample-a.png)과 [반복값](../../../static/img/design/addon-runtime/quarry/sample-b.png)이 교체된다. 예시는 채굴 기록을 덮어쓰지 않는다.
2. Esc 또는 우측 상단의 X로 창을 닫는다. 명령 `/quarry:close`로 책도 없앨 수 있다. 책과 8블록보다 멀어지거나 1,200틱이 지나면 자동 정리한다. 명령을 다시 쓰면 이전 책을 정리한다.
3. `/quarry:open`과 우클릭으로 [초기값](../../../static/img/design/addon-runtime/quarry/fresh.png)을 확인한다. [스크립트](main.js)가 광석을 직접 캔 블록 수를 올린다. 곡괭이의 행운이나 섬세한 손길로 인한 드롭 수를 세지 않는다. 크리에이티브에서 놓았다가 다시 캐도 증가한다. 보상 지급용 기록에는 별도의 검사가 필요하다.
4. 다이아몬드 광석, 심층암 다이아몬드 광석, 에메랄드 광석, 돌을 직접 하나씩 캔다. 다시 열어 [다이아몬드 2와 에메랄드 1](../../../static/img/design/addon-runtime/quarry/mined.png)을 확인한다. [일반 상자](../../../static/img/design/addon-runtime/quarry/chest.png)의 사과 7개와 플레이어 칸을 확인한다.
5. 생존으로 전환한다. [금광석](../../../static/img/design/addon-runtime/quarry/blocked.png) 바로 앞에서는 소환을 거절했다. 다이아몬드 곡괭이로 [한 개를 캐고](../../../static/img/design/addon-runtime/quarry/pick.png) [세 종류의 기록](../../../static/img/design/addon-runtime/quarry/survival.png)을 읽었다. 종료 후 [재입장](../../../static/img/design/addon-runtime/quarry/returned.png)해 같은 수를 읽었다.
6. 별도 시험 월드에서만 `/quarry:sample` 직후 `/replaceitem entity @e[type=quarry:reader,c=1] slot.inventory 0 apple 3`로 [다른 묶음](../../../static/img/design/addon-runtime/quarry/replacement.png)을 넣었다. 약 5초 이상 기다렸다가 `/quarry:close`로 정리했을 때 [사과가 떨어졌고](../../../static/img/design/addon-runtime/quarry/drop.png) [3개를 회수](../../../static/img/design/addon-runtime/quarry/recovered.png)했다. 정리 시 바닥에 놓는 처리라 용암이나 다른 플레이어가 있는 곳에서의 회수는 보장할 수 없다.

## 설계

[codec.js](codec.js)는 길이 1~20의 음이 아닌 정수 표기만 받는다. 자릿수 하나씩 올려 최댓값에서 멈춘다. 동적 속성 `quarry:mined`에는 아홉 문자열의 JSON을 기록한다. `QL:`, `QA:`, `QB:` 뒤에 각각 `§e`와 `~`로 왼쪽을 채운 20자리 필드를 아홉 개 넣는다. 이름은 201 UTF-16 코드 단위이며 UTF-8로 210바이트다.

[ui.mjs](ui.mjs)는 이 이름표를 가진 책에만 적용한다. 실제 데이터는 0번 칸 종이의 `#hover_text`다. 잠금 안내는 뒤에 붙을 수 있어 필드마다 23바이트만 읽는다. `§e`를 유지하므로 숫자만 남겨 타입이 바뀌는 경우를 피했다. [이전 대조](../../../static/img/design/addon-runtime/quarry/numeric.png)에서 `!`를 지우는 식은 9개 중 4개만 표시했다. 한 칸짜리 설정에서 `private: true`는 두 번 모두 HUD에 남았다. `false`로 열렸다. `input_panel`의 `modal: true`를 쓴 판에서는 Esc를 여러 번 입력해도 창이 유지됐다. 최종판의 일반 패널에서는 Esc로 닫혔다. X를 좌표로 바로 눌렀을 때 한 번 남았고 포인터를 먼저 옮긴 뒤 클릭하면 닫혔다.

이 예제의 범위는 클래식 UI의 읽기 전용 표시다. 다른 UI 팩 또는 포켓 UI가 실제 종이를 노출할 수 있다. 잠금만으로 다른 사람의 접근이나 아이템 이동을 차단한다고 가정하지 않는다. 터치·컨트롤러·원격 멀티플레이와 다른 팩 조합은 미검증이다.
