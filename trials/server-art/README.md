# Server art controls · 2026-12-22

Windows 1.26.71.1. Use three disposable creative flat worlds with commands enabled. No script dependency. The three pairs use the same entity identifiers, so never stack them. Run with Python 3.10+ and Pillow (tested with Pillow 13). From the repository root, choose three new output directories outside the repository.

~~~sh
python -B trials/server-art/generate.py PATH_A
python -B trials/server-art/alpha.py PATH_B
python -B trials/server-art/tracks.py PATH_C
python -B trials/server-art/verify.py
~~~

Each directory contains bp and rp. Activate both v1.0.0 packs of one pair in each world. The BP depends on its RP. The PNG is an original 16×16 calibration chart. These commands replace blocks in the test volume. Run them once in a new world per pair. For the lighting world omit the black wall. Keep the camera still and allow terrain and lighting to settle.

~~~text
/tp @s 0 72 0 0 0
/fill -4 69 -4 4 69 4 stone
/gamerule dodaylightcycle false
/time set noon
/weather clear
/tp @s 4 70 0 0 0
/summon bwiki:gauge0 -3 71 6 0 0
/summon bwiki:gauge1 -1 71 6 0 0
/summon bwiki:gauge2 1 71 6 0 0
/summon bwiki:gauge3 3 71 6 0 0
/hud @s hide all
/camera @s set minecraft:free pos 0.5 71.6 0.5 rot 0 0
~~~

- AR22, lighting. Order on screen is 3, 2, 1, 0. Moving gauge0 upward after testing confirmed the rightmost position. Repeat noon and midnight three times. Capture after at least 2.5 seconds. At midnight change only camera Z to −1.1, −3.5 and back to 0.5. The right marker checks distance. The left one changes height every second. Hide the player with a temporary invisibility effect if necessary.
- AL22, alpha. For the +Z look direction place black concrete with `/fill -8 68 8 8 76 8 black_concrete`. For the reverse view remove that wall with `/fill -8 68 8 8 76 8 air`, place `/fill -8 68 4 8 76 4 black_concrete`, then `/camera @s set minecraft:free pos 0.5 71.6 12.5 rot 0 180`. Order is now 0, 1, 2, 3. Repeat midnight and noon three times at this angle. Wait for chat to fade. Use `/camera @s clear` and `/hud @s reset all` to exit.
- Capture 900×473 from a 1920×1009 client. The verifier below uses fixed image coordinates. Recalibrate if FOV, aspect ratio or screenshot scaling changes. No inference about scene luminance, HDR output or other devices.
- The screenshots in static/img/design are one representative per condition. Run verify.py with an optional local capture directory to verify the full set (noon1–3, midnight1–3, backnoon1–3, backmidnight1–3 and z0.5-, z-1.1-, z-3.5- with 1–3 and .png). This checks saved images only.
- At entry the client also showed a generic pack warning in BW25, a control with no extra packs. No new content error was seen in the available log during the rendering runs. These findings rely on visible output of the unique fixture. The cause of the warning is unresolved.
- The survey UI add-on is separate. BW22 was preliminary. BW23 used the same seven files as slot-poll v1.0.1. BW24 used a fresh database. BW25 was the empty control. For BW23, the generated-root vectors A–E observed on four opens per condition were (2,0,1,1,0) and (3,0,1,1,0). X marks overlap. Capture ui_screen and screenshots under distinct filenames when repeating.


KF22 uses tracks.py. Place the black wall at Z 8 as in AL22 and stay at camera Z 0.5. Noon, front view, no reverse pass. Left to right are gauge3 through gauge0. Read top rows for the three colors on each card with verify.py. Three repeated screenshots (keys1.png to keys3.png) of this fixed scene test stability only. The app showed the same generic entry warning as BW25. The content log stopped advancing during the session, so these later runs rely on pack list UUIDs, screenshots and the controls on screen. No claim of a clean log for those runs.
