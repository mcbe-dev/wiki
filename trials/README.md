# 실측·시험 키트 (`trials/`)

게임 실측용 팩 생성기, 관찰 스크립트, 재현 절차를 담은 폴더다. 각 폴더의 `README.md`에서 대상 빌드와 실행 방법을 확인한다.

| 폴더 | 설명 |
| --- | --- |
| [inventory-extension/](./inventory-extension/README.md) | `common.inventory_panel`에 `ext.root` 확장 패널을 붙이는 리소스 팩 실험 |
| [meridian-vault/](./meridian-vault/README.md) | Meridian Vault 필드 실측 관찰 스크립트(`observer.js`) 및 재현 절차 (Windows 1.26.71.1) |
| [pack-art/](./pack-art/README.md) | 텍스처·알파·트랙 대조용 팩 생성기 (`generate.py`, `alpha.py`, `tracks.py`, Windows 1.26.71.1) |
| [particle-contact/](./particle-contact/README.md) | 파티클 접촉·만료 대조용 팩 생성기 (`generate.py`, `shared.py`, `angle.py`) |
| [r101-160/](./r101-160/README.md) | Bedrock R101–R160 런타임 실측 키트 (Windows 1.26.71.1, 결과는 `native-notes/runtime-trials-1-26-71/`) |
| [r161-190/](./r161-190/README.md) | R161–R190 Vibrant Visuals 화면 필터 연구 키트 (결과는 `native-notes/runtime-trials-1-26-71/`) |
| [render-layers/](./render-layers/README.md) | Layer Lab 렌더 레이어 대조용 팩 생성기 (`generate.py`, `spin.py`, Windows 1.26.71.1) |
| [render-masks/](./render-masks/README.md) | 엔티티 마스크·스텐실 프로브 생성기 (`native-notes/render-masks/findings.md` 대응, Windows 1.26.71.1) |
