Rule IDs exist only for JSON UI rules. For other topics such as add-on content, the Script API, rendering, servers, and tools, go from the [section map](../index.mdx#section-map) to that section's first page, read its page map and summaries, and judge confidence by the [verification level marks](../index.mdx#verification-level-marks) at the end of each item on the page.

## Evidence levels

Read the **verdict** before the rule. **Observed** means a game observation is recorded for the listed conditions. **Partly inferred** combines an observation with an inference. **No recorded test** means the rule has no applicable game test on record. **Conflict** takes priority when reports disagree. Check the build and reproduce the behavior before relying on it.

**Evidence** describes how the information was obtained. See the [evidence legend](../index.mdx#verification-level-marks). Adoption and proposal labels track editorial status independently.

## Shown sources

When the record cites both a client finding (NB-101 or later) and a wiki measurement, the table shortens the source list. Conflicts retain all sources. The complete lists are in `rules/*.json`. A shorter list does not resolve conflicting observations.

## Evidence environment

The "Evidence environment" cell of the chapter tables is the platform and version written in the rule's measurement or binary evidence. Only what the rule text and sources state is carried over; where a source abbreviation fixes the environment (`TP` and `DF` are Windows 1.26.52, `NB` without a number is Android 1.26.52.3, `EML`, `E2048`, `HXC` and `IUC` are mobile 1.26.63), that environment is used. A rule with measurement or binary evidence but no stated environment shows `unknown`, and a rule without such evidence shows `-`. Versions are written in the form starting with `1.`, such as `1.26.65.1`. The game's `26.65` is the same as `1.26.65` ([Version scheme](../basics/versions.mdx)).

## ID prefixes

| Prefix | Meaning | Defined in |
| --- | --- | --- |
| `FILE`, `MOD`, `LAY`, `BND`, `EXP`, `COL`, `INP`, `TXT`, `ANI`, `HOST`, `PAT`, `ALT`, `DBG` | JSON UI rules. Each chapter has one prefix | The chapter tables below |
| `C` | Items where sources disagree and that are not settled yet | [Conflict table](../json-ui/conflicts.mdx) |
| `NB` | Findings of the native client binary analysis | [Findings index](../internals/findings-index.mdx) |

Source abbreviations (`VN`, `BC`, `BW`, etc.) are in [Source abbreviations](./source-abbreviations.mdx).
