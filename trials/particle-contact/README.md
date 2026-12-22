# Particle contact and expiration

Use Python 3.10+ with Pillow. Choose three new destination directories. Each contains a behavior and resource pack pair. Use one pair per disposable flat Creative world with commands enabled. The pairs reuse particle identifiers. The script runs only for a player sending the test event. The setup replaces blocks in the test volume.

~~~sh
python -B trials/particle-contact/generate.py PATH_A
python -B trials/particle-contact/shared.py PATH_B
python -B trials/particle-contact/angle.py PATH_C
python -B trials/particle-contact/verify.py
~~~

PC22 used PATH_A. PC23 used PATH_B. Verify the two header UUIDs and versions against the world's pack lists. Both use @minecraft/server 2.0.0 as declared. Check the content log and verify the positive and negative controls in the article before interpreting a run.

~~~text
/gamerule sendcommandfeedback false
/tp @s 0 72 0 0 0
/fill -4 69 -4 4 69 4 stone
/fill -10 66 9 10 80 9 black_concrete
/fill -5 71 7 4 71 7 stone
/gamerule dodaylightcycle false
/time set noon
/weather clear
/tp @s 4 70 0 0 0
/hud @s hide all
/camera @s set minecraft:free pos 0.5 72 0.5 rot 0 0
~~~

For PC23 extend the stone line by one block with `/fill -5 71 7 5 71 7 stone`. After messages fade, run `/scriptevent bwiki:contact go`. Wait at least ten seconds between runs. The marker lifetime is seven seconds. Capture after impact while the second white drop remains, then again after the two-second lifetime. PC22 has an open lane on the left. Replace only the ten-block stone line with glass, oak_slab and oak_fence in turn. PC23 has solid flooring in all lanes. For a top view, set `/camera @s set minecraft:free pos 0.5 79.1 7.5 rot 90 0`, trigger again, then restore the front view before the markers disappear.

The client was 1920×1009, screenshots 960×505. The test compares visible outputs only. Recalibrate pixel coordinates for other fields of view. Pass a private capture directory to verify.py for the full series with names stoneMid1–3, stoneEnd1–3, shared1–3, glassEnd, oak_slabEnd, oak_fenceEnd and top (PNG). Without an argument it checks the twelve public captures. To restore the view use `/camera @s clear`, `/hud @s reset all` and `/gamerule sendcommandfeedback true`.

Windows 1.26.71.1 displayed a generic pack warning even in the empty BW25 control. The content log stopped advancing. Activation evidence was limited to world pack lists, distinct output, and the controls in each run. No packet, timing or performance claim is made. Results and limitations are in docs/design/particle-contact.mdx.

## PC24 incidence angles

Use PATH_C alone. In the setup above replace the stone line command with
`/fill -6 71 4 6 71 8 stone`. Keep the black concrete wall at Z 9. The six
lanes share a launch vector and vary only the impact threshold. Repeat the
following sequence three times, leaving at least ten seconds between commands
to let both colors disappear. Capture the entire 960×505 image about 1.7 s
after launch. For private verification add angle-MODE1.png through
angle-MODE3.png for each mode to the existing capture directory.

~~~text
/scriptevent bwiki:angle floor
/scriptevent bwiki:angle fast
/scriptevent bwiki:angle slide
/scriptevent bwiki:angle wall
/scriptevent bwiki:angle glide
~~~

At unit direction (0,−0.6,0.8) and speed 5 the drop moves 2.4 down and 3.2
forward in 0.8 seconds. Starting at (Y,Z) = (74.5,4.3) compensates for that
travel. The wall trial swaps the magnitudes and starts at (76.7,6.5). The
expected particle center at first contact is Y 72.1 on the floor or Z 8.9
at the wall, given the configured radius 0.1. These positions are setup
calculations. The verifier measures the visible markers, not the trajectory.
Reject a run if the six orange controls are missing or a previous launch is
still visible. PC24 used Windows 1.26.71.1 and the content log reported
promotion from @minecraft/server 2.0.0 to 2.12.0.
