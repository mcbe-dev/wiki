# R101–R190 대조

[전체 현황](../summary.md) · [시험 조건과 원자료](../../native-notes/runtime-trials-1-26-71/README.md)

두 CSV의 ID, 변형, 반복을 구분했다. 관찰에는 실패와 변화 없음도 들어간다. 관찰한 변형에 아직 재지 않은 지표가 있을 수 있다. 미지원 변형은 보류에서 제외한다.

| 구분 | CSV 행 | ID와 변형 쌍 | ID |
|---|---|---|---|
| observed | 357 | 119 | 51 |
| hold | 267 | 89 | 43 |
| unsupported | 6 | 2 | 2 |

전부 보류된 ID는 39개다. 일부 보류는 R152, R157, R177, R187이다. 초기 정적 판정이 근거 없음이고 보류가 있는 대상은 R108, R121, R122, R123, R146, R149, R150, R159, R160, R168, R187이다.

## 보류 사유별 준비

| CSV 사유 | 행 | 변형 | 시험 ID |
|---|---|---|---|
| needs touch HUD buttons (mobile run) | 168 | 56 | R131, R132, R133, R134, R135, R136, R137, R138, R139, R140, R141, R142, R143, R144, R145, R146, R147, R148, R149, R150, R153, R155, R158, R159, R160 |
| needs two clients (Android emulator pending) | 18 | 6 | R121, R122, R123 |
| biome border walk not run | 12 | 4 | R167, R168 |
| not run | 12 | 4 | R180, R188 |
| needs map item IDs from a filled map | 6 | 2 | R105 |
| private server measurement postponed by the user | 6 | 2 | R106 |
| needs two players | 6 | 2 | R108 |
| B/C: form button not clickable with is_showing_menu false (native: input mapping) | 6 | 2 | R152 |
| portal not run | 6 | 2 | R178 |
| needs consenting operator | 6 | 2 | R179 |
| needs two devices | 6 | 2 | R189 |
| B and scroll vector need touch | 3 | 1 | R157 |
| manual effects not run | 3 | 1 | R177 |
| reflective surface not in view; manual aim needed | 3 | 1 | R182 |
| manual aim needed | 3 | 1 | R182 |
| settings screen not captured | 3 | 1 | R187 |

## 시험별 상태

보류 사유의 원문과 각 상태의 CSV 행 번호는 [trials.json](../trials.json)에 있다. 장비 조건이 같아도 시험별로 성공 기준을 따로 적용한다.

| 시험 | 초기 정적 판정 | 관찰 | 보류 | 미지원 | 보류 변형 | 원본 |
|---|---|---|---|---|---|---|
| [R101](../../native-notes/r101-160/anim-render-expressions.md#L17) | 팩 수정 필요 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L2) |
| [R102](../../native-notes/r101-160/anim-render-expressions.md#L31) | 예상 변경 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L11) |
| [R103](../../native-notes/r101-160/forms-maps-actors.md#L14) | 근거 없음(실측만) | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L20) |
| [R104](../../native-notes/r101-160/forms-maps-actors.md#L23) | 팩 수정 필요 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L29) |
| [R105](../../native-notes/r101-160/forms-maps-actors.md#L41) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L38) |
| [R106](../../native-notes/r101-160/forms-maps-actors.md#L50) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L44) |
| [R107](../../native-notes/r101-160/anim-render-expressions.md#L148) | 팩 수정 필요 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L50) |
| [R108](../../native-notes/r101-160/forms-maps-actors.md#L122) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L59) |
| [R109](../../native-notes/r101-160/forms-maps-actors.md#L131) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L65) |
| [R110](../../native-notes/r101-160/anim-render-expressions.md#L76) | 원인 분리 근거 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L71) |
| [R111](../../native-notes/r101-160/anim-render-expressions.md#L97) | 원인 분리 근거 | 15 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L80) |
| [R112](../../native-notes/r101-160/anim-render-expressions.md#L109) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L95) |
| [R113](../../native-notes/r101-160/anim-render-expressions.md#L121) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L101) |
| [R114](../../native-notes/r101-160/anim-render-expressions.md#L139) | 원인 분리 근거 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L107) |
| [R115](../../native-notes/r101-160/anim-render-expressions.md#L130) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L116) |
| [R116](../../native-notes/r101-160/anim-render-expressions.md#L46) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L122) |
| [R117](../../native-notes/r101-160/forms-maps-actors.md#L32) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L128) |
| [R118](../../native-notes/r101-160/anim-render-expressions.md#L55) | 팩 수정 필요 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L134) |
| [R119](../../native-notes/r101-160/anim-render-expressions.md#L67) | 원인 분리 근거 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L140) |
| [R120](../../native-notes/r101-160/anim-render-expressions.md#L88) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L149) |
| [R121](../../native-notes/r101-160/forms-maps-actors.md#L149) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L155) |
| [R122](../../native-notes/r101-160/forms-maps-actors.md#L140) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L161) |
| [R123](../../native-notes/r101-160/forms-maps-actors.md#L59) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L167) |
| [R124](../../native-notes/r101-160/forms-maps-actors.md#L68) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L173) |
| [R125](../../native-notes/r101-160/forms-maps-actors.md#L158) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L179) |
| [R126](../../native-notes/r101-160/forms-maps-actors.md#L77) | 근거 없음(실측만) | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L185) |
| [R127](../../native-notes/r101-160/forms-maps-actors.md#L86) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L194) |
| [R128](../../native-notes/r101-160/forms-maps-actors.md#L95) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L200) |
| [R129](../../native-notes/r101-160/forms-maps-actors.md#L104) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L206) |
| [R130](../../native-notes/r101-160/forms-maps-actors.md#L113) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L212) |
| [R131](../../native-notes/r101-160/touch-stack-forms.md#L57) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L218) |
| [R132](../../native-notes/r101-160/touch-stack-forms.md#L68) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L224) |
| [R133](../../native-notes/r101-160/touch-stack-forms.md#L79) | 팩 수정 필요 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L230) |
| [R134](../../native-notes/r101-160/touch-stack-forms.md#L90) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L236) |
| [R135](../../native-notes/r101-160/touch-stack-forms.md#L101) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L242) |
| [R136](../../native-notes/r101-160/touch-stack-forms.md#L112) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L248) |
| [R137](../../native-notes/r101-160/touch-stack-forms.md#L123) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L254) |
| [R138](../../native-notes/r101-160/touch-stack-forms.md#L134) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L260) |
| [R139](../../native-notes/r101-160/input-hud-slots.md#L18) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L266) |
| [R140](../../native-notes/r101-160/input-hud-slots.md#L27) | 팩 수정 필요 | 0 | 15 | 0 | A, B, C, D, E | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L272) |
| [R141](../../native-notes/r101-160/input-hud-slots.md#L41) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L287) |
| [R142](../../native-notes/r101-160/input-hud-slots.md#L50) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L293) |
| [R143](../../native-notes/r101-160/input-hud-slots.md#L59) | 예상 변경 | 0 | 9 | 0 | A, B, C | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L299) |
| [R144](../../native-notes/r101-160/input-hud-slots.md#L68) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L308) |
| [R145](../../native-notes/r101-160/input-hud-slots.md#L77) | 팩 수정 필요 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L314) |
| [R146](../../native-notes/r101-160/input-hud-slots.md#L86) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L320) |
| [R147](../../native-notes/r101-160/input-hud-slots.md#L95) | 원인 분리 근거 | 0 | 9 | 0 | A, B, C | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L326) |
| [R148](../../native-notes/r101-160/input-hud-slots.md#L104) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L335) |
| [R149](../../native-notes/r101-160/input-hud-slots.md#L113) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L341) |
| [R150](../../native-notes/r101-160/input-hud-slots.md#L122) | 근거 없음(실측만) | 0 | 9 | 0 | A, B, C | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L347) |
| [R151](../../native-notes/r101-160/touch-stack-forms.md#L145) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L356) |
| [R152](../../native-notes/r101-160/touch-stack-forms.md#L156) | 팩 수정 필요 | 3 | 6 | 0 | B, C | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L362) |
| [R153](../../native-notes/r101-160/input-hud-slots.md#L131) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L371) |
| [R154](../../native-notes/r101-160/input-hud-slots.md#L140) | 원인 분리 근거 (실측 후속으로 첫 판독의 "예상 변경"을 철회) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L377) |
| [R155](../../native-notes/r101-160/touch-stack-forms.md#L167) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L383) |
| [R156](../../native-notes/r101-160/touch-stack-forms.md#L178) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L389) |
| [R157](../../native-notes/r101-160/touch-stack-forms.md#L189) | 예상 변경 | 3 | 3 | 0 | B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L395) |
| [R158](../../native-notes/r101-160/touch-stack-forms.md#L200) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L401) |
| [R159](../../native-notes/r101-160/touch-stack-forms.md#L211) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L407) |
| [R160](../../native-notes/r101-160/touch-stack-forms.md#L222) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r101-160-runs.csv#L413) |
| [R161](../../native-notes/r161-190/color-grading.md#L41) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L2) |
| [R162](../../native-notes/r161-190/color-grading.md#L50) | 예상 변경 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L8) |
| [R163](../../native-notes/r161-190/color-grading.md#L59) | 예상 변경 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L17) |
| [R164](../../native-notes/r161-190/color-grading.md#L68) | 팩 수정 필요 | 12 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L26) |
| [R165](../../native-notes/r161-190/color-grading.md#L78) | 예상 변경 | 12 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L38) |
| [R166](../../native-notes/r161-190/color-grading.md#L87) | 예상 변경 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L50) |
| [R167](../../native-notes/r161-190/color-grading.md#L96) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L59) |
| [R168](../../native-notes/r161-190/color-grading.md#L105) | 근거 없음(실측만) | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L65) |
| [R169](../../native-notes/r161-190/bloom-materials.md#L16) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L71) |
| [R170](../../native-notes/r161-190/bloom-materials.md#L33) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L77) |
| [R171](../../native-notes/r161-190/bloom-materials.md#L49) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L83) |
| [R172](../../native-notes/r161-190/bloom-materials.md#L64) | 미지원 근거 (배경 굴절), 반사광 변화는 실측 대상 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L89) |
| [R173](../../native-notes/r161-190/bloom-materials.md#L78) | 미지원 근거 (투과 배경 블러), 반사 퍼짐은 실측 대상 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L95) |
| [R174](../../native-notes/r161-190/bloom-materials.md#L89) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L104) |
| [R175](../../native-notes/r161-190/bloom-materials.md#L103) | 예상 변경 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L110) |
| [R176](../../native-notes/r161-190/bloom-materials.md#L117) | 원인 분리 근거 | 9 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L119) |
| [R177](../../native-notes/r161-190/composition-and-effects.md#L55) | 원인 분리 근거 | 3 | 3 | 0 | B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L128) |
| [R178](../../native-notes/r161-190/composition-and-effects.md#L73) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L134) |
| [R179](../../native-notes/r161-190/composition-and-effects.md#L84) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L140) |
| [R180](../../native-notes/r161-190/composition-and-effects.md#L95) | 원인 분리 근거 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L146) |
| [R181](../../native-notes/r161-190/frame-access-upscaling.md#L13) | 미지원 근거 (일반 클라이언트, 팩만 사용하는 경우). 엔진 내부 기능으로는 장면 색을 읽는 패스가 있다. | 3 | 0 | 3 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L152) |
| [R182](../../native-notes/r161-190/frame-access-upscaling.md#L29) | 예상 변경 (반사 품질 조건과 화면 밖 동작 구체화). 화면 의존 반사는 엔진 내부 기능이며 제작자 프레임 접근과 무관하다. | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L158) |
| [R183](../../native-notes/r161-190/frame-access-upscaling.md#L55) | 원인 분리 근거 (HUD는 업스케일 뒤, 렌더 배율은 장면만). | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L164) |
| [R184](../../native-notes/r161-190/frame-access-upscaling.md#L44) | 미지원 근거 (184C 실시간 장면 재샘플링, 일반 클라이언트). 184A 원본과 184B 고정 다각형 판은 실측 대상 그대로다. | 6 | 0 | 3 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L170) |
| [R185](../../native-notes/r161-190/composition-and-effects.md#L22) | 원인 분리 근거 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L179) |
| [R186](../../native-notes/r161-190/composition-and-effects.md#L33) | 예상 변경 | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L185) |
| [R187](../../native-notes/r161-190/composition-and-effects.md#L44) | 근거 없음(실측만) | 3 | 3 | 0 | B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L191) |
| [R188](../../native-notes/r161-190/color-grading.md#L114) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L197) |
| [R189](../../native-notes/r161-190/color-grading.md#L124) | 예상 변경 | 0 | 6 | 0 | A, B | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L203) |
| [R190](../../native-notes/r161-190/color-grading.md#L133) | 근거 없음(실측만) | 6 | 0 | 0 | — | [CSV](../../native-notes/runtime-trials-1-26-71/r161-190-field.csv#L209) |
