# 로컬 입력 두 축을 월드의 수평 힘으로 바꾸기

Windows 정식판 1.26.71.1 x64, 기본 주소 `0x140000000`. [공통 빌드](graphics-switch.md)와 같은 SHA-256. REA 6.7.0 `inspect_pe_resources`의 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`로 대상을 식별했다. PE의 함수 범위와 RIP 상대 참조, 간접 호출 직전의 테이블을 확인하고 Capstone으로 아래 VA의 비교를 따라갔다. [실험 방법](../../trials/addon-runtime/README.md#pace) · [틱별 입력과 위치](../../trials/addon-runtime/results/pace.json)

## 이동 입력은 두 성분이다

[차량 실험](rover-steer.md)에서 찾은 경로를 같은 실행 파일에서 다시 대조했다. 문자열 `15086A434`의 `getMovementVector`를 가리키는 명령은 `148C8F521`과 `148CE13FC`다. 전자는 메서드 등록 함수 `148C8EAE0`에, 후자는 등록된 래퍼 `148CE0F60`에 있다. `148CE18AB–148CE18BB` 경로에서는 `140CDE4A0`에서 받은 포인터를 RBX에 둔다. `148CE18D0`에서 [RBX+10h]의 8바이트를 R14로 읽고 `148CE190C`가 결과 쪽 [RBP+148h]에 그대로 옮긴다.

이 복사로는 두 값의 의미나 순서를 정할 수 없다. 설치한 안정판 `@minecraft/server` 2.12.0의 `index.d.ts`에서 `getMovementVector(): Vector2`와 `Vector2`의 숫자 멤버 x, y를 확인했다. [InputInfo](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/inputinfo?view=minecraft-bedrock-stable#getmovementvector) · [Vector2](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/vector2?view=minecraft-bedrock-stable).

실제 사용 콜백 92회가 모두 `typeof input.z`에 `undefined`를 기록했다. 1번과 58번은 서로 다른 입력으로 없는 값을 곱해 수평 z에 넣었다. 둘 다 `NaN` 오류가 났다. 47번은 준비 로그만 있어 방향을 판정하지 않았다. 같은 조작을 57번에 다시 했다.

## 수평 힘의 좌표계

[넉백 래퍼](lasso.md)에서 `14BFBDFCA`와 `14BFBDFCE`가 [RBX]와 [RBX+4]에서 각각 수평 성분 하나를 읽는다. 제곱합의 제곱근(`14BFBDFE8`)에 `1503388D0`의 0.4를 곱한다. `14BFBE003`은 0.5를 별도 인자로 둔다. `14BFBE01F–14BFBE029`의 부호 변경은 두 수평 축 양쪽에 적용된다. 이 변환 구간에는 플레이어의 회전각을 적용하는 단계가 보이지 않는다. 여기서 입력 장치의 좌우 부호나 실제 플레이어의 이동량을 추정하지 않았다.

- 키보드 입력 9–32번에서 W는 항상 (0, 1), A는 (1, 0), W+D는 약 (−0.70711, 0.70711)이었다. 8방향마다 제자리에서 걸음을 시작했다. 회전각 0도에서 W가 +Z, A가 +X로 진행하고 90도에서 W가 −X, A가 +Z로 진행했다. 따라서 yaw를 라디안 a로 두고 왼쪽 벡터 (cos a, sin a), 앞 벡터 (−sin a, cos a)를 조합했다.
- 37–39번은 90도에서 W를 계속 누르는 동안 힘 없음, 축 이름만 변경, 회전 변환 순이다. 첫 위치 변화의 Z는 0, +0.2, 0이었다. 85–87번에서는 순서를 바꿨고 결과는 각각 0, +0.2, 0이었다. 180도에서 42번은 Z가 양수로 잠깐 바뀌고 43번은 계속 음수로 진행했다. 89번은 첫 틱에 제자리이고 3틱째에 양수였다. 수평 입력을 직접 월드 축으로 해석한 대조가 잘못된 방향으로 움직인 것이다.
- 70·72번은 게임패드 경로의 전진 0.5와 1을 비교했다. 75번은 두 축에 모두 1을 넣어 길이가 1보다 큰 입력이 들어왔다. 작은 값을 보존하고 단위 길이만 상한으로 삼은 것은 예제의 선택이다. 물리 스틱의 보정과 데드존은 시험하지 않았다.

힘을 주는 시점에 이미 걷고 있다. 플레이어의 실제 이동에는 보행, 입력 처리와 지면 상태가 함께 작용한다. 첫 위치 변화는 호출 인자나 정지한 표적에서 얻은 식과 같지 않다. 56번과 69번은 첫 틱에는 높이 변화가 없다가 3틱째에는 올라갔다. 이 관측만으로 한 틱 지연의 원인을 단정하지 않는다.
