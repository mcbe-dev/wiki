# Windspire · Molang distance bands

Windows Bedrock release 1.26.71.1 x64, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Preferred virtual addresses in a read-only static inspection. See the [fixtures](../../trials/addon-runtime/windspire/README.md) and [camera log](../../trials/addon-runtime/results/windspire.json) for actual client results.

## Shared distance

- `141955ADF` sets up the callable with table `150389260`. `141955AFB` references `query.distance_from_camera` at `150948640`. The registration call is at `141955B4B`. Slot +0x10 points to `141997490`. Its instruction at `141997497` reads a float at RDX+0x100, then `1419974B4` writes the float to RDX+0x198.
- `1419560FD` selects the corresponding table `150389290`. `141956119` names `query.lod_index` at `15081A9C9`. It reaches the same registration helper at `141956169`. Slot +0x10 now points to `1419974D0`. RDX is copied into RSI at `1419974EB`. Every round starts by reading XMM8 from RSI+0x100 at `141997520`.

## Selection

- The entries start at [R8] and end at [R8+8]. `141997529` inspects an entry type byte at +8. A stored constant is available directly. One expression branch calls `1411F7D60` at `14199754E`. Both routes reach the threshold load into XMM0 at `14199755A`.
- `14199755E` compares XMM0 to XMM8 using UCOMISS. `141997562` takes JAE to the return sequence when the threshold is greater than or equal to the current distance. It exits **before** the index increment on equality. Otherwise `141997567` adds 1.0f to the accumulator XMM6. `141997579` advances the offset by 16 bytes, then the count check at `14199757D` controls the loop. `1419975A3` writes the accumulated number.
- For finite distances and thresholds this is a forward scan stopping at the first threshold at least as large as the distance. There is no sorting or remembered previous tier in the examined function. A zero-length argument span has a zero-result branch at `141997584`. That does not establish that calling the query with no arguments is accepted by the parser.
- The handlers read a common context field. Its camera interpretation was tested independently by moving the camera and player separately. These instructions alone do not establish the coordinate origin of every caller, a render cutoff or any particular performance gain.
