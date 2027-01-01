# Glasswork · potion color and attachable script order

Windows Bedrock release 1.26.71.1 x64. SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Preferred VAs from a read-only PE inspection. See the [game fixtures](../../trials/addon-runtime/glasswork/README.md) for controlled runs.

## Why the automatic tint test needed a control

- The string setup at `14356992D–143569945` associates `153A1ADC0` with `minecraft:potion` at `150899FBA`. During item initialization the lookup at `14340A764` reads that entry. The neighboring loads at `14340A777–14340A792` inspect its string representation. The path through the constructor call at `14340A8C4` installs vtable `1504ADB80` at `14340A8CA–14340A8D8`.
- The [held-stack path](solwing.md#rgb-read) reaches `14327D200` from `142FEE5A0`. The component branch calls `143967DD0`. Follow the other branch at `14327D2CC`. It reads +8 on the stack, follows that pointer to an item and checks both pointers. At `14327D2EC` it prepares the stack's +0x10 value as R8, takes the vtable slot at +0x240 and calls through the dispatch thunk at `14327D303`.
- The potion table's slot `1504ADDC0` contains `140C767F0`. This leaf copies the 16 bytes at `150122D00` to RDX and returns that output pointer. Each lane is `3F800000` (1.0f). Neither the stack data nor an effect identifier participates in this return value. This is consistent with six white bottle bodies in the RP control while the hotbar icons remained colored. It does not tell us how those inventory icons obtain their colors or establish that every potion render uses that call.

## Where the handoff was tested

- In the [attachable context](solwing.md#the-attachable-variable), `142FE8F31` tests a byte at RBP+0x1B0. When set, the sequence at `142FE8F3E` names `parent_setup` (`150880465`) and calls `142FEF220` at `142FE8F74` with RSI as RCX, the hashed key as RDX, [RBP+0x100] as R8 and RBP+0x80 as R9.
- Next `142FE8FC9` names `pre_animation` (`1508A1CA5`). `142FE76A0` looks it up and returns a boolean, tested at `142FE9059`. On the present branch `142FE9097` calls the same `142FEF220`, again with RSI and RBP+0x80, this time using R15+0x88 as R8. The helper resolves entries by hash and compares the full key at `142FEF2D7`. One evaluation branch calls `1411F7D60` at `142FEF318`.
- This establishes one execution order and two different context arguments. The survival trial supplies the evidence that a temporary written in the first script reached the second. It does not guarantee the lifetime of a Molang temporary, execution order on every frame or delivery to another client. Treat the fixed-name and per-value controller comparisons as game observations. The animation cache implementation was not traced here.
