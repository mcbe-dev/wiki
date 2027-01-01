# combat-overlay

리소스 팩만으로 소, 좀비, 플레이어 위에 충돌 상자, 체력, 카메라에서 상자까지의 거리, FPS를 그린다. 3블록 안의 대상은 상자가 초록색이 된다. 설명은 `docs/rendering/entity-overlay.mdx`에 있다.

행동 팩은 같은 값을 스크립트로 읽어 액션바에 보여 주는 대조용이다. 표시는 리소스 팩만 켜도 나온다. Windows 1.26.71.1 로컬 월드에서 확인했다.

## 다시 만들기

`VANILLA`는 bedrock-samples의 `cow.entity.json`, `zombie.entity.json`, `player.entity.json`을 모은 폴더다.

```sh
node addons/combat-overlay/tools/build.mjs VANILLA addons/combat-overlay/rp
```
