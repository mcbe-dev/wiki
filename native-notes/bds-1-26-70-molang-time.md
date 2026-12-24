# Windows BDS 1.26.70.3 MoLang time query

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`. In the read-only PE trace, `query.time_of_day` is at file offset `0xBB75DF3`. VA `0x1413B87C1` loads the name, and `0x1413B8804` calls registration routine `0x1413A7EB0`. Linked table `0x14B8880B0` points to callback `0x1413F57B0`; the callback makes an indirect context call at `0x1413F57D7`, converts the returned integer to floating point, and stores the computed result at `0x1413F580F`. The indirect target and the values returned for specific times were outside the trace.

Paired: `docs/content/entities.mdx`, `docs/rendering/models-and-geometry.mdx`; fixtures `addons/re12-probes/fixtures/server-clock-controls/`, `addons/re12-probes/fixtures/time-transition-controls/`; result `addons/re12-probes/results/bds-server-clock-controls-1-26-70-3.json`.
