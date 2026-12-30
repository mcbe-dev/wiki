# Twin Signals · Fixed modal row positions and the response array

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. The addresses below are static virtual addresses for this build.

## Follow one row through the client

The [stock row factory](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/server_form.json#L276) maps the input and slider row kinds to `server_form.custom_input` and `server_form.custom_slider`. Keep the stock templates so that their control names, text, enabled state and edit handlers remain intact. The collection name is `custom_form` (FNV-1a 32-bit `0xc42c0771`). At `0x1469b0090`, the client registers key and collection pairs. For the call sites below, follow the callback object at +0x10.

| Key | Registration | Callback |
| --- | --- | --- |
| `#custom_form_length` | `0x2cf51a79` at `0x1469b00d1`, call `0x1469b00f0` | Table `0x15057ff18` points to `0x1469f0c90` |
| `#custom_input_text` | `0x707c8c1c` at `0x1469b0967`, collection at `0x1469b0971`, call `0x1469b099f` | Table `0x150580188` points to `0x1469f48e0` |
| `#custom_slider_value` | `0xc2d0f821` at `0x1469b02e4`, collection at `0x1469b02ee`, call `0x1469b031c` | Table `0x15057ffa8` points to `0x1469f13f0` |
| `#custom_slider_text` | `0x903f1cc7` at `0x1469b039a`, collection at `0x1469b03a4`, call `0x1469b03d2` | Table `0x15057fff0` points to `0x1469f1be0` |

The input callback reads the row number from `[r8]` at `0x1469f48fb`, resolves `contentItems` at `0x1469f4909`, indexes the array at `0x1469f491a` and reads `value` at `0x1469f491f`. The slider callback reads `[rdx]` at `0x1469f1403`, resolves the same array at `0x1469f1410` and indexes it at `0x1469f1421`. Between `0x1469f1429` and `0x1469f1485` it calculates `(value - min) / (max - min)`. The thumb fraction and the submitted number therefore have different scales. The corresponding `custom_slider` key `0xf9f60132` appears at `0x1469b0340` and `0x1469b0369`. Table `0x15057ffc0` targets `0x1469f14a0`, whose arguments include the row index and scalar. Reads of `min`, `max` and `step` precede access to the same indexed `value` at `0x1469f1606`.

The edit handler is registered separately from the value getter. `custom_input` hashes to `0x195a6a01` at `0x1469aff63`. Table `0x15057ff00` points to `0x1469f0ae0`. Its text key is `#item_name` at `0x1469f0b21`. The handler takes a 32-bit index from the event at `0x1469f0b5b`, selects `contentItems` and indexes it at `0x1469f0b74`. A reference to `value` at `0x1469f0b7d` precedes assignment at `0x1469f0b93`. A matching row index therefore matters to both directions of the control.

## Why irrelevant rows can change the length

Both getter calls to `0x1400027e0` jump to `0x140002730`. The indexed accessor compares the element count against the row number at `0x1400027a3`. For an absent row it increments the requested number, then calls `0x140002530` at `0x1400027ad`. The growth code initializes missing elements through `0x1400026b0–0x1400026de`. This path can extend the array to include the accessed row even during a read. It explains why a layout can look fine but return extra positions. The test isolates ordinary text and slider templates in turn. It does not trace which of the template's bindings runs first.

## Submit order

`button.submit_custom_form` hashes to `0x94ab6e60`. The registration at `0x1465e50be` uses table `0x15055ce28`, which points to `0x146646de0`. This callback calls `0x1469b1ac0` at `0x146646e1c` before passing the result onward at `0x146646e3b`. The builder reads `contentItems` at `0x1469b1af5`. It initializes a counter to zero at `0x1469b1b1f`, obtains each item's `value` at `0x1469b1b4f`, writes the corresponding array position at `0x1469b1b5e` and `0x1469b1b6a`, then increments the counter at `0x1469b1b70`. This traversal follows the content array. The trial compares JSON UI positions, actual editable values, packet slots and Script API return types independently.

## Measurements and limits

- The [first comparison](../../trials/addon-runtime/results/twin-signals.json) constructed two columns with a title-driven factory. Under the inherited [slider](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L927) and [text box](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L1404) binding conditions, the controls could be blank even when the incoming request contained defaults. One untouched submission still carried the expected values. The revised layout forces the two labels, text content, placeholder and slider value to bind with `always`. The two columns use separate `custom_form` stacks with explicit row indices. They retained their values before any edits.
- With four fixed controls created directly and hidden on unrelated titles, a stock one-input form looked ordinary and the visible field worked. Yet the outgoing answer contained seven positions. Leaving only the two hidden input templates produced six positions. Leaving only the two hidden slider templates produced seven. The highest configured indices in those variants were 5 and 6. A factory that created no fixed children for the other title yielded one position. These measurements agree with the indexed accessor. The client stayed open and the inspected log had no assertion for this case.
- The decoded response exposed an empty object for the optional data in this capture tool. For each outgoing `ModalFormResponse` the record instead reads the request number, presence flag and length-delimited JSON from its captured body. It records the optional cancellation reason separately. The script logged element types before serializing its values. Empty structural positions were JSON `null` in the packet but JavaScript `undefined` in `formValues`. JSON serialization of the script array alone loses this distinction.
- This is an isolated Windows Classic UI test. The control tree, single-user local responses and static code do not establish touch, controller, localization, other servers or alternate pack order. The title and submit text select the layout by convention. They cannot authenticate the sender or guarantee a particular schema.
