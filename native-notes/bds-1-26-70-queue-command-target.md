# Windows BDS 1.26.70.3 queue command target registration

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`. In the read-only PE trace, `queue_command` (file `0xB9B8CA0`) is loaded at VA `0x142A8CE8D` and registered at `0x142A8CE9A` with factory `0x142AB6730`. The factory schema function `0x1446B3C20` loads `target` (file `0xBB8D84C`) at `0x1446B5E22`. The same function assembles `other` (file `0xBBB380B`) from `0x1446B6367` and passes it with enum value 1 at `0x1446B638F` to helper `0x1424D2100`. The trace covers schema registration. The separate runtime observation of attacker selection and the 37-point increment is recorded in `1ebd378`.

Paired: `docs/content/entities.mdx`; fixtures `addons/re12-probes/fixtures/bds-three-controls/`, `addons/re12-probes/fixtures/equipment-and-timer-controls/`, `addons/re12-probes/fixtures/event-controls/`.
