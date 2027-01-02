# 쇼케이스 애드온 (`projects/`)

위키의 기술을 모아 만든 배포용 애드온의 소스다. 배포 목록과 올리는 기준은 [위키 페이지](../docs/showcase/index.mdx)에 있다. 기술 하나를 보여 주는 예제는 [addons/](../addons/README.md), 측정용 키트는 [trials/](../trials/README.md)에 둔다.

| 폴더 | 위키 페이지 |
| --- | --- |
| [starwell/](./starwell/README.md) | [STARWELL · 별의 우물](../docs/showcase/starwell.mdx) |
| [pocket-2048/](./pocket-2048/README.md) | [포켓 2048](../docs/showcase/pocket-2048.mdx) |
| [skipstone/](./skipstone/README.md) | [퐁당 · 물수제비](../docs/showcase/skipstone.mdx) |

## 새 애드온 등록

1. `projects/<id>/`에 소스와 `README.md`를 둔다. 빌드 결과는 저장소에 넣지 않는다.
2. `docs/showcase/<id>.mdx`와 같은 경로의 영어 페이지를 만들고 `<ProjectDownload id="<id>" />`를 넣는다. 두 언어의 `index.mdx` 목록에도 추가한다.
3. [releases.json](./releases.json)에 버전, 최소 게임 버전, 파일 이름과 바이트 수를 적는다. 파일 이름에는 버전을 넣는다.
4. `node --test scripts/projects.test.mjs`로 등록 누락을 검사한다.

## 새 판 배포

1. 애드온 폴더에서 테스트와 빌드를 하고 게임에서 확인한다. STARWELL은 `npm ci --include=dev`, `npm test`, `npm run build:release`를 실행한다. 위키의 `npm test`는 애드온 자체의 테스트를 실행하지 않는다.
2. `releases.json`과 두 언어 페이지의 버전, 확인한 환경을 고친다.
3. STARWELL은 기본판을 `build/`에서, Lite를 `build/lite/`에서 각각 복사한다. 기본판의 파일 이름은 `Starwell-<version>`, Lite는 `Starwell-<version>-lite`로 시작한다. 자동 시작 월드는 `-beta.mcworld`, 실험 기능 없는 월드는 `-stable.mcworld`, 애드온은 `.mcaddon`을 붙인다. 여섯 파일의 크기와 `releases.json`의 `size`를 바이트 단위로 대조한다.
   포켓 2048은 `npm ci`, `npm run build`, `npm test`를 실행하고 `build/`의 `Pocket2048-<version>-beta.mcworld`, `-stable.mcworld`, `.mcaddon`을 그대로 올린다.
   물수제비도 같은 명령을 실행하고 `Skipstone-<version>.mcworld`와 `.mcaddon`을 올린다.
4. `main`에 합친 뒤 같은 커밋에 `<id>-v<version>` 태그로 릴리스를 만들고 파일을 올린다. 페이지의 다운로드 주소는 이 태그와 파일 이름으로 정해진다.

```sh
gh release create starwell-v2.14.4 --repo mcbe-dev/wiki --target main --title "STARWELL 2.14.4" --notes-file notes.md Starwell-2.14.4-beta.mcworld Starwell-2.14.4-stable.mcworld Starwell-2.14.4.mcaddon Starwell-2.14.4-lite-beta.mcworld Starwell-2.14.4-lite-stable.mcworld Starwell-2.14.4-lite.mcaddon
```
