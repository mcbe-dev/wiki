# 넷이즈 가이드 대조 기록

넷이즈 중국판 개발 가이드(`MCNeteaseDevs/netease-bedrock-wiki`, 커밋 `894160b`의 `mcguide/`)를 국제판 Windows 클라이언트(1.26.65·1.26.70.3)와 Linux BDS(1.26.70.3)로 대조한 과제·결과·부속 자료다.

| 파일 | 제목 및 범위 |
| --- | --- |
| [identifiers.md](./identifiers.md) | **넷이즈 가이드 식별자 목록 (바이너리 대조용)** — 가이드에서 뽑은 909개 문자열의 Linux BDS 1.26.70.3 `strings -n 4` 대조 |
| [identifiers-client.md](./identifiers-client.md) | **넷이즈 식별자의 클라이언트 존재 여부** — Windows 클라이언트 `Minecraft.Windows.exe` 1.26.65·1.26.70.3 대조 (있음 264, 없음 609, 짧음 36) |
| [tasks-reverse.md](./tasks-reverse.md) | **넷이즈 가이드 대조: 리버싱 과제 (2026-12-13)** — 국제판 클라이언트 바이너리 정적 확인 항목 R-N01~R-N09 |
| [results-reverse.md](./results-reverse.md) | **넷이즈 가이드 대조: 클라이언트 리버싱 결과** — Windows 클라이언트 1.26.65(일부 1.26.70.3) 정적 판독 R-N01~R-N09 |
| [tasks-measure.md](./tasks-measure.md) | **넷이즈 가이드 대조: 게임 실측 과제 (2026-12-13)** — 게임 클라이언트 실측 항목 M-N01~M-N21 |
| [results-measure.md](./results-measure.md) | **넷이즈 가이드 대조: 게임 실측 결과 (2026-12-13 ~ 14)** — Windows 클라이언트 1.26.70.3 실측 결과 M-N01~M-N21 |
| [bds-1-26-70/RESULTS.md](./bds-1-26-70/RESULTS.md) | **NetEase 가이드 비교 프로브 결과 (BDS 1.26.70.3, Linux)** — 서버 쪽 컴포넌트·레시피·물리·팩 제거 프로브 N01~N20 (`gen.py`, `src/`, `client/`, `logs/`) |
| [measure-packs/README.md](./measure-packs/README.md) | **실측 팩 소스** — `results-measure.md` 실측 팩 생성기(`kit.mjs`, `cases/`)와 촬영·로그(`shots/`, `logs/`) |
