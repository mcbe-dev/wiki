# MCBE Dev Wiki

## Answering a Bedrock development question

1. Identify the game build, stable or preview, client platform, local world or server implementation, enabled experiments and relevant pack order. Read the target project's manifests, installed type declarations and lockfile for API versions. Keep the engine version, file format and module versions separate.
2. Use [the technique finder and gallery data](static/ai/catalog.json) for implementation options and packs. Try `node scripts/find.mjs techniques rider --full` or `node scripts/find.mjs addons --id rider-link-kit --full`. Follow the [filter definitions](catalog/README.md). Search [the bilingual index](static/ai/index.json) by task, identifier or add-on ID. Each page has a stable repository ID, then `ko` and `en` records with title, description, canonical URL, local file, source IDs and downloadable add-ons. [llms.txt](static/llms.txt) lists starting points. Both files work in a fresh checkout.
3. Open the task guide, follow the topic link, then check the experiment or pack. Read the surrounding conditions before citing a single row. Use the corresponding English path under `i18n/en/docusaurus-plugin-content-docs/current/` for an English answer.
4. Report the recommended approach, applicable versions and limits, then cite the exact article section or rule ID. Identify untested environments. Keep observed failures and conflicting results visible.

| Need | Start here | Check next |
| --- | --- | --- |
| Choose an implementation | [Guides](docs/guides/index.mdx) | [Experiments and example packs](docs/design/index.mdx) |
| Change a screen or HUD | [JSON UI](docs/json-ui/index.mdx), [server UI](docs/server-ui/index.mdx), [Ore UI](docs/ore-ui/index.mdx) | [Rule data](rules/), [conflicts](docs/json-ui/conflicts.mdx) |
| Build an add-on | [Pack basics](docs/basics/index.mdx), [content](docs/content/index.mdx) | [Rendering](docs/rendering/index.mdx), [scripts](docs/scripting/index.mdx) |
| See techniques combined in one add-on | [Showcase](docs/showcase/index.mdx) | [Source and release steps](projects/README.md) |
| Diagnose a server issue | [Server coverage](docs/server/index.mdx) | Match BDS or the specific custom server and protocol version |
| Trace a claim | [Evidence legend](docs/index.mdx), [sources](sources/) | [Native notes](native-notes/README.md), [trial kits](trials/README.md), [packs](addons/README.md) |

For example, locate a pack without building the site.

```sh
node -e "for (const p of require('./static/ai/index.json').pages) if (p.ko.addons.includes('rider-link-kit')) console.log(p.ko.file, p.en.url)"
```

## Interpreting evidence

- Look up the technique by page, pack or rule in [knowledge.json](static/ai/knowledge.json). Read all of its claims. Follow each claim's experiments for its method and environment. Open questions have no experiments. Held or unsupported runs and related packs cannot validate a claim. The [record guide](knowledge/README.md) includes an offline query.
- For JSON UI, read the rule in `rules/*.json` and check the generated chapter table. `level` lists evidence types, `status` tracks editorial proposals and `verdict` can flag a conflict or unverified result. The generator labels other rows according to documented measurements and inference. A measurement can coexist with a conflict.
- Separate a client finding from server behavior, a local observation from remote multiplayer, and a simulator result from a game measurement. A pack manifest minimum is not proof of a successful run. Report the conditions that were actually tested.
- Follow MDX imports to `src/examples/`. In JSON fences, bare object members belong inside braces. Schema notation and incomplete excerpts are labeled as text. Check the full example pack before copying fragments.
- Respect attribution and redistribution flags in `sources/`. Keep detailed native traces in `native-notes/`. Link to public evidence where available.

## Editing this repository

Read [README](README.md) for the build and publishing workflow. Use Node.js 22+ and npm from the root. Check branch and changes before editing. Preserve existing edits, IDs, paths and anchors.

- Write Korean in `docs/` and English at the same relative path under `i18n/en/docusaurus-plugin-content-docs/current/`. Share code via `src/examples/`. Link new guides from both guide indexes and place them in `src/plugins/topic-sidebar.mjs`.
- Describe a tool in its own section or page only when it is major: official, or a step that the wiki's own workflows depend on. Give every other tool, library, template or sample one row in the [tool list](docs/tools/tool-list.mdx), in both languages, with its link and one line on what it does. Leave out version notes, install steps and praise. If a tool taught a fact about the game, put that fact on its topic page without a tool description. Ask the maintainer before promoting a tool.
- Keep sources neutral. Write "community report" or a confidence marker. Do not name the community, its language or its country, and do not link to a page that reveals it.
- Edit `rules/*.json` or the rule legends and run `npm run gen-rules`. Edit the source registry for source changes. Use `npm run prepare-site` to refresh all generated pages, index files and packaged downloads.
- Keep [catalog profiles](catalog/README.md) in sync with technique and pack IDs. Run `npm run gen-knowledge` and `node --test scripts/catalog.test.mjs` after changing filters, gallery media or pack manifests. Verify that the cited measurement refers to the intended example in articles covering multiple packs.
- Edit technique records in `knowledge/<field>.json`. Keep the observation and its unanswered questions separate. Run `npm run gen-knowledge` after changing a record, a cited passage, a rule or trial data. Run `npm run audit:research` after refreshing the indexes and verify with `npm run audit:research -- --check`.
- Run `npm run gen-ai` after changes to page metadata, paths or download boxes. Keep both generated files under `static/` in sync. Every packaged ID needs a literal `AddonDownload` in both languages and a backticked entry in both design indexes. Experimental `bp-main` and `rp-main` pairs require an explicit `build.json` opt-in.
- Use `npm ci --omit=dev` for document checks or `npm ci --include=dev` for a full site build when installing dependencies. Run `npm test` and `npm run check`. For site changes run `npm run build` followed by `node scripts/check-built-site.mjs` on the complete bilingual output. A single-locale preview cannot satisfy the full site check.
- The optional entity reference count test skips unless `MS_LEARN_DIR` points to a local `minecraft-creator` checkout with the reference examples. Review warnings separately from failed checks.

## Local wiki MCP

Install with `npm ci --omit=dev` or the full install above. Point the client at `node` with the absolute path to `scripts/wiki-mcp.mjs` as its only argument. The stdio server reads the published JSON once at startup. Restart after `npm run prepare-site`. No Minecraft instance or network connection is needed for lookups. Test the transport with `node --test scripts/wiki-mcp.test.mjs`.

- Start with `search_techniques` or `search_references` using `q`, `offset` and `limit`. `find_known_issues` accepts symptoms such as `보라`.
- Pass a claim or rule ID to `get_claim`, a technique ID to `find_conflicts` and a technique or pack ID to `find_compatible_versions`. Missing runs leave compatibility unknown.
- `get_reproduction_steps` accepts a pack, issue, technique or trial variant such as `R131-B`. Never report a pending test as passed.
