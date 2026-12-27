type Pair = [string, string];
const labels: Record<string, Pair> = {
  verification: ['근거와 주의점', 'Evidence and limits'], paired: ['같은 빌드 교차 검증', 'Corroborated on same build'],
  'rule-conflict': ['상충 규칙 연결', 'Conflicting rule'], 'rule-partial': ['부분 확인 규칙 연결', 'Partial rule'],
  'rule-unverified': ['미검증 규칙 연결', 'Unverified rule'],
  feasibility: ['구현 판정', 'Feasibility'], field: ['분야', 'Topic'], targets: ['개발 대상', 'Target'],
  stack: ['사용 기술', 'Technology'], toggles: ['실험 기능', 'Experiments'], multiplayer: ['멀티플레이', 'Multiplayer'],
  build: ['실측 버전', 'Tested build'], native: ['네이티브 분석 기록', 'Native analysis'],
  measured: ['게임·서버 실측 기록', 'Game or server test'], example: ['관련 예제 팩', 'Related pack'],
  difficulty: ['난이도', 'Difficulty'], image: ['스크린샷', 'Screenshot'], video: ['영상', 'Video'],
  purposes: ['용도', 'Purpose'], addon: ['애드온', 'Add-on'], server: ['서버', 'Server'],
  possible: ['가능', 'Possible'], conditional: ['조건부 가능', 'Conditional'], workaround: ['모방 가능', 'Workaround'],
  blocked: ['직접 구현 불가', 'Direct route blocked'], unknown: ['미확인', 'Unknown'],
  basic: ['입문', 'Beginner'], intermediate: ['중급', 'Intermediate'], advanced: ['고급', 'Advanced'],
  required: ['실험 기능 사용', 'Enabled in test'], off: ['없이 사용', 'Without toggles'],
  local: ['단독 시험', 'Single player'], confirmed: ['다인 검증', 'Multiplayer tested'],
  true: ['있음', 'Available'], false: ['기록 없음', 'No record'],
  showcase: ['구현 사례', 'Showcase'], tutorial: ['따라 만들기', 'Tutorial'], template: ['재사용 예제', 'Template'],
  benchmark: ['성능 비교', 'Benchmark'], research: ['동작 연구', 'Research'], regression: ['회귀 검사', 'Regression'],
  observed: ['관찰', 'Observed'], 'not-reproduced': ['미재현', 'Not reproduced'], documented: ['문서', 'Documented'],
  code: ['코드 확인', 'Code review'], simulated: ['시뮬레이션', 'Simulation'], inconclusive: ['판단 보류', 'Inconclusive'],
  open: ['남은 질문', 'Open question'],
};

export const label = (key: string, en: boolean) => labels[key]?.[en ? 1 : 0] ?? key;
