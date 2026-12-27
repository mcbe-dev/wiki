# <img src="static/img/wiki-logo.png" width="32" height="32" alt=""> MCBE Dev Wiki

[Read in English](https://wiki.mcbe.dev/en/) · [Read in Korean](https://wiki.mcbe.dev/) · [Task guides](https://wiki.mcbe.dev/en/guides/) · [Example add-ons](https://wiki.mcbe.dev/en/design/#example-add-ons)

MCBE Dev Wiki is a bilingual field guide for Minecraft Bedrock Edition developers. It covers JSON UI, server forms, add-ons, the Script API, rendering, and server protocols. You can follow a guide, inspect the pack behind it, and check which behaviors someone has reproduced in Bedrock.

[Technique finder](https://wiki.mcbe.dev/en/reference/finder/) · [Add-on gallery](https://wiki.mcbe.dev/en/design/gallery/) · [Offline search and filter definitions](catalog/README.md)

Use `node scripts/find.mjs techniques rider --full` to compare implementation options or `node scripts/find.mjs addons --purposes showcase --video true` for recorded examples. Both commands use the same [catalog](static/ai/catalog.json) as the site.

## Find a starting point

| I want to… | Start here |
| --- | --- |
| Change a vanilla screen | [Modify a screen](https://wiki.mcbe.dev/en/guides/modify-vanilla-screen/) · [Bindings](https://wiki.mcbe.dev/en/json-ui/bindings/) · [Expressions](https://wiki.mcbe.dev/en/json-ui/expressions/) |
| Build a menu | [Reskin a server form](https://wiki.mcbe.dev/en/guides/reskin-server-form/) · [Chest and inventory menus](https://wiki.mcbe.dev/en/guides/chest-and-inventory-menus/) · [Ore UI and DDUI](https://wiki.mcbe.dev/en/ore-ui/) |
| Display changing values on the HUD | [Send server data](https://wiki.mcbe.dev/en/guides/hud-server-data/) · [Draw item icons and counts](https://wiki.mcbe.dev/en/design/hud-item-icons/) |
| Create an add-on | [Pack structure](https://wiki.mcbe.dev/en/basics/) · [Custom blocks](https://wiki.mcbe.dev/en/guides/custom-block-addon/) · [Script API](https://wiki.mcbe.dev/en/scripting/) · [Rendering](https://wiki.mcbe.dev/en/rendering/) |
| Debug a client or server issue | [Pack loading](https://wiki.mcbe.dev/en/guides/pack-delivery-debugging/) · [Servers and protocols](https://wiki.mcbe.dev/en/server/) · [Engine internals](https://wiki.mcbe.dev/en/internals/) |
| Work with an AI assistant | [Build and test an add-on](https://wiki.mcbe.dev/en/guides/ai-addon-workflow/) · [Reusable prompts](https://wiki.mcbe.dev/en/tools/ai-task-prompts/) · [MCP tools](https://wiki.mcbe.dev/en/tools/mcp-evidence/) |

### Look up a task with an AI assistant

Start with [AGENTS.md](AGENTS.md) for the reading order, verification limits and editing commands. The [short guide list](static/llms.txt) and [bilingual document index](static/ai/index.json) work offline and are published at [llms.txt](https://wiki.mcbe.dev/llms.txt) and [ai/index.json](https://wiki.mcbe.dev/ai/index.json). Each index entry pairs a repository ID with Korean and English titles, descriptions, canonical URLs, file paths, source IDs and downloadable pack IDs.

[Evidence by technique](docs/reference/techniques.mdx) is also available [in English](i18n/en/docusaurus-plugin-content-docs/current/reference/techniques.mdx). The [machine-readable records](static/ai/knowledge.json) link findings and open questions to individual versions, rule IDs and trial rows. Use the [schema and lookup examples](knowledge/README.md) to trace a result back to its source.

### Try a HUD experiment

What happens when five HUD values share one title channel and an alert takes every twentieth tick? The [HUD scheduling experiment](https://wiki.mcbe.dev/en/design/json-ui-performance/hud-queue/) compares three ways to decide which value to send next.

With **Node.js 22 or later**, run this from a checkout without installing the site or launching Minecraft.

```sh
node --test scripts/hud-queue.test.mjs
```

Look at `stale`, `backlog`, and `minPerChannel` in the output. Under load, a first-in, first-out queue sends some values after newer samples arrive. Replacing pending values by key eliminates stale sends in these tests. A fixed rotation also gives each channel an equal share of the available ticks.

The [test](scripts/hud-queue.test.mjs) runs the [same scheduling model](addons/hud-queue/bp/scripts/model.js) as the add-on. It measures the sender's decisions. Network latency and client rendering need a separate in-game check.

### Read the evidence

The [research audit](research/README.md) maps recorded evidence, conflicting reports, field trials and open questions. Run `npm run audit:research` to refresh the reports after reviewing the inputs. Use `npm run audit:research -- --check` to compare them without writing.

The [verification legend](https://wiki.mcbe.dev/en/#verification-level-marks) explains the labels attached to claims. For example, `{measured}` points to an in-game observation, `{vanilla}` identifies a pattern in shipped game data, `{code}` records what an implementation shows, and `{inferred}` marks a conclusion drawn from other evidence.

Read the rule verdict separately from its evidence. A measurement can coexist with conflicting results. Check the game build, platform, pack order, and test conditions before applying a result. For JSON UI, use the [rule index](https://wiki.mcbe.dev/en/reference/rules/) to look up an ID and the [conflict table](https://wiki.mcbe.dev/en/json-ui/conflicts/) to investigate disagreements.

## Work on the wiki

Run commands from the repository root with Node.js 22 or later and npm.

```sh
git clone https://github.com/mcbe-dev/wiki.git
cd wiki
```

Choose one installation. Each `npm ci` replaces the existing `node_modules` directory.

| Goal | Install | Run |
| --- | --- | --- |
| Edit documentation and run checks | `npm ci --omit=dev` | `npm test` and `npm run check` |
| Preview or build the Docusaurus site | `npm ci --include=dev` | `npm start` for Korean or `npm start -- --locale en` for English |

Both `npm start` and `npm run build` run `npm run prepare-site` first. It merges source records, generates the source and rule pages, refreshes the AI indexes and packages downloadable add-ons.

### Edit the right files

| Change | Where to edit |
| --- | --- |
| Article or guide | Write the Korean original in [docs/](docs/) and the English version at the same relative path in [current/](i18n/en/docusaurus-plugin-content-docs/current/). |
| Topic order or labels | Edit [topic-sidebar.mjs](src/plugins/topic-sidebar.mjs) and [English category labels](i18n/en/docusaurus-plugin-content-docs/current.json). Other translated interface strings live in [i18n/en/](i18n/en/). |
| Search filter, pack purpose or gallery media | Edit [catalog/](catalog/README.md). Run `npm run gen-knowledge` and `node --test scripts/catalog.test.mjs`. |
| Technique, evidence or open question | Edit [knowledge/](knowledge/README.md) or the cited source. Run `npm run gen-knowledge` and then `npm run gen-ai`. |
| Page metadata, paths or downloads | Run `npm run gen-ai` after editing the articles. Include both generated files under `static/`. |
| Shared code sample | Put one fenced block in [src/examples/](src/examples/) and import it in each MDX page that uses it. |
| JSON UI rule | Edit [rules/](rules/) and run `npm run gen-rules`. Other rule families use the canonical tables listed in [rules.mjs](scripts/rules.mjs). |
| Source or attribution | Edit [sources/](sources/), add the source ID to the page's `sources` front matter, and run `npm run prepare-site`. Include English metadata where applicable. |
| Native analysis | Keep detailed traces in [native-notes/](native-notes/README.md), outside the published site. Summarize the relevant behavior and limits in the article. |

Use `json` for valid JSON or object members that parse inside braces. Use `jsonc` for comments. The site labels object members automatically. Give schema notation, incomplete excerpts and command lists descriptive titles in `text` fences. Keep the original attribution.

Keep implementation steps and version constraints in the topic article. Link to one experiment record for the setup, control, observations, and failures. Distinguish simulator results from in-game measurements. Add new guides to the [guide index](docs/guides/index.mdx) and trials to the [example index](docs/design/index.mdx) in both languages.

### Keep links working

Links to the wiki are shared outside it, so an address that worked once should keep working.

- **Headings**: write headings in the language of the page. Korean pages take their heading IDs from the English page by position, so `#link` is the same in both languages. Keep the same headings, at the same levels and in the same order, in both files. The earlier Korean IDs keep working on their own.
- **Links to a section**: use the English ID in both languages, such as `[시험 기록](./slot-dock.mdx#five-checks-to-run-first)`. Changing the wording of an English heading changes its ID in both languages, so update the links that `npm run check` lists.
- **Moved or merged pages**: add the old path and the new one to `REDIRECTS` in [redirects.mjs](src/redirects.mjs). One entry covers both languages. List a page in `RETIRED` only if nothing replaces it. `npm run check` reports removed pages that are in neither list. It reads the git history, so it needs a full clone.
- **Moved sections**: point internal links at the new location and keep the old anchor with `<RuleAnchor id="old-section-id" />`.

### Package a trial add-on

1. Put the behavior pack in `addons/<id>/bp/` and the resource pack in `addons/<id>/rp/`. See [hud-queue](addons/hud-queue/) for a complete example.
2. Use unique UUIDs and item identifiers. Tag the test launcher item with `bwiki:test_launcher` and open the test menu only when the player uses it.
3. Match both manifest versions, the BP dependency on the RP, the version in each pack name and description, and the script's `PACK_VERSION` when present. A behavior pack name looks like `[mcbe-dev-wiki]hud-queue-bp_v1.0.1`.
4. Run `npm run build-addons`. The [packager](scripts/build-addons.mjs) validates the packs and writes `static/downloads/[mcbe-dev-wiki]<id>_v<version>.mcaddon`.
5. Embed the download with `<AddonDownload id="hud-queue" />`, substituting your ID. Use the same literal ID on both language pages and list it in backticks in both design indexes. Test it in a separate world and record the loaded version.

### Verify and publish

Run the same checks as the [Pages workflow](.github/workflows/pages.yml) with the full installation.

```sh
npm test
npm run check
npm run build
node scripts/check-built-site.mjs
```

- **Tests** exercise the generators, navigation, and experiment models.
- **Document checks** validate MDX, source IDs, attribution, links, anchors, JSON fences, index freshness, pack coverage, matching headings in both languages, and redirects for removed pages. `ERR` fails the check. Review `WARN` entries for issues such as stale translations. See [check.mjs](scripts/check.mjs) for severity settings.
- **Production builds** put Korean pages in `build/` and English pages in `build/en/`. The final check verifies the home pages, heading IDs, redirects, 404 pages, search files, indexed routes, packaged downloads, and embedded videos. Use `npm run serve` to preview the result.
- **Deployment** runs through GitHub Pages on successful builds of the public repository's `main` branch. Pull requests run the checks without publishing.

<details>
<summary>Build time and disk usage</summary>

For a Korean-only preview, run `npm run build -- --locale ko --out-dir build-preview`. This keeps the full output directory intact.

With no extra arguments, the [build script](scripts/build-site.mjs) builds both locales in parallel when at least four CPUs and 8 GiB of memory are available. Set `WIKI_PARALLEL=0` for a sequential build or `WIKI_PARALLEL=1` to force parallel builds. In PowerShell, use `$env:WIKI_PARALLEL='0'` before running the build.

The Rspack disk cache is off by default. Enabling it with `WIKI_DISK_CACHE=1` can increase the size of `node_modules/.cache/rspack`.

</details>

## License and attribution

The project's original writing, code, and trial add-ons use the [MIT License](LICENSE). Third-party excerpts retain their own licenses, including GPL terms where marked. Keep the license, [third-party notices](NOTICE.md), and each excerpt's attribution and license label when redistributing material.

See the [license guide](https://wiki.mcbe.dev/en/reference/license/) and [source registry](https://wiki.mcbe.dev/en/reference/sources/) for individual terms. The `private-research` source ID groups findings whose underlying material cannot be published.

MCBE Dev Wiki is an independent community project unaffiliated with Mojang or Microsoft.

## Wiki MCP

[로컬 MCP 설정과 조회 예](AGENTS.md#local-wiki-mcp) · [증상별 해결 절차](docs/reference/troubleshooting.mdx)

`npm ci --omit=dev` 뒤 다음과 같이 저장소의 절대 경로를 지정한다. 이 서버는 표준 입출력으로 로컬 위키 자료만 읽는다. 게임을 실행하거나 설정을 변경하지 않는다.

```json
{
  "mcpServers": {
    "mcbe-wiki": { "command": "node", "args": ["/absolute/path/to/wiki/scripts/wiki-mcp.mjs"] }
  }
}
```
