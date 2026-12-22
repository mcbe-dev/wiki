# Meridian Vault field notes

Windows Bedrock 1.26.71.1, 2026-12-22. Source revision e2398aaf42f9a880cfb7b23c058210170e8f8376 in mcbe-dev/modeling. The six original entity packs require separate access. The wiki starters have different identifiers.

## Reproduction

Use a disposable single-player world with cheats. The observer changes the player's mode, health and location and removes the actor it spawned. Install observer.js as a script module with @minecraft/server 2.0.0 alongside the six BP/RP pairs. Match active UUIDs before collecting data. Set Normal difficulty, disable natural regeneration and mob spawning, and place a flat floor at Y 69. Keep the area above clear. Use an unarmored player.

Run /scriptevent bwiki:mv followed by one mode. Use report for the last seven summaries and clear to end a run. Combat stops automatically. The observer measures the first nonzero cast property, the return to zero and player hurt events. It does not read client controller state. Keep other damage sources out of the world.

- echo and pulse put the player 4 and 2.5 blocks from the spawn point. For the backstop use /fill -2 70 0 6 72 0 gray_concrete. The dodge mode adds a lateral teleport at +21 ticks. Control keeps the player creative for 65 ticks.
- kart mounts the player. Drive forward, add left, release, wait for coasting and clear. Repeat on a new kart with forward and six relative mouse turns of −160 counts each. Horizontal travel includes coasting. Moving ticks require a step above 0.001 blocks. Yaw is the sum of wrapped server rotation deltas.
- bell, winch and fox teleport the actor back each tick. Use a fixed camera and wait through the first ritual. The AI can still change facing. For a separate fox check use /summon modelling:metronome_fox 0.5 70 5.5 180 0 and apply Slowness 255 without teleporting. Repeat in a fresh world with fresh pack IDs and the revised animation. Confirm the installed animation hash matches the output.

Generate the revision with Node 22 or newer. Supply a new output path and replace the animation only in a test copy.

    node scripts/smooth-meridian-fox.mjs original.animation.json revised.animation.json

## Recorded ticks

Each row lists first nonzero cast, return to zero, and player hurt ticks with damage in parentheses. Timings are server observations. Render timing can differ.

| Mode | Start | End | Hurt |
| --- | ---: | ---: | --- |
| echo open | 344486 | 344532 | 344502 (4) |
| echo open | 344806 | 344852 | 344822 (4) |
| control | — | 344950 | — |
| echo wall | 345006 | 345052 | 345022 (4), 345036 (4) |
| dodge wall | 345141 | 345187 | 345157 (4) |
| pulse wall | 345271 | 345305 | 345289 (5) |
| echo wall | 345396 | 345442 | 345412 (4), 345426 (4) |
| dodge wall | 345531 | 345577 | 345547 (4) |
| pulse wall | 345656 | 345690 | 345674 (5) |
| pulse open | 346701 | 346735 | 346719 (5) |

The original caster logs contain unknown rate_drop and hurt variables, plus dying_at on Vigil Cantor. Logging later stalled. Treat these runs as damage measurements and selected visual observations only. The six guides contain the captures and the kart measurements. Capture file times include transport and encoding delays.
