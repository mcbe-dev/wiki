# Solwing · held-item tint and enchantment state

Windows 1.26.71.1 release, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`.
Read-only x64 PE disassembly. Addresses below are preferred virtual addresses. The cross-references and control flow are static evidence. See [the trial](../../trials/addon-runtime/solwing/README.md) for the actual client observations.

## The attachable variable

- `142FE7F10` stores the second argument in RBX at `142FE7F4A`. The surrounding evaluation sets up `context.item_slot` at `142FE8096`, `context.is_first_person` at `142FE8176` and `context.owning_entity` at `142FE8265`. See [the hand binding trace](windrose.md).
- At `142FE87FE` and `142FE8D6D` two paths load the stack's tag pointer from +0x10. Both prepare the four-byte key `ench` at `150406398` then call `143C9F310`. With a tag present, the virtual call at vtable +0x28 returns a type byte. The comparisons at `142FE8846` and `142FE8DB5` select 1.0 for type 9, the list type, by loading `1500F3070` at `142FE896F` or `142FE9043`. The missing and other-type paths set XMM6 to zero.
- `142FE8851` and `142FE8DC0` select `variable.is_enchanted` at `15091F1DE` with string tag `28B618BCF0BF6BC4`. Both pass the name and tag to `14195F6B0`, look up storage via `141960660`, then pass XMM6 as XMM1 to `141960430` when storage is present. The writes are at `142FE8881` and `142FE8DF0`. The two paths precede scripts such as `initialize` and `pre_animation` respectively.
- These local branches check tag type. They do not identify an enchantment, compare its level or look up the BP glint flag. An empty list still represented as a list needs its own fixture. Removing the last enchantment through the stable API folded the wings in this trial. This does not establish how the game serializes an empty list.

## RGB read

- Two calls in `145F779C0` lead to the context path above at `145F825E5` and to `142FEE460` at `145F85914`. The latter copies its second argument to RDI at `142FEE4B0`, reads tag data at +0x10, checks `ench` type 9 at `142FEE579` and passes the stack to `14327D200` at `142FEE5A0`. The color output buffer (R12) and enchant flag (R13B) are supplied to `14363D950` at `142FEE5D9`.
- In the component-present path of `14327D200`, `14327D2B7` takes the +0x10 field as R8 for `143967DD0`. Another item-specific path goes through a virtual call. In the examined component path, `143967DF6` loads `customColor` at `15086F4AC`. A missing compound or key returns the component's four floats at +0x14. The key lookups at `143967E13` and `143967E33` lead to the packed dword at `143967E3D`.
- `143967E4D–143967E78` gather bits 16–23, 8–15, 0–7 into RGB and divide by `(255,255,255,1)` at `1502B0280`. The fourth lane starts at 1.0. If all three round trips truncate to 255, `143967EC0` writes 0.5 to that lane. White dye was not tested here.
- This evidence covers how the RGB values and the enchant flag enter rendering. The PNG mask measurements are empirical. The reads above neither specify a pixel shader formula nor prove the same result on every material, device or graphics setting.
