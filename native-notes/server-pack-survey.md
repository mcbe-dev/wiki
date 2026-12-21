# 서버 팩의 입력 이름 대조 (2026-12-22)

[위키](../docs/design/server-pack-survey.mdx)에서 다룬 표본에 한정한다. 실행 중인 프로세스에는 접근하지 않고 설치 파일을 읽었다.

| Windows x64 파일 버전 | Minecraft.Windows.exe SHA-256 | vanilla UI 묶음 레코드 |
|---|---|---:|
| 1.26.71.1 | 8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad | 182 |
| Preview 1.27.0.22 | d135ee5663603ef25a5eca78b24e9d9bc5ad55de981a06bc51d7bede0546444d | 179 |

집계 결과를 results.json으로 저장한 뒤 설치 루트별로 실행한다. rows의 순서는 [고유 파일 수와 폴더 수, 바닐라 binding_name에 있음, EXE 첫 파일 오프셋 또는 -1]이다.

```sh
python -B scripts/compare-server-bindings.py results.json INSTALL_ROOT
```

두 설치본 모두 306개 중 같은 238개가 바닐라에 있다. #으로 시작하는 정확한 이름에 FNV-1a 32를 적용하고 리틀 엔디언 4바이트를 찾았다. NB-763의 #collection_length 값 0xd2db8f87로 방향을 확인했다.

| 바닐라에 있음 / 4바이트 발견 | 정식 | Preview |
|---|---:|---:|
| 예 / 예 | 230 | 234 |
| 예 / 아니요 | 8 | 4 |
| 아니요 / 예 | 19 | 20 |
| 아니요 / 아니요 | 49 | 48 |

- 정식판에서 #form_button_length (0x65aa6eda)와 #form_button_contents (0x03421724)는 파일 위치 0x65e4593과 0x65e45d4의 스택 쓰기 즉시값이다. 각각 뒤에 주소 전달과 호출이 있다. Preview 첫 일치는 0x9b5fa63과 0x9b5fa9d. 두 이름이 같은 자료형을 반환한다는 증거는 없다.
- #menu_slot_poll (0xe8290ae6)과 대조 이름 #bwsp_missing (0xa396e6d9)은 두 파일 모두 일치가 없다. #chat_text도 양쪽에서 일치가 없지만 바닐라에 있다. 실행 중 조립하는 값이나 다른 모듈은 검사하지 않았다.
- Preview에서만 일치한 다섯 이름은 #custom_multiselect_text, #custom_radio_text, #get_grid_size, #tab_button_label_text_color, #ench_window_slot_poll이다. 마지막 값 0x150f0724는 0x150ef304에서 앞뒤가 주소 테이블처럼 보이는 데이터에 걸린다. 바로 앞의 0x150f0714와 16 차이다. 등록 근거에서 제외한다. 나머지 네 이름은 정식 바닐라에도 있다.
- 다음 단계는 #menu_slot_poll 공급자를 전제하지 않고 COL-22의 빈 전역 대조군과 셀 출현을 비교하는 것이다. 차이가 나면 값 쓰기와 실제 보이기 변경의 순서를 분리한다. [기존 NB-763, NB-907](../native-binary/json-ui-1.26.70.3/18-collections-factory.md)는 다른 빌드의 길이 소비 쪽 근거다.

## 표본에서 읽은 brarchive 레이아웃

시작 8바이트 7d 27 25 b1 a0 52 70 26, 뒤의 little-endian u32 두 개는 항목 수 N과 상수 1이다. 항목 i는 16 + 256i에 시작한다. 첫 바이트만큼 UTF-8 이름을 읽고 +248과 +252에서 u32 상대 위치와 크기를 읽었다. 본문 기준점은 16 + 256N이다. 72개 모두 목록 순서로 직전 끝과 다음 시작이 같고 마지막 끝은 파일 길이와 같다. 크기 0도 허용한다. 상수 1의 의미와 이름의 최대 허용 길이는 확정하지 않았다. 정렬이나 간격이 다른 파일에는 이 판독기를 일반화하지 않는다.
