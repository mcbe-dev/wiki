# Spur · Wire arms and power

Minecraft for Windows 1.26.71.1 release x64. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. Static VAs at preferred base `0x140000000`. Read-only PE exception ranges, relative references, jump targets and disassembly. [Reproduction](../../trials/addon-runtime/spur/README.md) · [Samples](../../trials/addon-runtime/results/spur.json).

## Identify the fields

- In the definition reader at `144CC83B0`, `144CC87BD`, `144CC8A88` and `144CC8D3E` address the names `strongly_powered_face`, `connected_faces` and `transform_relative`. The names alone cannot establish runtime behavior.
- The binding at `14D66E300` references `BlockRedstoneProducerComponent`, `power`, `getStronglyPoweredFace` and `getConnectedFaces` at `14D66E385`, `14D66E890`, `14D66EBF7` and `14D66F0CC`. The three access paths containing the same component identifier call `144C9BC30` at `14D701740`, `14D702217` and `14D7035DF`. The signed byte at +0 is read at `14D70174F`, the byte at +1 at `14D702226`, and the bit set at +2 is counted and enumerated at `14D703607` and `14D703A75–14D703A8E`. The lab varied strength, strong face and connected faces separately.
- `144CC9537` obtains that record. The construction path passes +1 to `144CC9670`, passes +0 to a virtual operation, then masks +2 by `0x3F` and writes the result to +0x70 at `144CC959D–144CC95A4`. The path at `144CC9971–144CC99C4` also looks up the component and reads its level. These paths alone do not specify when a previously placed lamp will change.

## Identify the wire side test

`1448177C3–1448177DB` initializes the name at `153A514C8` from `minecraft:redstone_wire`. `14825D4A8–14825D575` copies its string data from the adjacent +8 region into the constructor argument. `14825D5D4–14825D5E1` passes 0x37 and calls `1495B3540`. That constructor references table `15066F3C0` at `1495B3583`. Entry +0x280 points to `1495B4E10`. Calls at `1495B4EA6`, `1495B4EB7`, `1495B4EC7` and `1495B4ED7` use four horizontal indices with `1495B5950`.

In that helper, `1495B5B6D` queries the neighbor's producer. The branch at `1495B5B86–1495B5BAB` selects a byte from `0x05020403`, builds the corresponding bit and tests +2. A nonzero bit skips a fallback virtual test. This check uses the face mask. Strength is a separate byte. This branch is consistent with the arm on the zero-strength east producer and the straight line at a west-only producer placed west of it. Other neighbors can reach the fallback. This trace does not imply that every visible arm must have a producer.

## Scope of the comparison

The two raw channels at tick 1 were not an atomic snapshot. On the 0 → 7 west step, one run already read 6 two blocks away while the nearer wire state still read 0. In the earlier run both read 0. Both samples settled to 7 and 6 at ticks 10 and 60. Direction changed on the same identifier in both the explicit mask and transformed cases. A static trace does not establish the client frame of a texture change or resolve a tracker issue for other builds.
