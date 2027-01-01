# 팩과 버전

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 16쪽 중 본문 15쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### B · manifest 3 작성자 필드의 전달 경로 차이

서버에서 받은 팩의 Windows 1.26.65 결과가 로컬 설치나 월드 가져오기에도 적용되는지는 미확인이다.

**완료 기준**  동일한 팩에서 authors 유무만 바꾼다. 로컬 개발 폴더·가져오기·서버 배포별 등록 여부와 콘텐츠 로그를 수집한다.

[manifest.mdx L36](../../docs/basics/manifest.mdx#L36) · [pack-delivery-debugging.mdx L20](../../docs/guides/pack-delivery-debugging.mdx#L20)

## 주제 보강 후보

- [복수 팩 호환성 검사](../../docs/guides/pack-delivery-debugging.mdx) — 플레이어 정의, UI 변경, 텍스처가 겹칠 때 순서별 승자와 병합 범위를 정리한다. 제목 일치 0쪽, 소제목 포함 1쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 57 |
| 네이티브 참조 | 11 |
| 두 신호가 같은 행 | 5 |
| 코드 표기 | 37 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 1 |
| 문서 표기 | 18 |
| 커뮤니티 언급 | 51 |
| 추론 표기 | 20 |
| 실측과 버전 언급 | 38 |
| 실측과 환경 언급 | 36 |
| 재현 자료 경로 | 33 |
| 추가 확인 후보 | 48 |
| 충돌 표시 후보 | 11 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [basics/file-formats](../../docs/basics/file-formats.mdx) | 0 | 6 | 2 | 12 | 0 | 0 |
| [basics/format-version](../../docs/basics/format-version.mdx) | 1 | 0 | 0 | 0 | 0 | 0 |
| [basics/glossary](../../docs/basics/glossary.mdx) | 1 | 0 | 0 | 1 | 0 | 0 |
| [basics/loading-and-debugging](../../docs/basics/loading-and-debugging.mdx) | 1 | 1 | 1 | 2 | 0 | 0 |
| [basics/manifest](../../docs/basics/manifest.mdx) | 1 | 9 | 0 | 3 | 0 | 1 |
| [basics/pack-delivery-and-encryption](../../docs/basics/pack-delivery-and-encryption.mdx) | 2 | 11 | 4 | 9 | 0 | 2 |
| [basics/pack-structure](../../docs/basics/pack-structure.mdx) | 1 | 3 | 1 | 2 | 0 | 0 |
| [basics/preview-26-70](../../docs/basics/preview-26-70.mdx) | 3 | 7 | 2 | 1 | 0 | 0 |
| [basics/release-26-70](../../docs/basics/release-26-70.mdx) | 2 | 7 | 0 | 3 | 0 | 0 |
| [basics/subpacks-and-capabilities](../../docs/basics/subpacks-and-capabilities.mdx) | 1 | 6 | 1 | 6 | 0 | 0 |
| [basics/version-history](../../docs/basics/version-history.mdx) | 2 | 1 | 0 | 8 | 0 | 0 |
| [basics/versions](../../docs/basics/versions.mdx) | 2 | 0 | 0 | 0 | 0 | 0 |
| [design/pack-definition-survey](../../docs/design/pack-definition-survey.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |
| [design/pack-runtime-traces](../../docs/design/pack-runtime-traces.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |
| [guides/pack-delivery-debugging](../../docs/guides/pack-delivery-debugging.mdx) | 1 | 6 | 0 | 1 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- basics/file-formats ([101](../../docs/basics/file-formats.mdx#L101), [105](../../docs/basics/file-formats.mdx#L105), [120](../../docs/basics/file-formats.mdx#L120), [124](../../docs/basics/file-formats.mdx#L124), [130](../../docs/basics/file-formats.mdx#L130), [131](../../docs/basics/file-formats.mdx#L131), [141](../../docs/basics/file-formats.mdx#L141), [148](../../docs/basics/file-formats.mdx#L148), [152](../../docs/basics/file-formats.mdx#L152), [157](../../docs/basics/file-formats.mdx#L157), [159](../../docs/basics/file-formats.mdx#L159), [165](../../docs/basics/file-formats.mdx#L165))
- basics/glossary ([19](../../docs/basics/glossary.mdx#L19))
- basics/loading-and-debugging ([42](../../docs/basics/loading-and-debugging.mdx#L42), [68](../../docs/basics/loading-and-debugging.mdx#L68))
- basics/manifest ([36](../../docs/basics/manifest.mdx#L36), [167](../../docs/basics/manifest.mdx#L167), [172](../../docs/basics/manifest.mdx#L172), [223](../../docs/basics/manifest.mdx#L223))
- basics/pack-delivery-and-encryption ([36](../../docs/basics/pack-delivery-and-encryption.mdx#L36), [47](../../docs/basics/pack-delivery-and-encryption.mdx#L47), [50](../../docs/basics/pack-delivery-and-encryption.mdx#L50), [101](../../docs/basics/pack-delivery-and-encryption.mdx#L101), [104](../../docs/basics/pack-delivery-and-encryption.mdx#L104), [129](../../docs/basics/pack-delivery-and-encryption.mdx#L129), [189](../../docs/basics/pack-delivery-and-encryption.mdx#L189), [207](../../docs/basics/pack-delivery-and-encryption.mdx#L207), [209](../../docs/basics/pack-delivery-and-encryption.mdx#L209), [212](../../docs/basics/pack-delivery-and-encryption.mdx#L212), [217](../../docs/basics/pack-delivery-and-encryption.mdx#L217))
- basics/pack-structure ([93](../../docs/basics/pack-structure.mdx#L93), [140](../../docs/basics/pack-structure.mdx#L140))
- basics/preview-26-70 ([87](../../docs/basics/preview-26-70.mdx#L87))
- basics/release-26-70 ([16](../../docs/basics/release-26-70.mdx#L16), [129](../../docs/basics/release-26-70.mdx#L129), [142](../../docs/basics/release-26-70.mdx#L142))
- basics/subpacks-and-capabilities ([67](../../docs/basics/subpacks-and-capabilities.mdx#L67), [73](../../docs/basics/subpacks-and-capabilities.mdx#L73), [74](../../docs/basics/subpacks-and-capabilities.mdx#L74), [143](../../docs/basics/subpacks-and-capabilities.mdx#L143), [171](../../docs/basics/subpacks-and-capabilities.mdx#L171), [178](../../docs/basics/subpacks-and-capabilities.mdx#L178), [181](../../docs/basics/subpacks-and-capabilities.mdx#L181), [206](../../docs/basics/subpacks-and-capabilities.mdx#L206))
- basics/version-history ([23](../../docs/basics/version-history.mdx#L23), [27](../../docs/basics/version-history.mdx#L27), [41](../../docs/basics/version-history.mdx#L41), [49](../../docs/basics/version-history.mdx#L49), [65](../../docs/basics/version-history.mdx#L65), [79](../../docs/basics/version-history.mdx#L79), [80](../../docs/basics/version-history.mdx#L80), [82](../../docs/basics/version-history.mdx#L82), [87](../../docs/basics/version-history.mdx#L87), [89](../../docs/basics/version-history.mdx#L89), [90](../../docs/basics/version-history.mdx#L90), [92](../../docs/basics/version-history.mdx#L92))
- guides/pack-delivery-debugging ([183](../../docs/guides/pack-delivery-debugging.mdx#L183), [213](../../docs/guides/pack-delivery-debugging.mdx#L213))
