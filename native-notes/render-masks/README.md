# 렌더 마스크·깊이·스텐실 실측 원자료 (`render-masks/`)

Windows 1.26.71.1 클라이언트(`Minecraft.Windows.exe`) 정적 판독과 실측 근거, WebGL 뷰어 동작 명세, 클리핑 비교 점수·캡처를 모아 둔 폴더다. 결론은 `docs/` 사이트 페이지에 있고, 재현 팩과 생성 스크립트는 `addons/entity-clip-plane/`과 `trials/render-masks/`에 있다.

| 파일·폴더 | 내용 |
| --- | --- |
| [findings.md](./findings.md) | 머티리얼 상태, 깊이·스텐실 버퍼 흐름, 그리기 순서, 스텐실 비트, 파티클, 클리핑 방법 비교의 정적 판독과 실측 근거 |
| [webgl-behavior.md](./webgl-behavior.md) | Model Lab WebGL 렌더러가 Windows 1.26.71.1 일반 그래픽과 같은 결과를 내려면 지켜야 할 동작 명세와 검사 장면 |
| [scores.json](./scores.json) | 두꺼비(소환·사망 자세, 카메라 17곳) 클리핑 방법별 실루엣 IoU 원자료(`lost`, `leak`, `other`) |
| [scores-compact.json](./scores-compact.json) | `compact.py` 압축 방식(`toad`, `models`, `density`, `folded`, `folded_baseline`) 실루엣 IoU 원자료 |
| [captures/](./captures/) | 실측 캡처 14장 (`depth-func.jpg`, `faces-and-ops.jpg`, `methods-other-entities.jpg`, `methods-player.jpg`, `methods-vibrant-visuals.jpg`, `order-across-entities.jpg`, `particles-attached.jpg`, `particles-command.jpg`, `stencil-bit-1-shadow.jpg`, `stencil-bits.jpg`, `two-pass-overlap.jpg`, `two-pass-toad.jpg`, `views-below.jpg`, `views-level-above.jpg`) |

## 짝이 되는 경로

| 경로 | 역할 |
| --- | --- |
| [`docs/rendering/render-masks.mdx`](../../docs/rendering/render-masks.mdx) | 렌더 마스크 결론과 사용법 |
| [`docs/rendering/depth-and-stencil.mdx`](../../docs/rendering/depth-and-stencil.mdx) | 깊이·스텐실 버퍼 동작과 제한 |
| [`docs/rendering/materials-and-shaders.mdx`](../../docs/rendering/materials-and-shaders.mdx) | 머티리얼 상태(스텐실·깊이 절 포함) |
| [`docs/design/portal-clipping.mdx`](../../docs/design/portal-clipping.mdx) | 포털 클리핑 연구 과정과 기획 |
| [`addons/entity-clip-plane/`](../../addons/entity-clip-plane/README.md) | 배포용 재현 팩 (`bp/`, `rp/`, `README.md`) |
| [`trials/render-masks/`](../../trials/render-masks/README.md) | 시험 팩 생성·변환·측정 스크립트 (`alternatives.py`, `bake.py`, `clip.py`, `compact.py`, `kit.py`, `model.py`, `order.py`, `portal.py`, `sample.py`, `states.py`, `README.md`) |
