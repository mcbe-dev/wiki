# First Ink · Keyboard navigation and text capture

Windows x64 release 1.26.71.1 at preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. All addresses below are static virtual addresses for this binary.

## Distinct properties

The [chat edit box](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/chat_screen.json#L360) sets both `always_listening` and `default_focus_precedence`. The [form input](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/server_form.json#L586) instead uses a settings row with a nested edit box. A default value in the [script options](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/modalformdatatextfieldoptions?view=minecraft-bedrock-stable) supplies text. The installed 2.4.0 options declared only `defaultValue` and `tooltip`.

| Configuration | Parser site | Stored state |
| --- | --- | --- |
| `can_be_deselected` | `0x145e75a57` | `0x145e75ac9` writes a byte at +0xec with default 1 |
| `always_listening` | `0x145e75ad0` | `0x145e75b40` clears the absent value, `0x145e75b42` writes a byte at +0xef |
| `default_focus_precedence` | `0x145e8c88f` | `0x145e8c8f0` writes a 32-bit value at +0x18 in the focus component, with default 0 |
| `focus_enabled` | `0x145e8c8f3` | A separate lookup in that focus component |

## Two paths to editing

1. In `0x14644c420`, the check at `0x14644c68e` and `0x14644c6a3` distinguishes a one-byte line feed from ordinary text. The byte at `r14b` records that case. It is unsafe to infer Enter behavior from typing letters.
2. The lookup via the object at +0x210 reads a weak reference at +0x28 at `0x14644c7c0`. A component lookup using the mask at `0x153aa7c58` follows at `0x14644c80e`. With a component present and the line-feed flag clear, the client calls `0x146456fa0` at `0x14644c8be`. This path does not consult +0xef.
3. The missing-component path reaches `0x14644c908` and scans the range at +0xe8 to +0xf0. At `0x14644ca07–0x14644ca0f`, both bits of mask `0x0c` at control +0x18 have to be set. At `0x14644ca15` it loads component +0xef, combines its complement with the line-feed flag and branches to `0x1464517ec`. For an ordinary character and a set byte it calls the same routine at `0x1464517f6`. That routine references `accessibility.textbox.editing` at `0x1464571ff`.
4. Both paths meet at `0x14644ca85`. A valid component proceeds to the call at `0x14644cacc` and the input queue check at `0x14644cad8`. The [separate form handler](twin-signals.md) for `custom_input` selects a content row and writes its `value`. The returned packet therefore matters in addition to the visible border.

These offsets explain how an existing input target and a listener can both accept a typed character. They do not establish which phase registers every kind of UI factory child, nor which of the two mask bits corresponds to each public property. The controlled trials vary placement and bindings independently.

## Controlled comparisons

The [capture rows](../../trials/addon-runtime/results/first-ink.json) pair each `ModalFormRequest` with the next corresponding `ModalFormResponse`. Requests were checked against the original content, and the response values were parsed from the length-prefixed JSON in the captured body. Diagnostic worlds also recorded script results. The shipped build disables that diagnostic channel. Only synthetic samples were used. Text trials sent character input through the Windows game relay. They did not insert a response into the form or set a label. Mouse movement and the eventual button click were separate actions. “Without a click” means before typing. It does not refer to the later submit action.

| Pilot IDs | Layout | Outcome |
| --- | --- | --- |
| 1–8 | Input created by a title-driven factory before the stock panel | Initial text was lost without a click, including the listener, priority 1 and combined variants. A positive control clicked the same field and returned `["Ink"]`. |
| 9–13 | Stock field and a keyboard fallback | An untouched stock input returned `["Ink"]` and moving outside first returned `[""]`. Up after moving away selected the custom field and returned `["Blue"]`. |
| 14–18 | Static listener before the stock panel with only the parent hidden | It returned `["Blue"]` after an outside move. Even a different stock form accepted `["Ink"]` after such a move. |
| 19–22 | Same static placement without `always_listening` | It took `Ink` without movement and `Red` while hovering. After an outside move it returned an empty string. |
| 23–30 | Static listener gated on the edit box as well as the parent | Both the plain and additional focus-binding trials preserved typing on the target. The other form returned an empty string after moving outside. It also lost initial keyboard entry while the mouse remained still. |
| 31–34 | Same gated listener inserted *after* `generated_form` | Target returned `Blue` outside and `Ink` with no prior movement. Other form returned the original pair of outcomes, `Ink` with no movement and an empty string with outside movement. |

The parent-only pilot and the edit-level guard also differ in the label binding condition. The data support the measured combinations. They do not isolate a single sufficient guard. In particular, a listener attached to a newly created child did not behave identically to one in an initial stack. The number of visible fields alone cannot distinguish the two cases.
