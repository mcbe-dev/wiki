# rider-link

탑승자와 탈것 애니메이션 연동(1.26.71.1, Windows) 정적 판독 및 실측 자료.

| 경로 | 내용 |
| --- | --- |
| [findings.md](findings.md) | 좌석 위치 계산·`minecraft:rideable`·Molang·몸 회전 정적 판독, 1.26.71 실측 판정표, 재현 팩 구조와 한계 |
| [re-scripts/](re-scripts/) | 정적 판독 스크립트 7개 (`callers.py`, `decomp2.bat`, `dx.py`, `gd.py`, `hn.py`, `hs.py`, `xr.py`). `RE_TOOLS`, `RE_INPUTS`, `GHIDRA_PROJECTS` 환경 변수로 경로 지정 |
| [shots/](shots/) | 판정표 근거 스크린샷 13개 (`01`~`13`, PNG 12개·JPG 1개) |

## 연계 자료

- [docs/content/entities.mdx](../../docs/content/entities.mdx) — 사이트 본문 탑승 절 결론
- [addons/rider-link-kit/](../../addons/rider-link-kit/) — 최소 재현 팩 (`bp/`, `rp/`)

시험 월드 생성기(`build.mjs`, `rl:*` 엔티티)와 `.mcworld`는 저장소에 포함하지 않았다.
