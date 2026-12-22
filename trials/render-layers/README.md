# Layer Lab · Windows 1.26.71.1 · 2026-12-22

From the repository root, with Python 3.10+ and Pillow, choose two unused output directories.

~~~sh
python -B trials/render-layers/generate.py PATH_A
python -B trials/render-layers/spin.py PATH_B
~~~

Use a separate disposable creative flat world with commands enabled for each BP/RP pair. The two pairs share identifiers. The BP needs @minecraft/server 2.0.0. The following commands replace blocks, move the player and change world settings. Run once per new test world.

~~~text
/gamerule sendcommandfeedback false
/tp @s 0 72 0 0 0
/fill -4 69 -4 4 69 3 stone
/fill -12 64 10 12 81 10 black_concrete
/gamerule dodaylightcycle false
/time set noon
/weather clear
/tp @s 4 70 0 0 0
/hud @s hide all
/camera @s set minecraft:free pos 0.5 72.0 0.5 rot 0 0
~~~

Run each mode with /scriptevent bwiki:layers MODE as the player. Capture after at least 1.6 s, at 960×505 from a 1920×1009 client. Keep the same FOV as the wiki frames for pixel tests. Finish each motion sequence within 45 s. Wait at least 45 s after clear for detached particles to expire before other comparisons. We excluded A runs 3 and 4 due to lingering particles. Run 1 had a pack warning above the measurement region. Actors are tracked in memory, so clear before leaving.

- A: weights, local, lift, turn, home. The base bars stay fixed. Small squares measure the second bone. The carriers emit once at 0.5 s. Home restores the initial pose.
- B: local, lift, turn, home, spin, reset. These carriers use rotation false, omitted, true. Spin and reset change only the root animation via a synced property.
- A timing: tiles once, then 1, 2 or 4 on the same actors. Disable doweathercycle and domobspawning. For every permutation capture at 1.5 s, wait a further 1.3 s, then run PresentMon 2.6.0 with --process_id PID --timed 5 --terminate_after_timed --no_console_stats --output_file PATH. Save matching PNG and CSV stems perf-ORDER-K (e.g. perf-241-4). Use a clean directory with one accepted run of each. Discard a whole order if any frame contains leftover particles. The initial 124 was replaced. Layer geometry expands by 0.1 model unit on each side in Z per step. Coincident faces failed the brightness check in a pilot.
- Save A images as lab-MODE-N.png and B images as bone-MODE-N.png (N = 1, 2, 3 for B). The checker uses x runs of gold and blue pixels, derives displacement from the A/B controls, checks all timing screenshots and takes nearest-rank p95. Use the normal Python interpreter with assertions enabled.

~~~sh
python -B trials/render-layers/analyze.py CAPTURES 1 2 5
python -B trials/render-layers/analyze.py CAPTURES spin
python -B trials/render-layers/analyze.py CAPTURES perf
~~~

Clean up in the disposable world with /scriptevent bwiki:layers clear, /camera @s clear, /hud @s reset all and /gamerule sendcommandfeedback true.


## Reading timing.csv

Each row records one five-second run. The order column gives the full permutation. Acquisition order was 241, 412, 421, 214, 142 and replacement 124 after discarding the initial 124. The green column is the median of one sample per actor. frames counts presents and valid_busy counts available GPU busy samples. The last three columns are runtime medians and the nearest-rank 95th percentile of present intervals. For each layer count take the median of the six rows per time column. For paired costs subtract the one-layer gpu_busy_ms within each order before taking the median. These are whole-scene GPU busy times. No GPU draw counters were collected.

A generic pack warning was also seen in a separate control world. The content log did not provide fresh diagnostics for both final packs. Check the active UUIDs, visible poses, carrier tabs and grid intensities before interpreting captures. An earlier pack with an invalid bind_to_actor field in the animation timeline is excluded.
