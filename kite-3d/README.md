# પોળની ઉત્તરાયણ 3D (test version)

https://jaypatel-ctrl.github.io/Jay_Game/kite-3d/

The next version of `kite/`, built in three steps: (1) 3D scene and controls, (2) kite fight, scoring, night, solo rounds, (3) online rooms. Now at step 2. `kite/` stays live until this one can replace it.

`index.html` is the whole game in one file. **Do not edit it**: change `src/` and run `npm i three@0.188.0 esbuild && node build.mjs index.html` here.

- `src/main.js`: scene, flying, hands, touch. `src/rules.js`: flying, pech, cutting, points and the computer players, without any drawing, so online rooms can use it too; test it with `node rules.test.mjs`. `src/patang.js`: kite designs. `src/sound.js`: tunes and sounds, all made in code. `src/page.html`: page and words.
- `day.webp`, `night.webp`, `near_*.bin`, `roofs.json`: the city, made for this game with Blender. The picture (200 degrees wide, 70 up to 45 down) is laid over the real shapes of the nearby houses, so it costs a phone very little.
- `left_*.bin`, `right_*.bin`: the hands, made by `art/hands.py`.
- To make the city again, in `art/`: `pip install bpy==5.2.6 OpenEXR scipy pillow`, `python city3.py export` (shapes), `python city3.py day 40 4096`, `python grade3.py day`, then save the PNG as WebP, quality 80. For the night picture use `night 48 4096` and `grade3.py night`.
