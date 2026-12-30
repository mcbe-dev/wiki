# Three ways to replay one entity motion

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Addresses below are static virtual addresses for this image.

This is a static read of the unmodified client, cross-checked against interaction, packet and screen data in [the Handbell run](../../trials/addon-runtime/results/handbell.json). Addresses are observations for this build. They are not public API bindings.

## A short command has defaults

- The [playanimation](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/playanimation?view=minecraft-bedrock-stable) registration at `0x14a7aa327` refers to `0x14a7ddbc0` beside the command name at `0x14a7aa370`. The factory installs a table at `0x1506af290`. It copies the literal `query.any_animation_finished` at `0x14a7ddd9b–0x14a7dddad`, `__runtime_controller` at `0x14a7dde08–0x14a7dde18` and zeroes a four-byte slot at offset `+0x180`.
- The table's `+0x10` slot points at `0x14a7aa780`, which also references the command's success translation. The instructions at `0x14a7aaa72–0x14a7aaabe` take the controller at `+0x160`, the stop expression at `+0x140` and `+0x180` as a float. They pass these to `0x14a7ddef0` with a word set to 1. That callee copies the float to `+0xa0` at `0x14a7de37e`.
- The received `AnimateEntity` packets resolve the interpretation of the fields. Every measured short command on the board used that same controller, stop expression, stop-condition version 1 and blend-out time 0. The entity and animation identifiers also stayed the same. Packet fields alone cannot show a visible reset, so we compare the three markers on the same entity in the same client images.

## Completion of a state

The registrations at `0x1419551fe–0x14195521a` and `0x1419552bb–0x1419552d7` associate `query.any_animation_finished` and `query.all_animations_finished` with tables `0x150389050` and `0x150389080`. Each has a callable at `+0x10`. The two valid-state paths iterate a range at `+0x70/+0x78` in 16-byte steps and call the same virtual slot `+0x30`.

| Query | Callable | Short circuit |
| --- | --- | --- |
| any | `0x141996de0` | `0x141996ed1–0x141996ed3` takes the alternate result on a nonzero byte |
| all | `0x141996f70` | `0x141997061–0x141997063` takes the alternate result on a zero byte |

The two paths exchange the default and alternate result objects at `0x1539e3a58` and `0x1539e38b0`. Both controller states in this test have just one non-looping animation, so switching **any** to **all** alone would not explain the different outcomes. The loader visits `on_entry` and `on_exit` separately at `0x142f86fe2` and `0x142f870d5`, passing different destination records to `0x142f8cfe0`. These lookups do not prove execution timing. The live comparison isolates the effect of when the synced counter is copied.

## Matched input, different timing policies

One [interaction](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_interact?view=minecraft-bedrock-stable) increments a client-synced [entity property](https://learn.microsoft.com/en-us/minecraft/creator/documents/introductiontoentityproperties?view=minecraft-bedrock-stable) modulo 256. The diagnostic BP also queues a short command on itself. The command drives the pink bell. Two [animation controllers](https://learn.microsoft.com/en-us/minecraft/creator/documents/animations/animationcontroller?view=minecraft-bedrock-stable) drive the cyan and green bells from that same updated value. They use the same position keys and return to rest before transitioning. None uses a cross-fade. Only the diagnostic script observes interaction and event counts. It never changes a property or plays an animation.

There were 31 requested clicks in 11 comparison batches, with 27 outgoing entity interaction transactions and corresponding event, input and settled samples. Packet numbers here come from a single local client capture. The board was actor 2, introduced by AddActor 7277. Its initial property was zero. Each subsequent observed property value from 1 to 27 appeared in order. The 27 incoming animation packets agreed with the command defaults above.

| Trial | Observation |
| --- | --- |
| `single` | The three bells rose about 160 px and returned to the same baseline. |
| `double` | At ticks 27644 and 27660 the board accepted two inputs. Between samples 04 and 05, the pink bell dropped from 159 to 18 px, cyan from 158.5 to 139.5 and green from 159 to 140. At sample 11 only green was raised, by 160 px. |
| `triple3` | Ticks 31316, 31326 and 31337. Both extra inputs arrived during the first 1.6 s action. The green bell showed two peaks and the cyan bell one. |
| `split3` | Two inputs 42 ticks apart produced two separate lifts on all three bells. |
| `extend` | At ticks 28724, 28738 and 28769, the last input occurred during the green bell's second cycle. It rose again in sample 15 while the others were at rest. |
| `rapid` | Eight queued clicks produced four outgoing transactions and four property steps at ticks 29091, 29098, 29105 and 29112. They produced one cyan and two green lifts. The data do not locate where the four other clicks were lost. |

The entry copy allows the counter to change during a cycle. On returning to idle, a mismatch schedules another cycle using the **latest** value. It holds no list of earlier inputs. The exit copy consumes the latest value on leaving the state, so a mid-cycle change is ignored. An input can still arrive after that copy. Values equal after a complete wrap cannot signal a change. Client update coalescing and off-screen simulation could also affect the result. Do not derive rewards or authoritative event counts from a visual controller.

The standalone Handbell BP and RP remove the command, the two comparison lanes and all scripts. The same one-shot position keys operate the gold bell and its stem shrinks with the rise. One tap produced a single rise, three taps produced two. After rejoining, AddActor 40627 contained property 4. The four pictures taken after the HUD was reported showed the resting bell. This leaves loading-screen motion unobserved. Two more interactions changed 4 to 5 and 6 and produced two rises. No incoming `AnimateEntity` was observed in either demo session.

Five runs with large screenshot gaps were retained as sparse and excluded from peak comparisons. All screenshots are raw regions. The [reader](../../trials/addon-runtime/handbell-read.py) requires at least four matching pixels in each retained row of a marker, then measures halfway between the first and last contiguous rows. The colored strip avoids the center crosshair and uses enough width to survive the hand animation. The sampled heights cannot establish frame rate, exact sub-frame timing, zero flicker or an absence of network jitter. These tests cover this Windows build, a local world, a stationary visible actor, empty-hand right clicks and these exact animation curves. Mobile and remote play were not tested.
