# Giltwing · the chest flag and a storage session

Windows 1.26.71.1 release x64. Preferred image base `140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. Addresses and offsets are hexadecimal. Read-only PE mapping, string and instruction references, x64 disassembly and table entries. [Reproduction](../../trials/addon-runtime/giltwing/README.md) · [Observations](../../trials/addon-runtime/results/giltwing.json)

## What the chest query reads

1. The registration at `14195258B` loads `query.is_chested` from `15091E058`. The preceding `14195256F` points at the table `150388030`. Its +10 entry is `141993F10`. This evaluator checks the actor pointer at context +38, adds 8 to the actor address, puts **24** in EDX at `141993F21` and calls `143152650`.
2. That function uses selector `C67426F3` at `143152669` and `143152695`. On the matching path `14315272E–143152740` select a word using the index shifted by six, test a bit using `bt` and return the bit with `setb al`. An absent actor also takes the false path in the evaluator.
3. The field-loading path `141BF9242` points at `Chested` (`15091E080`, length 7). A lookup at `141BF925C` feeds the byte test at `141BF9266`. Missing values take the zero branch at `141BF9270`. The same **24** goes to the companion writer `143152750` at `141BF927B`. The [Caddy inventory path](caddy.md) instead passes **36** at `144323B22` when copying the private flag. Both numbers here are hexadecimal.
4. A scan for null-terminated ASCII `query.` names containing `chest`, `open`, `close` or `container` returned only `query.is_chested`. This is a name scan of one image. It cannot exclude other ways of obtaining a signal. The [documented meaning](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_is_chested?view=minecraft-bedrock-stable) and the two independent lamps agree. The pink lamp stayed on after closing a marked chest and was off while the unmarked chest was open.

## Open and close callbacks

The same two registration paths found in [Roost](roost.md) were checked against an unmounted container.

| Registration | Event constructor | Source |
| --- | --- | --- |
| `14D2E112B` loads the first part of `entityContainerOpened` at `150924BE6`. `14D2E1135` completes the suffix. | `14D2E1175` points at `14CEC3150`. `14CEC31C9` reads the class name at `150831F19`. | `14CEC36AF` reads `openSource` at `15090E82C`. |
| `14D2E129B` loads the first part of `entityContainerClosed` at `150921DEC`. `14D2E12A5` completes the suffix. | `14D2E12E5` points at `14CEC40B0`. `14CEC4129` reads the class name at `150831EDA`. | `14CEC460F` reads `closeSource` at `15090E912`. |

The event target and the access source serve different purposes. The target identifies which chest owns the animation. The player in the optional source identifies the viewer. The private test produced a before-interaction callback with no open callback. A cancelled public interaction also produced no open callback. One received open packet for each of the six successful lab sessions agreed with the six opens from the script. Duplicate closes in a local packet capture did not mean two script closes. All six observed close sources were players, including the forced distance exit. No claim about a missing source or several simultaneous users follows from this run.

## Client property and hinge

- The definition reader at `1442B0947` references `client_sync` at `1509360BD`. The boolean check and value getter at `1442B09E3` and `1442B09F6` lead to distinct list paths at `1442B0960` and `1442B0A04`. The cyan lab lamp reads the synchronized property.
- The `query.property` registration at `141959594` references `15080B486`. Table `150389CB0` +10 points to `14199FAA0`. It expects a single 16-byte argument record (0x10), checks the actor pointer at `14199FACD`, resolves the name on the path through `14199FB48`, and uses selector `86E1F2B7` at `14199FC3D` and `14199FC65`. The selected entry is addressed with a stride of A0 at `14199FCF7–14199FCFB`. The handler loads the property key in RDX, adds 28 to the entry pointer and calls `1442AB1E0` at `14199FD17`. This path is separate from the chest bit test.
- `query.delta_time` at `14195567B` uses table `150389170` +10 and callback `1419972A0`. The load at `1419972A7` reads a float at context +118. The pack limits each animation sample to 0.05 seconds. Nominal opening and closing durations in the formula are not measured screen latency.
- Immediate server reads showed the old property in both callbacks. Reads scheduled one tick later showed the new value. During a rapid reopen, a close at tick 27273 was followed by an open at 27280. The scheduled read 12 ticks after that close therefore returned true. The read-only diagnostic sampler never writes an old target back. A captured frame after the X button lost the window before losing the cyan lamp. The screen, script read and rendered frame have distinct sampling points.

Results apply to the local Windows client and integrated server. Remote players, packet timing on BDS, unload during an active session and abrupt termination were not measured.
