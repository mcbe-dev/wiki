# entity-clip-plane

엔티티 하나를 월드 높이 평면에서 자르는 최소 팩. 고리 아래로 내려간 몸이 어느 카메라에서도 보이지 않는다. 다른 엔티티, 블록, 파티클은 건드리지 않는다. 조사 내용은 `native-notes/render-masks/findings.md`에 있다.

Windows와 Android 1.26.71.1, 로컬 월드에서 확인했다.

## 사용

```mcfunction
/summon clip:creature ~ ~1 ~3 200 0
/summon clip:plain ~3 ~1 ~3 200 0
/event entity @e[family=clip] clip:sink
/event entity @e[family=clip] rdm:gone
```

`clip:creature`는 자른 개체, `clip:plain`은 같은 모델과 애니메이션을 자르지 않은 대조다. 소환하면 2초 동안 올라오고 `clip:sink`는 내려간다. `rdm:gone`은 지운다.

## 구성

| 파일 | 내용 |
| --- | --- |
| `rp/materials/entity.material` | `creature_clip_mask`(색 쓰기 끔), `creature_clip_body`(`depthFunc: Equal`) |
| `rp/models/entity/creature.geo.json` | 원본 지오메트리와, 텍셀마다 마스크를 줄 수 있게 UV를 펼친 `_mask` 지오메트리 |
| `rp/textures/entity/creature_mask/` | 애니메이션 시각별 알파 마스크. 초당 20장 |
| `rp/render_controllers/creature.json` | 원본, 마스크, 몸, 이펙트 컨트롤러 |

## 다시 만들기

Python 3.10 이상, NumPy, Pillow가 필요하다. 저장소 루트에서 실행한다. `bp`와 `rp` 폴더를 새로 쓴다.

```sh
python trials/render-masks/sample.py addons/entity-clip-plane
```

자기 엔티티에는 `trials/render-masks/bake.py`를 쓴다. 지오메트리, 애니메이션, 클라이언트 엔티티, 렌더 컨트롤러가 파일 하나씩인 리소스 팩을 받는다.

```sh
python trials/render-masks/bake.py RP_IN RP_OUT NAME summon=v.spawn_clock,death=v.death_clock --skip fx_,portal
```
