# custom-fluid

이 작업은 온전히 FonnyFofo(@WanMine)의 디스코드 스레드에서 시작되었습니다. 깊이 감사드립니다.

바닐라 물의 모양과 흐름 규칙을 따르는 커스텀 액체 템플릿입니다(Bedrock 1.26.71 기준). 원리와 한계는 `docs/content/custom-fluids.mdx`, 측정 조건은 `native-notes/custom-fluid.md`에 있습니다. 액체마다 폴더 하나를 두고 빌드하면 블록, 양동이, 텍스처, 스크립트가 만들어집니다.

## 들어 있는 액체

| 액체 | 폴더 | `ticks` | `decay` | 바탕 그림과 색 |
|---|---|---|---|---|
| 산성액 | `acid` | 5 | 1 | `water` `"#78FF46" 0.7` |
| 마그마 | `magma` | 30 | 2 | `lava` `"#FF9A8C"` |
| 원유 | `oil` | 10 | 2 | `water` `"#14101C:#8A7CA8"` |
| 벌꿀액 | `honey` | 20 | 2 | `honey_top,honey_side` |
| 엔더액 | `ender` | 5 | 1 | `portal` `"#FFFFFF" 0.8` |
| 냉각액 | `cryo` | 10 | 1 | `lava` `"#1C74D0:#E6FCFF"` |
| 수은 | `mercury` | 3 | 1 | `water` `"#747C88:#FFFFFF"` |
| 스컬크액 | `sculk` | 30 | 2 | `sculk` `"#071318:#36F2E2"` |

서로 만난 자리에 생기는 블록입니다. 마그마와 산성액은 마그마 칸이 원천이면 앞, 흐르는 칸이면 뒤의 블록이 됩니다.

| | 산성액 | 마그마 | 원유 | 벌꿀액 | 엔더액 | 냉각액 | 수은 |
|---|---|---|---|---|---|---|---|
| **마그마** | `obsidian` / `cobblestone` |  |  |  |  |  |  |
| **원유** | `moss_block` | `coal_block` |  |  |  |  |  |
| **벌꿀액** | `slime` | `honeycomb_block` | `mud` |  |  |  |  |
| **엔더액** | `purpur_block` | `crying_obsidian` | `blackstone` | `magenta_glazed_terracotta` |  |  |  |
| **냉각액** | `prismarine` | `smooth_basalt` | `tinted_glass` | `sponge` | `amethyst_block` |  |  |
| **수은** | `oxidized_copper` | `gilded_blackstone` | `deepslate` | `raw_copper_block` | `end_stone` | `packed_ice` |  |
| **스컬크액** | `verdant_froglight` | `soul_soil` | `dark_prismarine` | `resin_block` | `warped_wart_block` | `sea_lantern` | `tuff` |

바닐라 물, 용암과의 반응은 각 `fluid.json`에 있습니다.

## 액체 추가하기

1. `fluids/acid`를 복사해 새 폴더를 만듭니다.
2. `still.png`(고인 면)와 `flow.png`(흐르는 면)를 바꿉니다. 정사각형 한 장이거나, 정사각형 프레임을 세로로 이은 그림이면 됩니다. `flow.png`가 한 장이면 아래로 흐르는 애니메이션을 자동으로 만듭니다. `bucket.png`가 있으면 양동이 아이템의 그림으로 쓰고, 없으면 자동으로 그립니다.
3. `fluid.json`을 고칩니다.
4. `python3 tools/build.py`를 실행합니다(Python 3와 Pillow 필요). `bp`와 `rp`가 새로 만들어집니다. 직접 고치는 스크립트는 `bp/scripts`의 `main.js`, `engine.js`, `look.js`, `bucket.js`, `inside.js`이고 나머지는 빌드가 덮어씁니다. 다른 폴더에 만들려면 `python3 tools/build.py <폴더>`로 실행합니다.

팩 UUID는 액체 ID 목록에서 만들어지므로, 액체를 더하거나 빼면 새 팩이 됩니다. 이때는 월드에 팩을 다시 적용하십시오.

## 바닐라 텍스처로 그림 만들기

```bash
git clone --depth 1 https://github.com/Mojang/bedrock-samples
python3 tools/recolor.py bedrock-samples/resource_pack fluids/<이름> <바탕 그림> [색] [불투명도]
```

- 바탕 그림: `water`, `lava` 또는 블록 텍스처 이름. `honey_top,honey_side`처럼 고인 면과 흐르는 면을 나눠 쓸 수 있습니다.
- 색: `#RRGGBB`는 그림에 곱하고, `#RRGGBB:#RRGGBB`는 가장 어두운 점과 가장 밝은 점의 색을 정합니다.
- `still.png`, `flow.png`, `bucket.png`를 한꺼번에 만듭니다.

이 폴더의 액체와 양동이 그림은 이렇게 만들었습니다. 원본 텍스처의 저작권은 Mojang에 있으며, 그림을 쓰거나 배포할 때는 [Minecraft 최종 사용자 사용권 계약](https://www.minecraft.net/eula)을 따르십시오.

## fluid.json

| 항목 | 기본값 | 뜻 |
|---|---|---|
| `id` | 필수 | 블록 ID. 양동이는 `<id>_bucket` |
| `name` | id | 이름. 문자열 또는 `{"en_US": …, "ko_KR": …}` |
| `ticks` | 5 | 한 칸 퍼지는 데 걸리는 틱. 물은 5, 오버월드 용암은 30. 클수록 느림 |
| `decay` | 1 | 한 칸마다 낮아지는 단계(1~7). 물은 1, 오버월드 용암은 2. 클수록 짧게 퍼짐 |
| `slopeSearch` | 4 | 내려갈 곳을 찾는 거리(칸) |
| `isRenewable` | true | 원천 두 개 사이에 새 원천이 생기는지 |
| `light` | 0 | 밝기(0~15) |
| `ticksPerFrame`, `stillTicksPerFrame` | 2 | 흐르는 면, 고인 면의 애니메이션 속도 |
| `reactions` | [] | 다른 액체와 만났을 때 생기는 블록 |
| `inside` | {} | 액체 안에 들어갔을 때의 동작 |

### 액체 안에서의 동작

| `inside`의 항목 | 기본값 | 뜻 |
|---|---|---|
| `fog` | `still.png`의 평균색을 어둡게 한 색 | 머리가 잠겼을 때의 안개 색(`"#RRGGBB"`). `false`면 넣지 않음 |
| `damage` | 0 | 1초마다 입는 피해 |
| `sink` | 1 | 가라앉는 속도의 배율 |
| `current` | 1 | 물살 세기의 배율 |
| `isExtinguishing` | false | 몸에 붙은 불을 끄는지 |

점프 키를 누르면 떠오르고, 낙하 피해를 입지 않습니다. 넉백과 점프 입력으로 이 동작을 만들 수 있다는 것은 FonnyFofo의 애드온이 먼저 보여 주었습니다.

### 만남 반응

```json
{
  "with": ["minecraft:water", "fluid:acid"],
  "from": ["side", "above"],
  "self": { "source": "minecraft:obsidian", "flowing": "minecraft:cobblestone" },
  "sound": "random.fizz"
}
```

- `with`: 상대 액체. 바닐라 물, 용암과 다른 커스텀 액체를 모두 쓸 수 있습니다.
- `from`: 상대가 있는 방향. `side`, `above`, `below`. 생략하면 전부입니다.
- `self`: 이 액체의 칸이 바뀔 블록. `other`: 상대 칸이 바뀔 블록.
- 블록은 하나만 쓰거나, 원천(`source`)과 흐르는 칸(`flowing`)을 나눠 쓸 수 있습니다.
- `below`는 이 액체가 아래로 흘러 들어가려 할 때 일어납니다. 맞는 반응이 없으면 두 액체는 서로 막힙니다.

같은 만남을 양쪽 액체에 모두 적을 필요는 없습니다. 예제 `fluids/magma`는 바닐라 용암과 같은 반응(흑요석, 조약돌, 돌)을 합니다.

## 물과 비교한 결과

BDS 1.26.71.1에서 같은 지형에 진짜 물과 `ticks` 5, `decay` 1 액체를 놓고 틱마다 비교했습니다(무작위 장면 12개, 청크 하나 안).

| 비교 | 일치 |
|---|---|
| 다 퍼진 뒤의 모양 | 12개 모두 완전히 같음 |
| 퍼지는 도중 | 99.8% (칸×틱) |
| 원천을 없앤 뒤 마르는 도중 | 87.7% (칸×틱) |

- 마르는 도중의 차이는 칸이 줄어드는 순서에서 나옵니다. 일부 장면은 기록이 끝날 때까지 아직 마르는 중이어서 남은 칸이 달랐습니다. 바닐라 물도 같은 장면을 다른 청크에 놓으면 마르는 순서가 달라집니다.
- 비교에 쓴 스크립트는 `test`에 있습니다.

## 바닐라와 다른 점과 한도

- 모퉁이 높이는 1/9칸 단위로 반올림합니다. 바닐라와의 차이는 최대 약 0.9픽셀입니다.
- 흐르는 텍스처의 방향은 45° 단위입니다. 바닐라는 각도에 제한이 없습니다.
- 커스텀 블록이므로 헤엄치는 자세가 나오지 않고 숨이 줄지 않으며, 다른 블록을 액체에 잠기게 할 수 없습니다.
- 물처럼 `decay`가 1인 액체는 블록 순열을 3,640개, 용암처럼 2인 액체는 4,368개 씁니다. 월드 전체가 65,536개를 넘으면 경고가 나오므로 액체는 열다섯 개 정도까지가 적당합니다.
- 1.2.0에서 1.3.0으로 올리면 팩 UUID가 바뀌므로 월드에 팩을 다시 적용하십시오. 산성액과 마그마의 상태 번호는 그대로입니다.
- 옆 청크를 불러오지 않아 원천까지의 거리를 알 수 없는 칸은 청크가 돌아올 때까지 그대로 둡니다(`test/chunk-edge.js`).
- 1.1.0에서 올리면 상태 번호가 달라져 이미 놓인 액체의 모양이 뒤섞입니다. 액체를 걷어 낸 뒤 올리거나 월드 사본에서 먼저 확인하십시오.
- 흐르거나 마르는 도중에 잠깐 나오는 가파른 모양은 모델을 만들지 않고 가장 가까운 모양으로 보여 줍니다. 시험한 장면에서 멈춘 액체는 모든 칸이 정확한 모양이었고, 움직이는 동안에는 약 99.9%의 칸이 정확한 모양이었습니다.
- 흐름은 스크립트가 계산합니다. 시험한 PC의 BDS에서 원천 하나가 180칸으로 퍼질 때 가장 긴 틱이 9ms, 원천 9개가 동시에 1,596칸으로 퍼질 때 20ms였습니다. 한 틱에 64칸(`engine.js`의 `PER_TICK`)까지만 계산하므로 많은 칸이 한꺼번에 움직이면 조금 늦게 퍼집니다.
- Galaxy S22에서는 Fancy와 Vibrant Visuals에서 모두 흘렀습니다. Vibrant Visuals에서는 액체 안의 안개 색이 적용되지 않습니다. Windows의 Vibrant Visuals와 멀티플레이는 시험하지 않았습니다.
