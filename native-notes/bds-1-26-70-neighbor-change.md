# Windows BDS 1.26.70.3 neighbor change component name

Read-only PE observation. SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`.

- `minecraft:neighbor_change` starts at file offset `0xBC034CF`.
- The pointer and length record (25 bytes of name text) is at PE VA `0x14B9990A0`. References include `0x144121BE2` and `0x144121C3A`.
- Code at `0x144124EC0` reads the record's 16 bytes and passes them to `0x140B26700`.

This trace ends at the component name handoff. For runtime callback conditions and counts, see the separate BDS experiment in commit `6912d47`.

Paired: `docs/content/blocks.mdx`, `docs/basics/release-26-70.mdx`, `docs/guides/server-custom-blocks-items.mdx`; fixture `addons/re12-probes/fixtures/stable-block-events/blocks/probe.json`.
