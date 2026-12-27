# પોળની ઉત્તરાયણ 3D (test version)

https://jaypatel-ctrl.github.io/Jay_Game/kite-3d/

The next version of `kite/`, built in three steps: (1) 3D scene and controls, (2) kite fight, scoring, night, solo rounds, (3) online rooms. Now at step 2. The picture turns itself upright with the phone's motion sensor, also when the phone's own rotation is locked; a phone held upright gets a tall layout. `kite/` stays live until this one can replace it.

`index.html` is the whole game in one file. **Do not edit it**: change `src/` and run `npm i three@0.188.0 esbuild && node build.mjs index.html` here.

- The nearest 14 kites of the other terraces (`extras`) can be cut like a rival's. The rules check the first player's dor exactly as it is drawn (`match.line`), so what crosses on the screen crosses in the game.
- Pulled straight (up to 25 degrees off counts as straight), the kite stands upright and climbs. A slanting pull or a tap leans it to that side and it darts there, never past level, so it does not turn over. On a loose dor it sways a little. The view stays on the kite (`look` in `src/rules.js`), so the city swings around as it flies.
- `src/version.txt`: the version number shown on the menu. Raise it with every change: the page asks for `version.txt` when it opens and loads itself afresh if the phone kept an older copy.
- `src/main.js`: scene, flying, hands, touch. `src/rules.js`: flying, pech, cutting, points and the computer players, without any drawing, so online rooms can use it too; test it with `node rules.test.mjs`. `src/patang.js`: kite designs. `src/sound.js`: tunes and sounds, all made in code. `src/page.html`: page and words.
- `day.webp`, `night.webp`, `near_*.bin`, `roofs.json`: the city, made for this game with Blender. The picture (200 degrees wide, 70 up to 45 down) is laid over the real shapes of the nearby houses, so it costs a phone very little.
- `right_*.bin`, `open_*.bin`, `half_*.bin`: the right hand closed, open flat and half open, made by `art/hands.py` (the left hand is its mirror image). `moveHands` in `src/main.js` moves them: hand over hand and close together for kheench (`ROUND` holds the places), the string over the open palm for dheel.
- The surfaces and the day sky are real photographs, free for any use (CC0), at Jay's request: from [Poly Haven](https://polyhaven.com) `clay_roof_tiles`, `clay_roof_tiles_02`, `roof_09`, `red_bricks_04`, `worn_brick_wall`, `concrete_floor_02`, `concrete_wall_003`, `corrugated_iron_02`, `rusty_corrugated_iron`, `weathered_planks` (2K JPG, `diff` and `nor_gl`) and the sky `kloofendal_48d_partly_cloudy_puresky` (2K HDR); from [ambientCG](https://ambientcg.com) `PaintedPlaster` 010, 014, 015, 016, 017 (2K JPG, `Color` and `NormalGL`). The houses, the hands and the kites are our own.
- To make the city again, in `art/`: put those files in `art/tex/` (the sky also as `kloofendal_48d_partly_cloudy.npy`: a float32 array, rows from the top, RGB), `pip install bpy==5.2.6 OpenEXR scipy pillow`, `python city3.py export` (shapes), `python city3.py day 30 4096`, `python grade3.py day`, then save the PNG as WebP, quality 82. For the night picture use `night 44 4096` and `grade3.py night`.
