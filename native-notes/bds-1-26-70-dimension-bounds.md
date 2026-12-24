# Windows BDS 1.26.70.3 dimension bounds component

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`. Read-only PE evidence from `llvm-strings -t x`, `llvm-objdump -d`, and table inspection. The name `minecraft:dimension_bounds` is at file offset `0xBBA4A7A`. VA `0x14784E1BE` references it with length 26, and VA `0x14784E1F5` passes it to `0x1479475D0`. VA `0x14784E226` references type table `0x14BA91150`, and VA `0x14784E22D` attaches that table to the component object.

This trace identifies the component name handoff. Individual field registration for `min` and `max` remains unverified. Runtime height and block access observations are recorded separately in `de5121f`.

Paired: `docs/content/biomes-and-dimensions.mdx`, `docs/content/biomes-reports-dimensions.mdx`, `docs/basics/version-history.mdx`; fixtures `addons/re12-probes/fixtures/client-height-controls/`, `addons/re12-probes/fixtures/loader-boundary-controls/`, `addons/re12-probes/fixtures/overworld-height-smoke/`.
