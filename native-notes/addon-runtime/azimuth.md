# Azimuth · Camera spline replay and key validation

Minecraft for Windows retail x64 1.26.71.1. Image SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`, preferred image base `140000000`. Addresses below are static virtual addresses in hexadecimal. We used PE exception ranges, string references, pointer tables and x64 disassembly. [Trial guide](../../trials/addon-runtime/README.md#azimuth) · [Measurements](../../trials/addon-runtime/results/azimuth.json).

## Input and time checks

The `playAnimation` string at `1508A1E1C` is copied at `14CF4AE5F`. The registration loads the table at `150740B60` at `14CF4B102`. Its second entry points to `14CFDC690`. The same script registration family refers to `progressKeyFrames`, `rotationKeyFrames` and `totalTimeSeconds` near `14CF5D407`, `14CF5D810` and `14CF5E469`.

- In `14CFDC690`, the rotation array has stride 0x14 with time at +0xC. For a nonempty array, `14CFDD1A4–1AF` compares the first time with zero. A positive value takes the diagnostic path, referencing `150B6B4D4`. The progress equivalent compares at `14CFDD94E`. We tested a positive start at 0.1 seconds. We did not measure negative starts.
- `14CFDD337` loads a single-precision 0.05 (0x3D4CCCCD) from `1502A14F0`. `14CFDD348–35C` adds that value to the previous rotation key time and branches on strictly above. The progress walk at `14CFDDC3F–C53` uses a 0xC stride and the same strict comparison. The two interval diagnostics reference `150B55A5A` and `150B55A23` respectively. Starting at zero, 0.049 and 0.05 failed, 0.051 passed for both lists. Later times are subject to float rounding.

## Received values and rendered direction

The instruction description starting at `149EE36DB` names the rotation option and associates value, time and easing. `149EE37FB` describes the progress option. `149EE3B97–3C29` names curve, progress keys, rotation option and spline identifier. In the trial's 131-byte incoming CameraInstruction bodies the two yaw floats are at decimal offsets 85 and 108. Duration is at 7. At 80 the rotation count is two. Both keys use linear easing. These offsets apply only to this three-point two-key encoding. The five-key control and successful timing probes have different lengths.

`148C1345F` names CameraSplineSystem alongside the table at `1507D24D0`. The entry at +0x28 points to `14F208E80`, which takes the address of `14F1E1560` at `14F208FB1`. In the latter, `14F1E1ABC–1B31` selects two 0x14-byte records, reads an easing selector at +0x10 and times at +0xC, and computes a weight. `14F1E1B38–1B72` mixes three floats and stores them at +0x20 through +0x28. Identical endpoints yield a constant orientation on this path. The comparison of horizontal yaw conventions comes from the coloured walls in the game.

In switch run 1, both second-shot keys reached the client with 90 degrees, while blue was still visible 86 script ticks into that request. The action bar reports what the script requested. It is not a renderer readback. Neither a script exception nor missing angle data in the captured instruction explains that frame. We did not identify the exact client state retaining the earlier view. The sample's 120-tick delay is an empirical margin for a five-second shot.
