# Crossgear · speed display and movement changes

Windows release 1.26.71.1, x86-64. SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Preferred virtual addresses from the local PE sections, exception directory and read-only Capstone inspection. See the [fixture](../../trials/addon-runtime/crossgear/README.md) and [measurements](../../trials/addon-runtime/results/crossgear.json).

## A three-component magnitude

- `14194A585` loads table `150386B30` alongside the name `query.ground_speed` at `15092B100`, referenced at `14194A598`. Registration call `14194A5EF` targets `141948570`. Table slot +0x10 points to `14198D170`.
- The other registration at `14194A63F`, `14194A651` and `14194A6A1` uses table `150386B60`, string `query.vertical_speed` at `15092B02A` and the same registration helper. Its +0x10 callback starts at `14198D250`.
- In the entity path both functions use the object at context +0x38, then take the registry and identifier at +0x10 and +0x18. Both pass selector `F96968B0` to `140CB6BF0`, at `14198D192` and `14198D26E`. Each resolves an entry using the same page and slot masks. The slot index multiplied by three and then by four addresses a 12-byte vector.
- `14198D1CD` loads 20.0f at `15029DB04`. `14198D1D5` through `14198D1E9` take offsets +8, +4 and +0 and multiply all three by the scale. Three squares, two additions and the square root at `14198D205` produce a magnitude. The result is stored at `14198D225`. The vertical handler takes only offset +4 at `14198D2A9`, multiplies by the same 20.0f and stores the signed result at `14198D2D3`.
- For finite values from the same vector, subtract the square of the vertical result from the square of the magnitude. Clamp small negatives to zero before the square root. The inputs may be sampled at a different time from server velocity or position changes. The calculation does not recover direction.

## Movement writes

- The component list at `147C4A560` includes `minecraft:input_ground_controlled` at `147C4B860` and `minecraft:movement` at `147C4C8C8`. See [Rover steering](rover-steer.md).
- `14FEF2FE0` references the name `setCurrentValue` at `14FEF3088` on an error path. On its successful lookup branch the call at `14FEF3043` resolves an attribute using +0x70 from the component object. The previous float at +0x7C is read at `14FEF304C`. The caller forwards the new input to `14A599320` at `14FEF305A`.
- In that callee the lookup at `14A599458` is followed by two pointer checks. `14A59947B` reads the input float and `14A59947F` writes it at +0x7C. The next dispatch uses a function pointer from table offset +0x48. After returning, the successful branch reaches `14FEF2DB0` with the previous and requested values. Its comparison at `14FEF2DEF` skips the subsequent work on ordered equality.
- This is a shared attribute path. The write alone establishes neither a controller's choice of speed nor a conversion from movement parameters to blocks per second. Those require in-world movement measurements.
