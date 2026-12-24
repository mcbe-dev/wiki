# R169-R176 네이티브 확인: 블룸, HDR, 투명 재질

모든 판정은 코드와 머티리얼에서 나온 예측이고 게임에서 확인한 동작이 아니다.

# 즉시 전달

- R171~R176 공통 (예상 변경): 판은 카메라 앞 1.3블록의 엔티티다. 1.26.71.1 설치본의 ActorForwardPBR와 ActorPrepass 머티리얼에 DitherParams, DitherParams2, DitheringEnabledToggle 유니폼이 있고, 옵션 문자열은 "Player and mob dithering: Enables an effect that fades out players and mobs near the player camera"다. 이 옵션이 켜져 있으면 판이 알파 합성이 아니라 디더 무늬로 사라질 수 있다. 접근성의 Player and mob dithering을 끄고 그 상태를 settings 열에 기록한다. 켠 상태는 별도 행으로만 남긴다.
- R171~R176 공통 (원인 분리): PC 품질 프리셋 기본값이 taau다(platform_configuration.pc.json의 Quality 프리셋은 upscaling_mode taau, Performance는 bilinear). Upscaling.material.bin에 InputTAAHistory, InputBufferMotionVectors, SubPixelJitterAndValidHistory가 있다. 움직이는 띠나 노이즈의 번짐은 TAAU 누적일 수 있으므로 Video의 Upscaling을 Bilinear와 TAAU로 나누고 Resolution(업스케일 비율)을 Native로 고정한 행을 추가한다.
- R172, R173 (미지원 근거): 엔티티 PBR 머티리얼 ActorForwardPBR의 모든 패스(ForwardPBROpaque, ForwardPBRAlphaTest, ForwardPBRTransparent, DepthOnly*)가 읽는 샘플러는 MatTexture, MatTexture1, MERSTexture, NormalTexture, BrdfLUT, CausticsTexture, ScatteringBuffer, ShadowCascades, SpecularIBLRecords, PointLightShadowTextureAtlas, PreviousFrameAverageLuminance뿐이다. 장면 색이나 장면 깊이 입력이 없어서 반투명 엔티티가 뒤 배경을 굴절하거나 흐리게 할 경로가 없다. 예상을 "노멀과 거칠기는 반사광(태양 정반사, 하늘 IBL) 위치와 퍼짐만 바꾸고 뒤 체크무늬의 교차점 변위와 경계 폭은 변하지 않음"으로 고친다.
- R175 (예상 변경): 같은 이유로 겹친 판은 공간 혼합을 만들 수 없고 투과율 곱(어두워짐과 색 섞임)만 가능하다. 레거시 entity_alphablend 정의는 Blending 상태만 더하고 DisableDepthWrite가 없어서, 앞 판이 먼저 그려지면 뒤 판이 깊이 검사로 빠질 수 있다. 2겹과 4겹의 밝기가 1겹 예상치(단일 판 투과율의 2제곱, 4제곱)와 다르고 한 장의 double/quad 판과 같으면 깊이 가림으로 분류한다. 비교용으로 RP materials/entity.material에 "vv_stack:entity_alphablend": {"+states": ["DisableDepthWrite"]}를 두고 double, quad의 client entity materials.default를 vv_stack으로 바꾼 변형을 추가할 수 있다. VV가 이 레거시 상태를 존중하는지는 코드로 확인하지 못했다.
- R169 (예상 변경): 블룸은 팩으로 바꿀 수 없다. 사용자 옵션 Bloom intensity(options.bloomStrengthSlider, 옵션 ID BLOOM_STRENGTH, 사용자 지정 BLOOM_CUSTOM_STRENGTH)와 설치 폴더 renderer/shared_config/bloom_configuration.shared.json(toggle_default true, intensity 0.02), 플랫폼 프리셋의 "bloom" 값만 있다. iOS tier 1 프리셋 두 개는 bloom false다. 슬라이더가 보이지 않는 기기와 프리셋은 hold로 둔다.
- R170 (원인 분리): .hdr은 텍스처 탐색 확장자 목록에 있고 stb_image의 HDR 디코더가 float로 읽는다. 그러나 엔티티 texture_set의 color 층이 1.0을 넘는 값을 GPU까지 유지하는지는 확인하지 못했다. high와 lamp의 중심 밝기와 블룸 반경이 같으면 "HDR 값이 8비트로 잘림"으로, 다르면 "HDR 색이 albedo로 곱해짐"으로 분류한다. 팩 파일 자체(헤더, RLE, texture_set 필드)는 고칠 필요가 없다.

## R169 블룸

- 판정: 예상 변경
- 실측 영향: 블룸 입력은 조명이 끝난 HDR 장면 색 전체이고 발광 마스크가 따로 없다. 밝기 임계 다운샘플이 평균 휘도를 기준으로 하므로 같은 발광체라도 주변 노출이 바뀌면 번짐 반경이 달라진다. 비교는 Video의 Bloom intensity 슬라이더 값만 바꾸고 자동 노출이 안정된 뒤 캡처한다.
- OS와 빌드: Windows 1.26.70.3 실행 파일, 1.26.71.1 설치본 머티리얼(Version 1.26.7101.0). 함수 대응은 아래 근거에 적었다. 읽은 머티리얼: Bloom, ColorPostProcessing, RTXPostFX.Bloom(RTX 전용).
- 근거:
  - Bloom.material.bin 패스: ThresholdedDownSample, DFDownSample, DFUpSample, BloomBlend. 샘플러: s_HDRi, s_AverageLuminance, s_BlurPyramidTexture. 유니폼: BloomParams, ViewportScale, ScreenSize. G 버퍼, MER, 발광 텍스처 샘플러는 없다.
  - ColorPostProcessing.material.bin에는 블룸 텍스처 입력이 없다. 블룸은 BloomBlend에서 HDR 색에 먼저 더해진 뒤 노출, 톤매핑, 컬러 그레이딩을 거친다고 본다(패스 이름과 입력으로 추론).
  - 블룸 설정 로더 0x1422005b0 (1.26.71.1 0x1422255d0, 4096바이트 상한까지 일치): renderer/shared_config/ 경로와 bloom_configuration.shared.json 문자열을 쓴다. 설치 파일 내용은 toggle_default true, intensity 0.02.
  - 옵션 문자열: options.bloomStrengthSlider ("Bloom intensity", "Control how vividly lights glow"), options.userCustomBloom, #bloom_strength_enabled, 옵션 ID BLOOM_STRENGTH, BLOOM_CUSTOM_STRENGTH. options.bloomStrengthSlider는 0x1437b39a0 안에서 참조된다.
  - 팩 lighting 스키마의 Emissive 객체 0x147503040 (1.26.71.1 0x147528270, 458/458바이트)는 desaturation만 가진다. 블룸 관련 팩 필드 문자열은 찾지 못했다. BLOOM_THRESHOLD, BLOOM_MAGNITUDE, BLOOM_BLUR_SIZE는 TONEMAP_TECHNIQUE, SHOULDER_STRENGTH와 같은 묶음의 RTX 후처리 키다.
  - platform_config/*/platform_configuration.*.json의 lods.bloom: PC 전 프리셋 true, iOS 첫 두 프리셋 false.
- 확인한 처리 단계: HDR 장면 색을 평균 휘도 기준 임계로 줄여 피라미드로 내리고 올린 뒤 원래 HDR 색에 섞는다. 그 뒤 ColorPostProcessing이 노출과 톤매핑, 그레이딩을 한다. 블룸 세기는 사용자 옵션과 설치본 설정에서 온다.
- 다른 가설: 슬라이더 0이 블룸 패스를 끄는지, 세기만 0으로 하는지는 모른다.
- 반증할 실측: 슬라이더를 바꿔도 광원 바깥 명도 곡선이 같으면 이 기기 프리셋에서 블룸이 꺼져 있다는 뜻이다(iOS tier 1 가능).
- 미확인 범위: BloomParams 각 성분의 뜻, 임계값 수치, 슬라이더 값과 intensity의 관계. 셰이더 본문은 읽지 않았다.

## R170 HDR 발광

- 판정: 원인 분리 근거
- 실측 영향: 블룸은 MER 발광 채널을 직접 읽지 않는다. 발광 텍셀이 HDR 장면 색을 임계보다 밝게 만들 때만 번진다. high(.hdr, 선형 4.0)와 lamp(PNG 255)가 같은 MER(G 255)를 쓰므로 둘의 차이는 color 층이 HDR 값을 유지하는지에만 달려 있다.
- OS와 빌드: Windows 1.26.70.3과 1.26.71.1 (아래 함수 모두 대응 확인). 머티리얼: Bloom, ActorPrepass, ActorForwardPBR, DeferredShadingBase.
- 근거:
  - 확장자 목록 함수 0x140fe9ca0 (1.26.71.1 0x14100ec10, 1512/1512바이트): 목록 0은 .tga .png .jpg .jpeg .hdr .ktx, 목록 1은 빈 확장자 다음에 같은 여섯 개다.
  - texture_set 층 이미지 로더 0x14702d880 (1.26.71.1 0x147052be0, 2128/2128): 목록 1로 파일을 찾는다. 실패 메시지 "Specified image could not be found", "Failed to parse the image after loading".
  - mce::ImageUtils::loadImageFromMemory 0x140b99790 (1.26.71.1 0x140bbe6d0, 2939/2939): stb의 HDR 판별 결과가 참이면 float 로더 0x140ff2a80 (1.26.71.1 0x1410179f0, 앞 437/1273바이트 일치, 유일 후보)로, 아니면 8비트 로더로 간다.
  - stb HDR 디코더 0x141002700 (1.26.71.1 0x141027670, 앞 223/3110바이트 일치, 유일 후보): "#?RADIANCE" 또는 "#?RGBE" 헤더, FORMAT=32-bit_rle_rgbe, "-Y n +X n" 해상도, 폭 8 이상 32767 이하일 때 RLE 스캔라인을 받는다. art.mjs의 hdr()은 이 조건을 모두 만족하고 중심 값은 128x2^(131-136)=4.0이다.
  - ActorPrepass 패스 GeometryPrepass, GeometryPrepassAlphaTest와 ActorForwardPBR 패스 ForwardPBRTransparent 등 모두 MERSTexture, NormalTexture를 샘플한다. DeferredShadingBase 입력은 ColorMetalnessSubsurface, EmissiveAmbientLinearRoughness, Normal, SceneDepth다. 유니폼 EmissiveMultiplierAndDesaturationAndCloudPCFAndContribution이 있다.
- 확인한 처리 단계: lamp와 high는 entity_alphatest(폭 4)라 알파 테스트 계열이다. 패스 이름으로 보면 GeometryPrepassAlphaTest에서 MER 발광이 G 버퍼 EmissiveAmbientLinearRoughness에 쓰이고, DeferredShadingBase에서 HDR 장면 색이 된다. 그 HDR 색을 Bloom이 읽는다. 엔티티 MER는 지연(prepass) 경로와 전방(ForwardPBRTransparent) 경로 모두 지원된다. 레거시 머티리얼 이름에서 RenderDragon 패스로 가는 매핑 코드는 찾지 못했고 Blending, ALPHA_TEST 상태와 패스 이름의 대응으로 추론했다.
- 다른 가설: texture_set color 층이 액터용 텍스처로 만들어질 때 8비트로 변환되면 high와 lamp가 같아진다. 반대로 float이 유지되고 발광 항이 albedo를 곱하면 high가 약 4배 밝고 블룸 반경이 커진다.
- 반증할 실측: 블룸 슬라이더 최소와 기본에서 high와 lamp 중심 밝기, 반경을 비교한다. 블룸 최소에서도 high가 더 밝으면 HDR 값이 셰이딩까지 유지된다는 뜻이다.
- 미확인 범위: 액터 texture_set 생성 시 HDR 이미지 형식 처리, 발광 항이 albedo를 곱하는지, EmissiveMultiplier 기본값.

## R171 전면 모델

- 판정: 원인 분리 근거
- 실측 영향: 판은 반투명 PBR 표면으로 그려지고 태양광, 하늘 IBL, 안개와 체적 산란(ScatteringBuffer)이 함께 적용되므로 균일한 감광이 아니다. 카메라 근처 엔티티 디더링이 켜져 있으면 판이 점무늬로 사라진다. 디더링 끔을 먼저 고정한다.
- OS와 빌드: 1.26.71.1 설치본 머티리얼 ActorForwardPBR, ActorPrepass, Actor. 옵션 문자열은 1.26.70.3 실행 파일과 1.26.71.1 설치본 en_US.lang.
- 근거:
  - ActorForwardPBR와 ActorPrepass 유니폼: DitherParams, DitherParams2, DitheringEnabledToggle. 레거시 Actor 머티리얼에도 DitheringEnabledToggle이 있다.
  - 옵션: accessibility.enable_dithering_mobs, options.enableDitheringMobs ("Player and mob dithering", "Enables an effect that fades out players and mobs near the player camera"), 옵션 ID ENABLE_DITHERING_MOBS.
  - DitherParams 유니폼 등록 0x144ab7760 (대응 미확인). 거리 임계값은 찾지 못했다.
  - 판 엔티티 glass, double, quad, flat, slope, smooth, rough, grain, cells는 pack.mjs에서 폭 8이라 entity_alphablend다. 이 머티리얼은 컬링이 켜져 있어 카메라 쪽 north 면만 보인다.
- 확인한 처리 단계: 반투명 엔티티는 ForwardPBRTransparent 계열로 그려지고(추론), 조명, 그림자, 안개, 체적 산란이 판 색에 더해진다. 디더링 유니폼이 같은 머티리얼에 있다.
- 다른 가설: 자유 카메라 위치가 디더링 거리 계산에 쓰이지 않을 수 있다.
- 반증할 실측: 디더링 켬과 끔에서 판 영역을 확대 캡처해 점무늬 유무를 본다. FOV별로 판 테두리 누락이 생기면 근평면 잘림이 아니라 판 크기(8x5블록) 한계인지 표적 폭으로 확인한다.
- 미확인 범위: 디더링 거리, 근평면 거리, 자유 카메라에서의 디더링 적용 여부.

## R172 노멀 맵

- 판정: 미지원 근거 (배경 굴절), 반사광 변화는 실측 대상
- 실측 영향: slope 노멀은 정반사 하이라이트와 확산광 위치만 옮긴다. 뒤 체크무늬의 교차점 변위는 0으로 예상한다. 이동 띠가 판 뒤에서 어긋나 보이면 굴절이 아니라 TAAU나 디더링부터 의심한다.
- OS와 빌드: 1.26.71.1 설치본 머티리얼 ActorForwardPBR, ActorPrepass, ParticleForwardPBR, RenderChunkForwardPBR, ItemInHandForwardPBR, ScreenSpaceReflections. texture_set 파서는 1.26.70.3 0x14702b050, 1.26.71.1 0x1470503b0 (4096바이트 상한까지 일치).
- 근거:
  - ActorForwardPBR 샘플러 목록(즉시 전달 참고)에 장면 색, 장면 깊이, 이전 프레임 색이 없다. 다른 ForwardPBR 머티리얼도 같다.
  - 장면 색을 읽는 머티리얼은 ScreenSpaceReflections(GbufferDepth, GbufferNormal, GbufferRoughness, HiZBuffer, RasterColor, PreviousReflectionBuffer)처럼 지연 G 버퍼를 쓰는 후처리뿐이다. 반투명 엔티티는 G 버퍼에 쓰이지 않는다(ActorPrepass는 불투명과 알파 테스트 패스만 가진다).
  - texture_set 파서가 받는 층: color, normal, heightmap, metalness_emissive_roughness, metalness_emissive_roughness_subsurface, metalness, emissive, roughness. heightmap과 normal 동시 사용, MER와 MERS 동시 사용은 오류다. art.mjs의 flat, slope, smooth, rough는 color, MER, normal만 쓰므로 거부될 필드가 없다.
- 확인한 처리 단계: 노멀 텍스처는 같은 패스에서 조명 계산의 법선만 바꾼다. 화면 공간 오프셋으로 배경을 읽는 단계가 없다. RTX의 RefractionRayGenInline은 VV 경로가 아니다.
- 다른 가설: 없음. 셰이더 본문은 읽지 않았지만 입력에 배경이 없으므로 배경 변위를 만들 수 없다.
- 반증할 실측: TAAU 끔, 디더링 끔에서 flat과 slope의 뒤 체크무늬 교차점 좌표를 비교한다. 차이가 1픽셀 이상이면 이 판정을 다시 연다.
- 미확인 범위: 정반사가 실제로 보일 만큼 강한지(태양 방향과 시점에 따라 하이라이트가 화면 밖일 수 있음).

## R173 거칠기

- 판정: 미지원 근거 (투과 배경 블러), 반사 퍼짐은 실측 대상
- 실측 영향: 거칠기 최소, 중간, 최대는 하늘 IBL과 태양 반사의 퍼짐만 바꾼다. 투과 배경의 경계 폭은 세 조건에서 같아야 한다.
- OS와 빌드: R172와 같다.
- 근거: ActorForwardPBR 샘플러에 SpecularIBLRecords와 BrdfLUT가 있고 배경 입력은 없다. 레거시 IBL 유니폼 IBLParameters, ConvolutionType, LastSpecularIBLIdx가 있다.
- 확인한 처리 단계: MER의 B 채널이 거칠기로 BRDF와 IBL 밉 선택에 쓰인다고 본다(입력 이름에서 추론). 투과는 하드웨어 알파 블렌드뿐이라 거칠기와 무관하다.
- 다른 가설: 거칠기가 프레넬과 정반사 에너지를 바꿔 판 전체 밝기가 달라질 수 있다. 이것은 블러가 아니라 밝기 변화로 기록한다.
- 반증할 실측: 투과 배경 경계 폭 중앙값이 세 조건에서 0.5픽셀 이상 다르면 다시 연다.
- 미확인 범위: 셰이더 안의 정확한 BRDF.

## R174 거리 안개

- 판정: 원인 분리 근거
- 실측 영향: VV에서도 거리 안개 값은 셰이더로 들어간다. 다만 안개 색은 팩의 fog_color가 아니라 하늘 색을 따를 수 있다는 커뮤니티 보고가 있어 대비 감소량만 비교하고 색은 따로 기록한다. VV에는 피사계 심도 경로가 없으므로 경계 폭 변화가 보이면 업스케일링이나 체적 안개 해상도를 먼저 의심한다.
- OS와 빌드: fog 로더 1.26.70.3 0x146283a90 (1.26.71.1 0x1462a8f40), fog 스키마 0x1462747a0 (1.26.71.1 0x146299c50), 둘 다 4096바이트 상한까지 일치. 머티리얼 DeferredShadingBase, ActorForwardPBR, VolumeScattering, ActorPrepass.
- 근거:
  - fog 스키마 필드: distance 아래 air, weather, water, lava, lava_resistance, powder_snow, 각 항목에 fog_start, fog_end, fog_color, render_distance_type(fixed, render), water의 transition_fog(init_fog, min_percent, mid_seconds, mid_percent, max_seconds). volumetric 아래 density(max_density, uniform, zero_density_height, max_density_height), media_coefficients(absorption, scattering, cloud), henyey_greenstein_g. 로더는 minecraft:fog_settings, description.identifier, format_version을 읽는다.
  - DeferredShadingBase와 ActorForwardPBR 유니폼: FogColor, FogAndDistanceControl, FogSkyBlend, UndergroundFogColor, RenderChunkFogAlpha, SkyZenithColor, SkyHorizonColor, AtmosphericScattering. ActorForwardPBR는 ScatteringBuffer도 샘플한다. VolumeScattering 머티리얼은 ScatteringBufferIn, ScatteringBufferOut을 쓴다.
  - 피사계 심도 문자열 DEPTH_OF_FIELD_* 와 DepthOfField*는 RTX 후처리 키 묶음에만 있고 VV 머티리얼 이름에는 없다.
- 확인한 처리 단계: pack.mjs의 fogs/short.json(format 1.16.100, distance.air만, fixed 4~18)은 스키마에 맞아 거부될 필드가 없다. runtime.js의 /fog push vv:short vv_lab은 거리 안개만 바꾸고 volumetric 값은 하위 스택(바이옴 기본)에 남는다고 본다(스택 병합 규칙은 공식 문서 기준, 코드 미확인). 표적은 entity_alphatest라 지연 경로에서 안개가 적용된다.
- 다른 가설: VV가 FogColor를 하늘 색으로 채우면 #AAAAAA 대신 하늘색 안개가 된다(커뮤니티 보고, 코드 미확인). 18블록 표적은 fog_end와 같아서 완전히 덮일 수 있다.
- 반증할 실측: 기본과 short에서 6, 12, 18블록 표적의 흑백 대비를 기록하고, 안개 영역 RGB를 하늘 RGB와 #AAAAAA에 각각 비교한다.
- 미확인 범위: FogColor 값의 출처, fixed 거리의 VV 내부 단위 변환, /fog 스택 병합 코드.

## R175 젖빛 유리

- 판정: 예상 변경
- 실측 영향: 겹친 판은 투과율 곱과 판 자체 조명만 더한다. 공간 혼합(경계 폭 증가)은 생길 경로가 없다. 2, 4겹이 1겹과 같은 밝기면 깊이 가림을 의심한다.
- OS와 빌드: 1.26.71.1 설치본 ActorForwardPBR, 레거시 resource_packs/vanilla/materials/entity.material.
- 근거:
  - ActorForwardPBR ForwardPBRTransparent 패스 입력에 배경이 없다(R172 근거와 같음).
  - 레거시 entity.material의 entity_alphablend:entity는 +states Blending만 가진다. DisableDepthWrite와 DisableCulling이 없다.
  - 투과율 설계: glass 알파 90(0.353), double 50 두 장(0.196), quad 26 네 장(0.102). 투과율은 각각 0.647, 0.646, 0.650으로 같다.
- 확인한 처리 단계: 각 판은 독립 엔티티로 알파 블렌드된다. 그리는 순서가 앞에서 뒤이고 깊이 쓰기가 켜져 있으면 뒤 판이 빠진다. VV 패스의 깊이 상태와 반투명 액터 정렬 순서는 바이너리 머티리얼에서 읽지 못했다.
- 다른 가설: 엔진이 반투명 액터를 뒤에서 앞으로 정렬하면 세 조건의 평균 밝기가 같아야 한다. 판마다 조명과 반사광이 더해지므로 겹이 많을수록 약간 밝아질 수 있다.
- 반증할 실측: 세 조건의 평탄부 RGB와 경계 폭, 프레임 시간을 기록한다. 경계 폭이 겹 수에 따라 커지면 다시 연다.
- 미확인 범위: VV에서 레거시 머티리얼 상태(+states)의 적용 여부, 반투명 액터 정렬.

## R176 노이즈

- 판정: 원인 분리 근거
- 실측 영향: 특별한 노이즈 처리는 없다. 이동 노이즈의 프레임 간 변동이 줄거나 꼬리가 남으면 TAAU 시간 누적 때문일 수 있다. Upscaling을 Bilinear와 TAAU로 나눠 같은 영상을 찍는다.
- OS와 빌드: 1.26.71.1 설치본 Upscaling, FSR1, LocalExposure, ScreenSpaceReflections, ActorForwardPBR, ActorPrepass, platform_config. 옵션 문자열은 en_US.lang과 1.26.70.3 실행 파일.
- 근거:
  - Upscaling.material.bin 패스 Upscaling, Fallback. 입력 InputTAAHistory, InputBufferMotionVectors, InputFinalColor, 유니폼 TAAUpscalingParameters, SubPixelJitterAndValidHistory, PreviousViewProjectionMatrixUniform.
  - 장면 머티리얼에 SubPixelOffset 유니폼(지터)이 있다. ActorForwardPBR와 ActorPrepass 정점 출력에 prevWorldPos가 있다.
  - 옵션: options.upscalingModeOptions.taau ("Use multiple frames to create a crisper upscaled frame"), options.upscalingModeOptions.bilinear, options.upscalingPercentage(Native, Automatic), 옵션 ID DEFERRED_UPSCALING_MODE, DEFERRED_UPSCALING_PERCENTAGE.
  - platform_configuration.pc.json: Performance 프리셋 bilinear, Quality 프리셋 taau. FSR1 머티리얼(FSR1Compute, FSR1Frag)도 있으나 선택 옵션 문자열은 찾지 못했다.
  - 다른 시간 누적: ScreenSpaceReflections의 SSRTemporalAccumulationParams와 PreviousReflectionBuffer(반사에만), LocalExposure와 Bloom의 PreviousFrameAverageLuminance(노출 적응, 공간 혼합 아님).
- 확인한 처리 단계: TAAU는 이전 프레임 이력과 움직임 벡터로 현재 색을 누적한다. 반투명 판이 움직임 벡터를 쓰는지는 모른다. 쓰지 않으면 움직이는 grain 판에 잔상이 생길 수 있다.
- 다른 가설: 업스케일 비율이 Native 아래면 bilinear만으로도 노이즈 대비가 줄어든다.
- 반증할 실측: Bilinear와 Native에서 이동 노이즈의 프레임 간 분산이 정지 노이즈와 같으면 시간 블러가 없다는 뜻이다.
- 미확인 범위: Native 100%에서도 TAA가 도는지, 반투명 패스의 움직임 벡터 기록.

## 팩 점검 (art.mjs, pack.mjs)

- 판정: 수정 필수 항목 없음. 위 R175의 DisableDepthWrite 변형은 선택 사항이다.
- manifest: RP에 최상위 capabilities ['pbr'], format_version 2, min_engine_version [1,26,70]. 문서 요구와 맞는다.
- texture_set: format_version 1.16.100, 키 color, metalness_emissive_roughness, normal. 파서 0x14702b050가 거부하는 조합(heightmap과 normal 동시, MER와 MERS 동시, MER와 단일 metalness/emissive/roughness 동시, color 없음)에 해당하지 않는다. 형식 버전별 키 제한은 읽지 않았다.
- MER 값: R 금속성 0, G 발광(lamp 중심과 high 중심 255, 나머지 0), B 거칠기(smooth 0, flat과 slope 128, rough 255). 의도와 맞다.
- high.hdr: 헤더와 RLE 스캔라인이 stb 디코더 조건에 맞고 탐색 확장자 목록에 .hdr이 있다. 같은 이름의 png가 없으므로 .hdr이 선택된다.
- 엔티티 머티리얼: 폭 8 판은 entity_alphablend(컬링 켜짐, 카메라 쪽 면만 보임), 나머지는 entity_alphatest(컬링 꺼짐).
- fog: format 1.16.100 distance.air만 정의, 스키마에 맞다.

# 실측 후속

입력: Windows 1.26.71.1, graphics_mode 2(VV), 3회. R170B 링 휘도가 170A와 같음(블룸 끔 79.0, 켬 133.7). R172 flat과 slope, R173 거칠기 0, 128, 255 사이에 판 뒤와 이동 띠 모두 차이 없음. 아래는 코드와 머티리얼에서 나온 예측이다.

## 실측 후속 R170B HDR과 PNG가 같은 이유

- 판정: 원인 분리 근거 (가장 유력한 원인은 G 버퍼 albedo 저장 단계의 0~1 제한, 코드로 형식은 확인하지 못함)
- 팩이 실제로 참조하는 파일: pack.mjs 52행에서 hdr 팩에만 high 엔티티를 만들고 client entity textures.default는 textures/vv/high다. art.mjs 77~80행은 high.hdr, high_mer.png, high.texture_set.json(color high, MER high_mer)만 만든다. high.png, high.tga, high.jpg 형제 파일은 없다. 확장자 목록은 .tga, .png, .jpg, .jpeg, .hdr, .ktx 순서라서 형제 PNG가 먼저 잡힐 수 없다. runtime.js 65행은 hdr 장면에서 high를 스폰한다. 탐색 단계에서 다른 파일로 바뀔 경로는 없다.
- 노출과 톤매핑으로 가려졌을 가능성: 낮다. Bloom.material.bin은 톤매핑 전의 HDR 장면 색(s_HDRi)을 읽고 BloomBlend도 ColorPostProcessing 전에 있다. 블룸 입력에서 광원이 4배 밝았다면 임계 후 피라미드 에너지가 커져 링 휘도가 달라져야 한다. 자동 노출이 일부를 보정할 수는 있어도 소수점 한 자리까지 같게 만들 근거는 없다. 링 값이 정확히 같다는 것은 블룸 입력 자체가 같았다는 뜻으로 읽는다.
- 블룸 입력이 같아지는 두 경로:
  1. G 버퍼 제한(유력): lamp와 high는 entity_alphatest라 ActorPrepass의 GeometryPrepassAlphaTest로 간다(추론). 이 패스는 색을 G 버퍼 ColorMetalnessSubsurface에, 발광을 EmissiveAmbientLinearRoughness에 쓴다. 이름대로면 색과 금속성, SSS가 한 대상에, 발광, 앰비언트, 거칠기가 다른 한 대상에 묶여 있어서 발광은 MER G의 스칼라이고 발광 색은 albedo에서 온다. albedo 대상이 0~1 정규화 형식이면 4.0은 1.0으로 저장되어 PNG 255와 같아진다. G 버퍼 형식 상수는 찾지 못했다(이름 참조 0x144a3d260, 0x144a468a0, 0x144c42ec0, G 버퍼 클리어 [ClearGBuffer][ScenePrepass] 0x144bcc750 안 0x144bd816e).
  2. 로드 시 8비트 변환: loadImageFromMemory 0x140b99790 (1.26.71.1 0x140bbe6d0)는 HDR이면 float로 읽지만, 액터 texture_set 생성 단계가 8비트 형식을 요구하면 stb 변환으로 1.0에서 잘린다. 이 단계는 읽지 못했다.
- 원인을 가르는 팩 변경 (pack.mjs entity() 호출 추가, 파일 하나씩):
  - 전방 경로 비교: lamp와 high를 같은 텍스처로 한 번 더 등록하되 client entity materials.default를 entity_alphablend로 둔 lamp_fwd, high_fwd를 만든다. 텍스처 알파는 이미 255라 모양은 같다. ActorForwardPBR ForwardPBRTransparent는 G 버퍼를 거치지 않고 HDR 장면 색에 바로 블렌드한다. high_fwd가 lamp_fwd보다 밝거나 링이 크면 원인 1, 둘이 같으면 원인 2다.
  - 발광 끔 비교: high_mer와 lamp_mer의 G를 0으로 둔 high_dim, lamp_dim을 추가한다. 블룸 끔에서 중심 RGB가 서로 같으면 색 층 자체가 1.0으로 잘린 것이고, high_dim이 더 밝으면(태양 확산광으로 1.0 초과 반사) 색은 HDR로 남아 있고 발광 경로만 잘린 것이다.
  - 로드 확인: 콘텐츠 로그에 "Specified image could not be found"나 "Failed to parse the image after loading"이 high에 대해 있는지 본다. 없고 판 중심이 흰색이면 .hdr은 로드되었다.
- 미확인 범위: G 버퍼 대상 형식, 발광 항이 albedo를 곱하는 정확한 식, 액터 texture_set의 이미지 형식 변환.

## 실측 후속 R172, R173 노멀과 거칠기 차이가 없는 이유

- 판정: 예상 변경 (경로는 있으나 현재 장면 배치에서는 차이가 거의 0으로 예측됨) + 팩 수정 권장
- 반투명 엔티티도 PBR을 읽는다: ActorForwardPBR의 ForwardPBRTransparent 패스 구간에서 s_NormalTexture 252회, s_MERSTexture 252회, s_SpecularIBLRecords 216회, PBRTextureFlags 216회, DirectionalLightSourceDiffuseColorAndIlluminance 228회가 셰이더 반영 정보에 나온다. 불투명, 알파 테스트 패스와 같은 수준이다. 반투명이라 정반사를 건너뛴다는 근거는 없다. ActorPrepass(GeometryPrepass, GeometryPrepassAlphaTest)도 노멀과 MER를 읽는다.
- 특정 지오메트리, 머티리얼, format_version 요구: texture_set 파서(0x14702b050, 1.26.71.1 0x1470503b0)의 오류 조건에 걸리는 것이 없고, 엔티티 쪽에서 별도 지오메트리나 머티리얼 이름을 요구하는 코드는 찾지 못했다. 다만 PBRTextureFlags와 MetalnessUniform, RoughnessUniform, EmissiveUniform이 함께 있어서 texture_set이 붙지 않으면 고정값으로 그려질 수 있다. 붙었는지는 아래 금속성 판으로 확인한다.
- 현재 배치에서 차이가 안 보이는 이유(기하 계산):
  - 카메라는 +Z(남쪽)를 보고 판의 보이는 면은 북쪽(-Z), 즉 카메라 쪽을 향한다. 정반사 방향은 카메라 뒤 북쪽 수평선이다. Minecraft 태양은 동쪽에서 머리 위를 지나 서쪽으로 가므로 북쪽 수평선에 오지 않는다. 북쪽 하늘은 거의 균일해서 거칠기로 흐려도 같은 색이다.
  - 정오 태양은 바로 위라서 수평 법선과 N.L이 0이다. flat과 slope 모두 직사광 확산 성분이 0이고, slope는 X 방향으로만 기울어 이것을 바꾸지 못한다.
  - 금속성 0이면 정면 반사율이 약 4%이고 판 알파가 0.35라서 반사 성분이 화면 값 1~2단계 안에 묻힐 수 있다.
  - 배경 굴절과 투과 블러는 원래 경로가 없다(R172, R173 본문).
- 정반사가 보일 위치:
  - slope의 법선(+-0.6, 0, 0.8)은 반사 방향을 동쪽 또는 서쪽 낮은 수평선(수평에서 약 16도 북쪽)으로 돌린다. /time set 0(해 뜰 무렵, 태양 동쪽 수평선)과 /time set 12000(해 질 무렵, 서쪽)에서 slope 판의 왼쪽 또는 오른쪽 절반에 하이라이트가 생길 수 있다. 어느 절반인지는 탄젠트 방향에 따라 다르다.
  - 정오에 확실히 보려면 판이 위쪽과 카메라 쪽의 중간(법선이 북쪽 위 45도)을 향해야 한다. 그러면 태양 정반사가 판 중앙 부근에 맺히고 거칠기 0은 작은 점, 255는 넓고 약한 광택이 된다.
- 팩 수정 권장 (art.mjs, pack.mjs):
  - art.mjs 72행 slope 노멀을 Y로 기울인다: (x,y)=>key==='slope'?(y<8?[128,204,230]:[128,51,230]):[128,128,255]. 정오에 한쪽 절반이 태양을 향해 확산광으로 밝아져야 한다. 두 절반이 같으면 노멀 맵이 엔티티에 붙지 않은 것이다.
  - 금속성 확인 판 metal을 추가한다: MER `[255,0,0]`(거칠기 0), 색은 기존 245. 금속성 1이면 확산이 사라지고 하늘 반사만 남아 판 색이 바뀐다. glass와 같으면 texture_set이 엔티티에 적용되지 않은 것이다.
  - 거칠기 비교용 기울인 판: geo 파일 board 본에 pivot을 판 아래 모서리로 두고 X축 45도 회전을 준 변형을 만든다(부호는 판 위쪽이 카메라에서 멀어지는 쪽). 판이 카메라를 뚫지 않게 거리 1.3 대신 3 이상에 둔다. 정오에 smooth, flat, rough를 비교한다.
- 반증할 실측: Y 기울인 slope의 두 절반 밝기 차, metal과 glass의 색 차, 기울인 판의 하이라이트 크기. 셋 다 차이가 없으면 VV에서 이 엔티티에 texture_set이 붙지 않는다는 쪽으로 판정을 옮긴다.
- 미확인 범위: 탄젠트 공간 축 방향과 Y 부호, 반사율 계산식, 반투명 판의 정반사가 알파에 곱해지는지.

## 실측 후속 R172 2차

입력: Y 기울인 slope(위 [128,204,230], 아래 [128,51,230])가 flat과 위아래 휘도 모두 같음(정오 A 145.5/134.0, B 145.6/134.0, time 0 99.8/87.1, 차이 0.3 미만). MER [255,0,0] metal slope도 time 0에서 flat glass와 RGB 0.4 안에서 같음. 노멀 층만이 아니라 texture_set 전체가 이 엔티티에 쓰이지 않는다고 본다.

- 판정: 팩 수정 필요 (원인은 텍스처 쪽 PBR 데이터 결합 단계로 좁혀짐, 결합 코드 자체는 끝까지 읽지 못함)
- 머티리얼 경로는 PBR 쪽으로 간다(가능성 높음):
  - 엔티티 머티리얼 선택 0x144b74ab0 (1.26.71.1 0x144b99f60, 2792/2792바이트)은 표 0x1504a5290에서 이름을 고른다. 표는 셰이더 묶음별로 (Actor, ActorPrepass, ActorForwardPBR), (ActorGlint, ActorGlintPrepass, ActorGlintForwardPBR), (ActorMultiTexture...), (ActorTint...), (ActorBanner...) 세 개씩이다. 엔티티에 맞지 않는 셰이더면 "Material shader "%s" cannot be assigned to an entity"를 낸다. 세 개 중 어느 것을 쓸지는 호출자가 넘기는 모드 값(0 레거시, 1 Prepass, 2 ForwardPBR)이다.
  - 호출자 0x1448d3c10은 렌더 경로 값이 1(지연, VV)일 때 머티리얼의 한 바이트 플래그(+0x185)가 참이면 2(ForwardPBR), 거짓이면 1(Prepass)을 고른다. 렌더 경로가 1이 아니면 0(레거시)이다. 다른 호출자 0x1448cbbf0에는 머티리얼 define 비트(0x5001)와 다른 조건에 따라 0을 고르는 분기가 있다. 플래그 +0x185와 비트 0x5001의 뜻은 확인하지 못했다. entity_alphablend가 Blending 상태라서 +0x185가 참이면 ForwardPBRTransparent로 간다.
  - ForwardPBRTransparent 셰이더는 노멀, MERS, IBL, 태양광을 읽는다(1차 후속 근거). 텍스처가 없을 때 쓰는 PBRTextureFlags와 MetalnessUniform, RoughnessUniform, EmissiveUniform이 같은 머티리얼에 있다. 그래서 texture_set이 결합되지 않으면 같은 패스에서 고정값(바닐라 pbr_fallback 계열)으로 그려지고, 노멀과 금속성이 화면에 전혀 나타나지 않는다. 실측과 맞는다.
- 텍스처 쪽 탐색 규칙(코드로 확인한 부분):
  - 일반 텍스처 로더 0x1430a41c0 (1.26.71.1 0x1430c9680, 699/699)는 요청된 텍스처 경로 그대로 0x1470220c0 (1.26.71.1 0x147047420, 1378/1378)을 부른다. 0x1470220c0은 같은 경로의 이미지와 경로 + ".texture_set.json"의 위치를 리소스 스택에서 각각 찾고, 이미지가 texture_set보다 높은 우선순위 팩에 있으면 이미지를 쓴다. texture_set이 같거나 높으면 0x147022a60 (1.26.71.1 0x147047dc0)에서 texture_set을 읽는다. 오류 메시지는 "Failed to find either texture set or image file of name (%s)", "Failed to parse texture set JSON file (%s)", "Invalid 'format_version' in JSON file (%s)", "Unsupported version value in "format_version" field: %s (%s)"다. 지원 상한은 1.26.70(대조값 1.26.60/1.26.70)으로 보이고 하한 비교는 찾지 못했다.
  - 경로 루트(textures/entity 등)를 제한하는 문자열 비교는 이 함수들에서 보이지 않았다. 따라서 탐색 키는 client entity textures에 적은 경로(textures/vv/flat)이고, 같은 폴더의 flat.texture_set.json이 맞는 이름이다. 팩의 파일 위치와 이름은 규칙에 맞다.
  - 이 팩에서 이미지와 texture_set은 같은 팩에 있으므로 우선순위 조건에 걸리지 않는다.
- 바닐라와 다른 점(가장 유력한 원인 후보):
  - 1.26.71.1 설치본의 바닐라 texture_set을 모두 세면 블록 1254개, 엔티티 76개, 아이템 758개, 그림 22개, 파티클 35개, 장식 36개가 전부 format_version 1.21.30이고 키는 color와 metalness_emissive_roughness_subsurface(블록 4개만 normal 추가)다. MER만 쓰는 세트와 1.16.100 세트는 바닐라에 하나도 없다. 이 팩은 1.16.100과 metalness_emissive_roughness(3채널)를 쓴다.
  - 액터 PBR 머티리얼에는 MERSTexture 샘플러 하나뿐이다. 블록은 아틀라스를 만들 때 층을 합성하지만, 액터 경로가 texture_set의 MERS 층만 결합하고 MER 층을 무시하는지는 결합 코드를 찾지 못해 확인하지 못했다. 하지만 바닐라 엔티티가 모두 MERS를 쓰고, 이 팩의 MER 세트가 통째로 무시되는 실측과 맞는다.
- 가장 가능성이 높은 팩 수정 (art.mjs):
  - 74행과 80행 texture_set을 바닐라 엔티티와 같은 형태로 바꾼다: format_version '1.21.30', 키 metalness_emissive_roughness를 metalness_emissive_roughness_subsurface로, 값은 key+'_mers'.
  - MER PNG를 4채널 MERS로 다시 만든다: [R 금속성, G 발광, B 거칠기, A 0]. 알파 0은 SSS 0이다. 현재 png()는 알파 기본값 255를 넣으므로 A를 명시해 0으로 둔다(SSS 1이면 판이 산란처럼 밝아짐).
  - normal 층은 그대로 둔다(바닐라 블록에 1.21.30 + MERS + normal 조합이 있음). heightmap과 같이 넣지 않는다.
  - 두 번째 후보로 같은 파일을 textures/entity/vv/ 아래로 옮긴 변형을 만든다. 루트 제한 코드는 보지 못했지만 바닐라 엔티티 세트가 모두 이 루트에 있으므로 값싼 보험이다.
- 가장 값싼 현장 확인:
  1. 팩 변경 없이: 기존 lamp(entity_alphatest, MER G 255) 장면을 /time set 18000(밤)에서 찍는다. 중심이 테두리와 chart보다 확연히 밝으면 texture_set이 알파 테스트 엔티티에는 붙는 것이고 문제는 반투명 경로다. 중심도 어두우면 이 팩의 texture_set이 엔티티 전체에서 무시되는 것이다.
  2. 팩 변경 하나: metal 판만 1.21.30 + MERS [255,0,0,0]로 바꾼 빌드에서 time 0 metal과 glass를 다시 비교한다. 색이 달라지면 원인은 형식(1.16.100 또는 MER 키)이다.
  3. 1과 2가 모두 무변화면 metal 판의 머티리얼을 entity_alphatest로 바꾼 행을 추가한다. 이때만 바뀌면 원인은 ForwardPBRTransparent 쪽 결합이다.
- 다른 가설: 콘텐츠 로그에 texture set 오류가 있으면 형식 문제다. 로그를 켜고 "texture set" 문자열을 찾는다. 바닐라 VV 팩 자체가 바뀌어 보이는지(바닐라 몹의 MERS 반사)는 VV 활성 확인용으로 함께 찍는다.
- 미확인 범위: 액터 텍스처의 PBR 데이터 결합 함수(PBRTextureDataManager 계열), 플래그 +0x185와 비트 0x5001의 의미, 1.16.100의 하한 거부 여부.

## 실측 후속 R172 3차

입력: (1) 팩 그대로 lamp(entity_alphatest, MER 발광 255)를 time 18000, 블룸 0에서 찍으면 중심 68.1/73.1/88.3으로 달빛 받은 흰 면과 같고 발광이 없음. (2) slope 판을 format_version 1.21.30 + metalness_emissive_roughness_subsurface `[255,0,0,0]`(알파 0)로 바꿔도 time 0에서 glass와 같음. 콘텐츠 로그에 texture set 오류 없음. manifest는 최상위 capabilities `['pbr']`(build.mjs 23행). 그래서 형식과 반투명 경로는 원인이 아니고, 이 팩의 엔티티 텍스처에 texture_set이 결합되지 않는 것으로 좁혀진다.

- 판정: 원인 분리 근거 (결합 함수는 찾지 못함, 아래 A/B/C 실측이 결정적)
- 층 확장자: PNG MER는 코드상 거부되지 않는다.
  - 확장자 목록 함수 0x140fe9ca0 (1.26.71.1 0x14100ec10)의 목록은 0번 .tga .png .jpg .jpeg .hdr .ktx, 1번 빈 확장자 + 같은 여섯 개, 3번 .texture_set.json 하나, 4번 .texture_set.json + 1번 목록이다. .texture_set.json 문자열(0x15086c753)은 정적 초기화 0x141031dc0에서 이 목록에 들어간다.
  - texture_set 로더 0x147022a60 (1.26.71.1 0x147047dc0)은 3번 목록으로 경로 + .texture_set.json을 먼저 찾고, 없으면 1번 목록으로 이미지를 찾는다. 층 이미지 로더 0x14702d880 (1.26.71.1 0x147052be0)도 1번 목록을 쓴다. 탐색 순서는 빈 확장자, .tga, .png 순이라 TGA와 PNG 모두 받는다. 같은 이름의 TGA가 있으면 TGA가 먼저 잡힌다. 층 이미지를 못 찾거나 해석에 실패하면 "Specified image could not be found" 또는 "Failed to parse the image after loading" 오류를 낸다. 조용히 버리는 분기는 보지 못했다.
  - 바닐라 creeper 세트(vanilla_1.21.90 팩: creeper.png, creeper_mers.tga, creeper.texture_set.json 1.21.30)가 TGA인 것은 바닐라 제작 관행으로 보며, 코드상 PNG만 막는 조건은 없다.
- 엔티티 정의 점검(pack.mjs 34~45행): identifier vv:<name>, client entity format_version 1.10.0, materials.default는 폭 8이면 entity_alphablend 아니면 entity_alphatest, textures.default 'textures/vv/<texture>', geometry.default, render_controllers ['controller.render.default']. 텍스처 키는 default 하나이고 바닐라 controller.render.default는 Texture.default를 쓴다. 커스텀 머티리얼 이름이나 배열 식은 없다. 탐색을 깨는 항목은 찾지 못했다.
- 결합 쪽에서 확인한 것과 못 한 것:
  - 일반 텍스처 로더 0x1430a41c0 (1.26.71.1 0x1430c9680)는 가상 함수 표에서 불리는 비동기 작업이고, 요청 객체의 한 필드(+0x60)가 0이면 모드 1, 아니면 모드 2로 0x1470220c0을 부른다. 다른 플래그 하나는 리소스 쪽 가상 함수 세 개의 결과다. 두 값의 뜻(PBR 층 요청 여부인지)은 해석하지 못했다. 다른 호출자는 TextureAtlas.cpp(블록 아틀라스, 0x14332b480)와 0x14315d8f0, 0x143353b50이다.
  - 아이템 손 렌더러(_layerFromNormalMode, _layerFromMersMode)와 아이템 아이콘(createMergedTileFromLayers)은 texture_set 층을 직접 합성하는 함수 이름이 바이너리에 있지만, 액터용 같은 이름은 없다. 액터 PBR 텍스처가 어디서 결합되는지는 찾지 못했다. 사전 로드 목록, 렌더 컨트롤러 define, 팩별 플래그 중 어느 것이 조건인지 코드로 말할 수 없다.
  - 참고: 바닐라 엔티티 세트는 기본 vanilla 팩이 아니라 버전 팩 vanilla_1.21.90에 있다. 그 manifest에는 capabilities ["pbr"]와 pack_optimization_version "0.1.0"이 있다. pack_optimization_version의 효과는 모른다.
- 결정적인 값싼 실측 (같은 판, 같은 시각, 블룸 0, 디더링 끔):
  - A: 판 textures.default를 바닐라 'textures/entity/creeper/creeper'로 바꾼다.
  - B: creeper.png만 팩 textures/vv/creeper_plain으로 복사하고 세트는 두지 않는다.
  - C: creeper.png, creeper_mers.tga, creeper.texture_set.json을 팩 textures/vv/에 같은 이름으로 복사한다.
  - 판독: A와 B가 같으면 커스텀 엔티티(vv:)에는 바닐라 세트도 결합되지 않는다. 원인은 엔티티 쪽 조건(식별자 이름공간, 렌더 컨트롤러, 사전 로드)이다. 다음 단계로 판을 minecraft: 식별자의 바닐라 엔티티 client entity를 덮어쓰는 방식으로 옮긴다. A가 B와 다르고 C가 A와 같으면 팩 세트는 결합된다. 이 경우 원래 세트의 차이(PNG MER, 1.16.100, 이름)를 하나씩 되돌려 찾는다. A가 B와 다르고 C가 B와 같으면 팩 안 경로의 세트만 결합되지 않는다. 그다음 C를 textures/entity/vv/ 아래에 둔 D를 추가한다.
  - creeper MERS는 금속성과 발광이 작을 수 있어 차이가 작다. 차이를 키우려면 정오에 판 법선이 태양 반사 방향을 향하는 기울인 판을 쓰거나, 세 조건을 패치 RGB 평균의 차이로 기록한다.
- 미확인 범위: 액터 PBR 결합 함수와 그 조건, 요청 필드 +0x60과 리소스 플래그의 뜻, pack_optimization_version의 효과.

## R172, R173 실측 결론

실측(Windows 1.26.71.1, VV, 각 3회)으로 R172, R173 행은 "커스텀 엔티티 PBR 미적용"으로 마감됐다.

- 커스텀 `vv:` 판: 노멀을 Y로 기울인 slope, MER [255,0,0] 금속, 1.21.30 MERS [255,0,0,0], 알파 테스트 lamp의 발광 255 모두 평탄 유리 판과 같았다(차이 0.4 이내). 콘텐츠 로그에 texture set 오류는 없었다.
- A/B/C 대조: 같은 판에 바닐라 경로 텍스처(바닐라 세트 있음), 세트 없는 팩 복사본, 세트와 TGA MERS를 더한 팩 복사본을 붙였을 때 time 0과 18000 모두 평균 RGB가 같았다. 커스텀 엔티티에는 바닐라 세트도 붙지 않는다.
- 바닐라 `minecraft:armor_stand`: 팩에 `textures/entity/armor_stand.texture_set.json`을 두자 누락 텍스처 무늬가 나왔다. 팩 세트가 바닐라 엔티티의 세트를 대체한다는 뜻이고, 색 층 `armor_stand`를 세트와 같은 팩 안에서 찾지 못한 결과로 본다. 발광 여부는 이 때문에 판정하지 못했다.
- 남은 코드 질문: 커스텀 엔티티와 바닐라 엔티티를 가르는 조건은 아래 절에서 결합 지점까지만 찾았다.

## R172, R173 액터 PBR 결합 조건

- 판정: 원인 분리 근거 (결합 지점은 찾았고, 그 지점에 MERS 텍스처를 채우는 곳과 조건은 찾지 못함)
- 결합 지점:
  - 액터 그리기 함수 두 개 0x1448cbbf0 (1.26.71.1 0x1448f10a0)와 0x1448d3c10 (1.26.71.1 0x1448f90c0)는 머티리얼 모드를 고른 뒤 셰이더 샘플러 MERSTexture와 유니폼 PBRTextureFlags, BannerBasePBRTextureData를 이름 해시로 찾아 값을 넣는다. 두 함수 모두 4096바이트 상한까지 일치한다.
  - MERS는 그리기 레코드의 별도 텍스처 슬롯(0x1448cbbf0 기준 +0xf0)에 있는 텍스처 객체에서 온다. 결합 조건은 (1) 그 슬롯이 비어 있지 않고, (2) 텍스처 객체의 플래그 바이트(+0x12)의 비트 0이 켜져 있고, (3) 머티리얼 모드가 PBR일 때다. 아니면 MERS 없이 그려 고정값 유니폼이 쓰인다. 색 텍스처가 +0xe0이라는 것과 바로 뒤에 검사하는 +0x108 슬롯이 노멀이라는 것은 확인하지 못했다.
  - 커스텀 엔티티의 실측은 이 슬롯이 비어 있거나 플래그 비트가 꺼진 경우와 맞는다. 바닐라 경로 텍스처(A)도 무시되므로 슬롯은 텍스처 경로가 아니라 엔티티별 렌더 데이터를 만들 때 채워진다고 본다.
- 찾지 못한 것:
  - +0xf0 슬롯을 채우는 코드. DataDrivenModel 생성자 0x142fb8f10 (1.26.71.1 0x142fde3d0)에는 PBR 관련 문자열이 없다.
  - client entity 설명에서 PBR을 켜는 키. 모든 vanilla 버전 팩 entity.brarchive의 키에도, 바이너리 문자열에도 그런 이름이 없다. 팩 쪽 필드 하나로 켜는 방법은 코드에서 보이지 않는다.
  - 일반 텍스처 로더 요청 필드 +0x60과 리소스 플래그의 뜻.
- 바닐라와 킷의 차이(후보, 코드로 확인 못 함): 식별자 이름공간(minecraft: 대 vv:), min_engine_version(바닐라 armor_stand "1.8.0", 킷 없음), 머티리얼(바닐라는 이름 붙은 "armor_stand", 킷은 entity_alphatest와 entity_alphablend), 렌더 컨트롤러(바닐라는 엔티티별, 킷은 controller.render.default).
- 가를 실측(한 빌드):
  - E1: RP에 client entity "minecraft:armor_stand"를 두고 geometry를 판으로, textures.default를 세트가 있는 팩 텍스처로 바꾼 뒤 /summon armor_stand. 노멀과 금속성이 보이면 조건은 엔티티 정의 쪽이고, 이 덮어쓰기가 커스텀 판에 PBR을 주는 실용 경로다.
  - E2: vv: 판에 min_engine_version "1.8.0"과 materials.default "armor_stand".
  - E3: vv: 판의 render_controllers를 controller.render.armor_stand로.
  - E1만 효과가 있으면 "커스텀 엔티티는 PBR 미적용(실측), 바닐라 엔티티 덮어쓰기로 대체"로 기록한다. 코드상 미지원 근거는 아직 없다.

## R172, R173 E1 이후 실측 결론

실측(Windows 1.26.71.1, VV, 시험 빌드)으로 위 가설은 모두 기각됐다.

- E1(`minecraft:armor_stand` 정의를 덮어 판 지오메트리와 세트가 있는 불투명 텍스처를 씀), E3(`controller.render.armor_stand`)은 같은 텍스처의 `vv:` 판과 밝기 분포가 0.5 이내로 같았다. E1과 E2에서 이름 붙은 `armor_stand` 머티리얼은 알파 90인 판을 잘라 판이 그려지지 않았다.
- E1에 color와 MERS [0,255,255,0] 세트를 붙인 판과 같은 조건의 `vv:` 판은 time 18000, 블룸 0에서 6회 모두 평균 RGB가 같았고 발광이 없었다.
- F1: 바닐라 `minecraft:armor_stand` 정의를 그대로 두고 팩에 색 층과 발광 MERS 세트를 두자 나무색은 정상으로 돌아왔지만(앞의 누락 텍스처는 색 층이 팩에 없던 탓) 발광은 없었다.
- 결론: 이 빌드에서 엔티티의 MERS 발광은 바닐라 정의에서도 화면에 보이지 않았다. 노멀은 액터 PBR 머티리얼에 노멀 샘플러가 없고 바닐라 엔티티 세트도 normal 층을 쓰지 않으므로 엔티티에서 보이지 않는다고 본다(코드와 데이터, 실측과 맞음). 커스텀 엔티티만의 제한이 아니다.
