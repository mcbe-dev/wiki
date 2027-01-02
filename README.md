# <img src="static/img/wiki-logo.png" width="36" height="36" alt=""> MCBE Dev Wiki

**English** · [한국어 README](README.ko.md) · [English wiki](https://wiki.mcbe.dev/en/) · [한국어 위키](https://wiki.mcbe.dev/)

Build Minecraft Bedrock add-ons and servers with examples you can run. Follow a technique from the guide to the pack, then check what happened on a particular game build, device or server.

**[Find a technique](https://wiki.mcbe.dev/en/reference/finder/)** · **[Download an add-on](https://wiki.mcbe.dev/en/design/gallery/)** · **[Diagnose a problem](https://wiki.mcbe.dev/en/reference/troubleshooting/)** · **[Compare builds](https://wiki.mcbe.dev/en/reference/compatibility/)** · **[Use AI tools](#search-offline-or-with-an-ai-assistant)**

| [Kart steering](https://wiki.mcbe.dev/en/guides/motion-kart/) | [Inventory slider](https://wiki.mcbe.dev/en/design/invui/ddui/slider/) | [Clockwork bird](https://wiki.mcbe.dev/en/design/clockwork-bird/) |
| :---: | :---: | :---: |
| [![Kart with countersteering front wheels](static/img/design/motion-kart-drift.png)](https://wiki.mcbe.dev/en/guides/motion-kart/) | [![A slider showing different local and server values](static/img/design/invui/ddui/slider/slider.jpg)](https://wiki.mcbe.dev/en/design/invui/ddui/slider/) | [![Three wing positions showing the delay at the tips](static/img/design/clockwork-bird.png)](https://wiki.mcbe.dev/en/design/clockwork-bird/) |
| [Source](addons/motion-kart/) · [Pack](https://wiki.mcbe.dev/en/design/gallery/?view=motion-kart) | [Source](addons/inventory-ui-slider/) · [Pack and video](https://wiki.mcbe.dev/en/design/gallery/?view=inventory-ui-slider) | [Source](addons/clockwork-bird/) · [Pack](https://wiki.mcbe.dev/en/design/gallery/?view=clockwork-bird) |

## Play a showcase add-on

**[STARWELL](https://wiki.mcbe.dev/en/showcase/starwell/)** is a solo idle game drawn with JSON UI. Download a world and play it, then use the technique table to find the page and [source](projects/starwell/) behind each part of the screen. **[Pocket 2048](https://wiki.mcbe.dev/en/showcase/pocket-2048/)** puts 2048 on a console item you can craft in a survival world, and you swipe the board with a finger on a phone ([source](projects/pocket-2048/)). **[Skipstone](https://wiki.mcbe.dev/en/showcase/skipstone/)** lets you launch a stone and ride behind it as it skips across the sea ([source](projects/skipstone/)). The [showcase](https://wiki.mcbe.dev/en/showcase/) is kept apart from the example packs that teach or measure one technique.

[![Four planets in STARWELL](static/img/projects/starwell/planets.jpg)](https://wiki.mcbe.dev/en/showcase/starwell/)

## Follow a first example

**[Trail Journal](https://wiki.mcbe.dev/en/design/trail-journal/)** connects a custom item, a server form, player-specific storage and a JSON UI progress display. You can try the result before reading the code.

1. [Download the pack](https://wiki.mcbe.dev/en/design/gallery/?view=trail-journal), open it in Minecraft and enable only its behavior and resource packs in a new test world with commands enabled.
2. Run `/give @s bwiki:trail_journal` in chat. Use the book and choose **Start**.
3. Break three blocks. Watch the counter, then use the book again to check or reset the task.

Trace a block break from [the script](addons/trail-journal/bp/scripts/main.js) to [the HUD label](addons/trail-journal/rp/ui/trailcard.json). The article separates the Windows screenshots from the [two-player simulation](scripts/trail-journal.test.mjs) and lists what still needs a live test.

**Porting it to a server?** Compare [how four servers open the form and send the title](https://wiki.mcbe.dev/en/server/implementation-matrix/). The comparison follows each project’s APIs and source code. Testing all four on the same protocol version is still open.

## Find a starting point

| What are you building? | Start here | Check the limits |
| --- | --- | --- |
| A custom block or fluid | [First block](https://wiki.mcbe.dev/en/guides/custom-block-addon/) · [Flowing fluids](https://wiki.mcbe.dev/en/content/custom-fluids/) | [Block rendering](https://wiki.mcbe.dev/en/rendering/block-rendering/) |
| A menu or screen | [Modify a vanilla screen](https://wiki.mcbe.dev/en/guides/modify-vanilla-screen/) · [Reskin a form](https://wiki.mcbe.dev/en/guides/reskin-server-form/) | [Inventory input](https://wiki.mcbe.dev/en/guides/chest-and-inventory-menus/) · [Ore UI](https://wiki.mcbe.dev/en/ore-ui/) |
| A live HUD | [Send data to the HUD](https://wiki.mcbe.dev/en/guides/hud-server-data/) | [Compare titles, subtitles and alerts](https://wiki.mcbe.dev/en/design/hud-routing/) |
| A vehicle and rider | [Synchronize the animations](https://wiki.mcbe.dev/en/guides/rider-animation/) | [What happens when only the seat bone moves](https://wiki.mcbe.dev/en/reference/finder/?view=tech-seat-bone) |
| A server feature | [BDS, Dragonfly, PocketMine-MP and Nukkit](https://wiki.mcbe.dev/en/server/implementation-matrix/) | [Pack delivery](https://wiki.mcbe.dev/en/server/resource-pack-delivery/) · [Protocol](https://wiki.mcbe.dev/en/server/protocol-basics/) |
| A pack that fails to load | [Check dependencies and activation](https://wiki.mcbe.dev/en/guides/pack-delivery-debugging/) | [Search by symptom](https://wiki.mcbe.dev/en/reference/troubleshooting/) |

[All guides](https://wiki.mcbe.dev/en/guides/) · [Experiments](https://wiki.mcbe.dev/en/design/) · [JSON UI rules](https://wiki.mcbe.dev/en/reference/rules/) · [Script API](https://wiki.mcbe.dev/en/scripting/) · [Rendering](https://wiki.mcbe.dev/en/rendering/)

## What does “verified” mean?

We collect leads from official documentation, vanilla assets, forums and community projects. Where possible, we check them through native code analysis and in-game experiments. Each finding has its own scope. The [evidence table](https://wiki.mcbe.dev/en/reference/techniques/) keeps observations, code readings, simulations and open questions separate.

**Can a smaller form inherit an old button count?** Compare [rule COL-34](https://wiki.mcbe.dev/en/reference/rules/collections-and-factory/#col-34) with the [observations by build](https://wiki.mcbe.dev/en/reference/techniques/#tech-forms) for `#form_button_length`.

| Windows build | Evidence | Result |
| --- | --- | --- |
| 1.26.52 | In-game observation | A smaller form retained the previous large count. |
| 1.26.65.1 | In-game retest | After a 30-button form, a four-button form reported 4. |
| 1.26.70.3 | Native code analysis | The code read the current form’s button array length. |

It is still unclear whether screen reuse or binding updates explain the difference. When a grid must fit the form exactly, [send the count separately](https://wiki.mcbe.dev/en/guides/reskin-server-form/). Match the exact build, platform, input, server, experiments and pack order. A manifest minimum only tells you what the pack declares.

Select a footnote number to see the evidence for that statement and return using the arrow. Switch to **Research** at the top of the article to display evidence types inline. Inferences, conflicting reports and missing checks stay visible in both modes.

[Evidence labels](https://wiki.mcbe.dev/en/#verification-level-marks) · [Conflicting reports](https://wiki.mcbe.dev/en/json-ui/conflicts/) · [Sources](https://wiki.mcbe.dev/en/reference/sources/) · [Native notes](native-notes/README.md) · [Research gaps](research/summary.md)

## Search offline or with an AI assistant

Clone the repository and use Node.js 22 or later. The following searches work without installing dependencies or starting Minecraft.

```sh
git clone https://github.com/mcbe-dev/wiki.git
cd wiki
node scripts/find.mjs techniques rider --full
node scripts/find.mjs references COL-34 --kind rule
node scripts/find.mjs addons --purposes showcase --video true
```

The [CLI filters](catalog/README.md) and site use the same catalog. For an AI assistant, start with [AGENTS.md](AGENTS.md) and [llms.txt](static/llms.txt). For example, ask the assistant to work from the cloned repository.

> On Windows 1.26.65.1, can I use `#form_button_length` after opening a larger form? Cite the rule and original observation, explain any conflicting result and tell me what to test on touch.

| Data | What to look up |
| --- | --- |
| [index.json](static/ai/index.json) | Page ID, both languages, local paths, public URLs and sources |
| [catalog.json](static/ai/catalog.json) | Technique IDs, alternatives, pack commands, media and build records |
| [knowledge.json](static/ai/knowledge.json) · [Schema](knowledge/README.md) | Claims, supporting experiments, rules and unresolved questions |
| [references.json](static/ai/references.json) · [problems.json](static/ai/problems.json) | Rule text, research files, symptoms and diagnostic steps |

Without a checkout, start with the published [llms.txt](https://wiki.mcbe.dev/llms.txt) and [bilingual index](https://wiki.mcbe.dev/ai/index.json).

### Wiki MCP

Run `npm ci --omit=dev` or use the full installation below. Add the following to an MCP client that supports stdio, replacing the path with the absolute path to this checkout.

```json
{
  "mcpServers": {
    "mcbe-wiki": {
      "command": "node",
      "args": ["/absolute/path/to/wiki/scripts/wiki-mcp.mjs"]
    }
  }
}
```

The [read-only server](scripts/wiki-mcp.mjs) loads local JSON at startup. Restart it after refreshing the indexes. It never launches Minecraft.

- **Discover** with `search_techniques`, `search_references` and `find_known_issues`.
- **Check the evidence** with `get_claim`, `find_compatible_versions` and `find_conflicts`.
- **Reproduce** with `get_reproduction_steps`. Try the pack ID `hud-bus` or the trial variant `R131-B`.

[AI development workflow](https://wiki.mcbe.dev/en/guides/ai-addon-workflow/) · [Example prompts](https://wiki.mcbe.dev/en/tools/ai-task-prompts/) · [MCP setup and examples](AGENTS.md#local-wiki-mcp) · [Transport test](scripts/wiki-mcp.test.mjs)

## Repeat an experiment

The [HUD Bus study](https://wiki.mcbe.dev/en/design/hud-routing/) compares ways to send status and alerts. In the [recorded Windows runs](trials/hud-bus/windows-1.26.71.1.txt), the `full` mode sent 100 titles in 400 ticks. The `dirty` mode sent 56 by skipping unchanged values between periodic refreshes. This comparison measures sender activity. Screen latency requires a separate recording.

```sh
node scripts/regression.mjs --bus trials/hud-bus/windows-1.26.71.1.txt
node scripts/recheck.mjs 1.26.70.3 1.26.71.1 COL-34 hud-bus --kit > retest.json
```

The first command checks recorded counters against the pack logic. The second creates a retest plan for the selected rule and pack. A pending row is a test to run. For a fresh measurement, see the [trial instructions](trials/README.md) and [Bedrock MCP runner](scripts/measure-bus.mjs). The runner sends a command in an open test world.

<details>
<summary>Explore the scheduling model without Minecraft</summary>

Run `node --test scripts/hud-queue.test.mjs` and compare `stale`, `backlog` and `minPerChannel`. The [queue experiment](https://wiki.mcbe.dev/en/design/json-ui-performance/hud-queue/) explains why replacing pending values by key prevents stale sends in this model and how rotation divides the available ticks.

</details>

## Work on the wiki

Run commands from the repository root with Node.js 22+ and npm. Choose one installation. Each `npm ci` replaces `node_modules`.

| Goal | Install | Run |
| --- | --- | --- |
| Edit and check documents | `npm ci --omit=dev` | `npm test` and `npm run check` |
| Preview or build the site | `npm ci --include=dev` | `npm start` for Korean or `npm start -- --locale en` for English |

Both `npm start` and `npm run build` run `npm run prepare-site` first. It merges sources, regenerates pages and indexes, and packages downloads. Include updated tracked outputs with the change.

<details>
<summary>Where to edit articles, rules, evidence and indexes</summary>

| Change | Edit and check |
| --- | --- |
| Guide or experiment | Write Korean in [docs/](docs/) and English at the same path under [current/](i18n/en/docusaurus-plugin-content-docs/current/). Link from both languages’ [guide](docs/guides/index.mdx) or [experiment](docs/design/index.mdx) indexes. |
| Navigation | Update [topic-sidebar.mjs](src/plugins/topic-sidebar.mjs) and [English labels](i18n/en/docusaurus-plugin-content-docs/current.json). |
| Shared example | Import one fenced block from [src/examples/](src/examples/) in both languages. Use `json` for valid JSON or object members, `jsonc` for comments and titled `text` fences for fragments. |
| Rule or source | Edit [JSON UI rules](rules/) and run `npm run gen-rules`. See [rules.mjs](scripts/rules.mjs) for other families. Register [sources](sources/) with English metadata and cite IDs in the page’s `sources` field. |
| Claim or test | Edit [knowledge/](knowledge/README.md) and cite the setup, controls, results and limitations. Keep detailed traces in [native-notes/](native-notes/README.md). Run `npm run gen-knowledge`. |
| Filters, media or pack manifests | Check the [catalog](catalog/README.md), run `npm run gen-knowledge` and `node --test scripts/catalog.test.mjs`. |
| Page metadata, paths or downloads | Run `npm run gen-ai`. Check [llms.txt](static/llms.txt) and [index.json](static/ai/index.json). |

Keep the [evidence labels](https://wiki.mcbe.dev/en/#verification-level-marks) in the source. Put a label after the statement it supports. Combine repeated labels only when the method and conditions match. For a direct link to research notes, add a unique quotation in each language and a unique source excerpt to [evidence-links.json](src/data/evidence-links.json). Attach a screenshot only when it shows that claim. Run `node --test scripts/remark-evidence.test.mjs`.

After refreshing the indexes, update the [research audit](research/README.md) with `npm run audit:research`. Verify with `npm run audit:research -- --check`.

</details>

<details>
<summary>Preserve links when moving a page or heading</summary>

- Keep heading levels and order aligned. Both languages use the English section ID by position. Update links in both languages when an English heading changes.
- Keep the old anchor with `<RuleAnchor id="old-section-id" />` and point internal links to the new section.
- Add a moved page to `REDIRECTS` in [redirects.mjs](src/redirects.mjs). One entry covers both languages. Use `RETIRED` only when there is no replacement. The removed-page check needs full Git history.

</details>

<details>
<summary>Package and publish a trial add-on</summary>

1. Put the packs in `addons/<id>/bp/` and `addons/<id>/rp/`. See [hud-queue](addons/hud-queue/).
2. Give each pack and item unique identifiers. Tag the launcher item with `bwiki:test_launcher` and open the test menu only when the player uses it.
3. Match both manifest versions, the BP dependency on the RP, the names, descriptions and `PACK_VERSION` where present. A BP name looks like `[mcbe-dev-wiki]hud-queue-bp_v1.0.1`.
4. Run `npm run build-addons`. The [packager](scripts/build-addons.mjs) validates the packs and writes `static/downloads/[mcbe-dev-wiki]<id>_v<version>.mcaddon`.
5. Use the literal ID in `<AddonDownload id="hud-queue" />` on both language pages and list it in backticks in both design indexes. Test in a separate world and record the loaded version.

</details>

### Verify and publish

With the full installation, run the same checks as [GitHub Actions](.github/workflows/pages.yml).

```sh
npm test
npm run check
npm run build
node scripts/check-built-site.mjs
```

Review `WARN` entries such as stale translations separately. `ERR` fails the [document check](scripts/check.mjs). The final check needs the complete Korean and English build. Preview it with `npm run serve`. Pull requests run checks. Successful builds on the public repository’s `main` branch deploy to GitHub Pages.

<details>
<summary>Preview a single language or limit build resources</summary>

Run `npm run build -- --locale ko --out-dir build-preview` for a separate Korean preview. The [build script](scripts/build-site.mjs) normally builds both languages in parallel with at least four CPUs and 8 GiB of memory. Use `WIKI_PARALLEL=0` for a sequential build or `WIKI_PARALLEL=1` to force parallel builds. In PowerShell, set `$env:WIKI_PARALLEL='0'` before building. The optional `WIKI_DISK_CACHE=1` setting uses extra space in `node_modules/.cache/rspack`.

</details>

## License and attribution

Original writing, code and trial add-ons use the [MIT License](LICENSE). Third-party excerpts retain their own terms, including GPL licenses where marked. Preserve the license, [notices](NOTICE.md) and each excerpt’s attribution and license label. The [license guide](https://wiki.mcbe.dev/en/reference/license/) and [source registry](https://wiki.mcbe.dev/en/reference/sources/) explain individual terms. `private-research` identifies findings whose underlying material cannot be published.

MCBE Dev Wiki is an independent community project unaffiliated with Mojang or Microsoft.
