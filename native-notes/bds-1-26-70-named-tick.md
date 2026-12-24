# Windows BDS 1.26.70.3 named tick registration

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`.

| Name | File offset | Name load VA | Registration call VA | Table VA → wrapper VA |
| --- | --- | --- | --- | --- |
| `scheduleNamedTick` | `0xBBDC7F3` | `0x1463A895E` | `0x1463A8C81` | `0x14BA257C0` → `0x1464330B0` |
| `getScheduledNamedTickCount` | `0xBB813D2` | `0x1463AA21B` | `0x1463AA39E` | `0x14BA258D0` → `0x146436C30` |
| `removeScheduledNamedTicks` | `0xBB9E0C0` | `0x1463A9C8D` | `0x1463A9E19` | `0x14BA25880` → `0x1464360C0` |

All three registration calls lead to `0x1436A0410`. The static trace stops at registration. The manifest version and runtime scheduling, count, and cancellation observations are recorded in commit `6912d47`.

Paired: `docs/content/blocks.mdx`, `docs/scripting/world-and-dimensions.mdx`, `docs/basics/release-26-70.mdx`; fixture `addons/re12-probes/fixtures/stable-block-events/manifest.json`.
