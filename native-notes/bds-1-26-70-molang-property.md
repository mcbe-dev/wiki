# Windows BDS 1.26.70.3 MoLang property registration and diagnostic

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`. In the read-only PE trace, `query.property` is at file offset `0xBB6E7D3`; VA `0x1413B948A` loads the name with length 14, and VA `0x1413B94DA` calls registration routine `0x1413A7EB0`. VA `0x1413F70C5` loads the missing-property diagnostic at file offset `0xBDF7FDE`, which mentions `query.has_property`, and the diagnostic call is at `0x1413F70D9`. The registration-to-handler link and return values were outside this trace. The runtime return values and diagnostic are recorded in `38a5570`.

Paired: `docs/content/entities.mdx`, `docs/content/loot-and-trading.mdx`; result `addons/re12-probes/results/bds-molang-query-controls-1-26-70-3.json`.
